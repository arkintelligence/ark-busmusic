import * as T from "three";
import { drawSpray, suspension } from "../coach";
import { bloom, warm, surface, type Context } from "../optics";
import type { Exposure } from "../exposure";
import { makeBody } from "./body";
import { makeNose } from "./nose";
import { makeWheels } from "./wheels";
import { makeLuggage } from "./luggage";
import { lighting } from "./lighting";

import { makeTrackingShot } from "../world3d/camera";
import { makeRoad } from "../world3d/road";
import { makeSky } from "../world3d/sky";
import { makeTraffic } from "../world3d/traffic";
import { makeForest } from "../world3d/forest";
import { makeBirds } from "../world3d/birds";
import { makeBuildings } from "../world3d/buildings";
import { makeFixtures } from "../world3d/fixtures";
import { coachPose } from "../world3d/path";

function release(scene: T.Scene) {
  const resources = new Set<T.Texture | T.Material | T.BufferGeometry>();
  scene.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    if (object instanceof T.InstancedMesh) object.dispose();
    resources.add(object.geometry);
    for (const m of [object.material].flat()) {
      resources.add(m);
      for (const value of Object.values(m))
        if (value instanceof T.Texture) resources.add(value);
    }
  });
  resources.forEach((item) => item.dispose());
  scene.clear();
}

// The soft occlusion under the chassis remains in overcast weather when
// the directional shadow almost disappears.
function contactShadow() {
  const c = surface(768, 256);
  c.translate(384, 128);
  c.scale(60, 60);
  bloom(c, 0, 0, 7.65, 2.23, "6 5 5", 1);
  bloom(c, 0, 0, 6.54, 1.84, "5 4 4", 1);
  for (const x of [-3.9, -1.9, 0.1, 2.1, 4.1])
    bloom(c, x, 0, 2.82, 1.76, "5 5 5", 0.81);
  for (const x of [-2.88, 3.34]) {
    for (const z of [-1, 1]) {
      bloom(c, x, z, 1.1, 0.56, "0 0 5", 0.95);
      bloom(c, x, z, 0.63, 0.32, "3 3 3", 1);
    }
  }
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(12.8, 256 / 60).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.position.y = 0.009;
  return mesh;
}

export function makeCoachRenderer(root: HTMLElement, source: HTMLImageElement) {
  const canvas = root.querySelector<HTMLCanvasElement>(".world")!;
  const context = canvas.getContext("webgl2", {
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const shot = makeTrackingShot(canvas, source);
  const sky = makeSky(root, scene);
  const light = lighting(scene);
  const road = makeRoad(sky);
  const scenery = [
    road,
    makeFixtures(),
    makeBuildings(),
    makeForest(root),
    makeBirds(),
    makeTraffic(),
  ];
  for (const item of scenery) scene.add(item.group);

  const body = makeBody(source, root);
  const nose = makeNose();
  const wheels = makeWheels();
  const coach = new T.Group();
  const sprung = new T.Group();
  sprung.position.y = 0.59;
  const carriage = new T.Group();
  carriage.position.y = -0.59;
  const beam = new T.SpotLight(0xffce88, 0, 20, 0.44, 0.72, 1.78);
  beam.position.set(5.61, 0.96, 0);
  beam.target.position.set(11.5, -0.41, 0);
  carriage.add(body.group, makeLuggage(), nose.group, beam, beam.target);
  sprung.add(carriage);
  coach.add(sprung, wheels.group, contactShadow());
  scene.add(coach);
  const front = new T.Vector3(),
    rear = new T.Vector3();
  const head = new T.Vector3(),
    farHead = new T.Vector3(),
    tail = new T.Vector3();

  function resize() {
    const { w, h } = shot.resize();
    renderer.setSize(w, h, false);
    road.resize(w, h);
  }
  function draw(
    ctx: Context,
    time: number,
    distanceCm: number,
    night: number,
    wet: number,
    fog: number,
    honk: number,
    mix: Exposure,
  ) {
    if (renderer.getContext().isContextLost()) {
      delete canvas.dataset.ready;
      return false;
    }
    const distance = distanceCm / 100;
    const power = Math.min(1, 0.94 * night + 0.27 * fog + honk);
    const pose = coachPose(distance);
    coach.rotation.y = pose.yaw;
    coach.position.set(pose.x, 0, pose.z);
    const near = suspension(distanceCm + 334),
      back = suspension(distanceCm - 288);
    const pitch = Math.atan2(near - back, 622);
    sprung.rotation.z = pitch;
    sprung.rotation.x =
      pose.curvature * 0.76 +
      0.004 * Math.sin(time * 2.15) +
      0.003 * Math.sin(time * 3.97);
    sprung.position.y = 0.59 + (back + 288 * pitch) / 100;
    wheels.update(distance, wet, pose.curvature);
    nose.update(time, power, night, wet);
    beam.intensity = power * 275;
    sky.update(time, distance, mix);
    const passing = light.update(time, night, distance, mix);
    body.update(time, night, wet, passing, mix);
    for (const item of scenery) item.update(time, distance, night, wet, mix);
    shot.update(time, distance, coach);
    road.reflect(renderer, scene, shot.camera, road.group, wet, time);
    renderer.render(scene, shot.camera);
    if (!canvas.dataset.ready) canvas.dataset.ready = "true";
    shot.project(front.set(3.34, 0, 1.06), coach);
    shot.project(rear.set(-2.88, 0, 1.06), coach);
    shot.project(head.set(5.53, 0.916, 0.91), carriage);
    shot.project(farHead.set(5.53, 0.916, -0.91), carriage);
    shot.project(tail.set(-5.39, 1.418, 1.234), carriage);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const point of [head, farHead]) {
      bloom(ctx, point.x, point.y, 69, 54, warm, 0.39 * power);
      bloom(ctx, point.x, point.y, 99, 4, warm, 0.44 * power);
      bloom(ctx, point.x, point.y, 25, 22, warm, 0.95 * power);
    }
    bloom(ctx, tail.x, tail.y, 36, 36, "255 34 9", 0.57 * power);
    ctx.globalCompositeOperation = "source-over";
    const dust =
      (mix.places.jaisalmer + mix.places.ladakh * 0.55) * (1 - wet) * (1 - fog);
    for (const tire of [rear, front]) {
      ctx.save();
      ctx.translate(tire.x, tire.y);
      drawSpray(ctx, 0, time + (tire === front ? 0.21 : 0), wet, dust);
      ctx.restore();
    }
    ctx.restore();
    return true;
  }
  return {
    draw,
    resize,
    dispose() {
      delete canvas.dataset.ready;
      sky.dispose();
      road.dispose();
      light.dispose();
      release(scene);
      renderer.dispose();
    },
  };
}
