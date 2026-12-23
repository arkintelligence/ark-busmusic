import * as T from "three";
import { drawSpray, suspension } from "../coach";
import { bloom, warm, surface, type Context } from "../optics";
import type { Exposure } from "../exposure";
import { makeBody } from "./body";
import { makeNose } from "./nose";
import { makeWheels } from "./wheels";
import { makeLuggage } from "./luggage";
import { lighting } from "./lighting";

const span = 13;
const height = 5.6;
const focus = 1.82;
const eyeDistance = 41;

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

function lightsOnRoad(
  ctx: Context,
  head: T.Vector3,
  tail: T.Vector3,
  power: number,
  fog: number,
  wet: number,
) {
  if (power <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = power;
  bloom(ctx, head.x + 261, head.y + 93, 428, 41, warm, 0.49);
  bloom(ctx, head.x + 210, head.y + 88, 209, 14, warm, 0.29);
  bloom(ctx, head.x, head.y + 134, 67, 115, warm, 0.51 * wet);
  bloom(ctx, tail.x, tail.y + 178, 44, 111, "255 48 17", 0.46 * wet);
  ctx.beginPath();
  ctx.moveTo(head.x, head.y - 8);
  ctx.lineTo(head.x + 635, head.y - 35);
  ctx.lineTo(head.x + 635, head.y + 128);
  ctx.lineTo(head.x, head.y + 9);
  ctx.clip();
  bloom(ctx, head.x + 45, head.y, 561, 120, warm, 0.23 + fog * 0.35);
  ctx.restore();
}

// Reflect the actual camera image, including wheel rotation and all running
// lamps. The strips break up on passing ripples and fade away from the tires.
function mirror(
  ctx: Context,
  source: HTMLCanvasElement,
  x: number,
  y: number,
  depth: number,
  time: number,
  wet: number,
) {
  if (wet < 0.02) return;
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(1, -1);
  const px = source.height / (height * 100);
  for (let i = 0; i < 28; i++) {
    const r = i / 28;
    const offset =
      (3 + 14 * r) * Math.sin(time * 11 + i * 37) * Math.sin(i * 18 + time * 9);
    ctx.globalAlpha =
      wet * (1 - r) ** 1.15 * (0.57 + 0.21 * Math.cos(187 * i + time * 8));
    ctx.drawImage(
      source,
      0,
      (depth - 14 * i - 14) * px,
      source.width,
      15 * px,
      offset,
      -y - i * 6 - 6,
      span * 100,
      6.5,
    );
  }
  ctx.restore();
}

export function makeCoachRenderer(root: HTMLElement, source: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    premultipliedAlpha: true,
  });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(
    (2 * Math.atan(height / (2 * eyeDistance)) * 180) / Math.PI,
    span / height,
    0.5,
    80,
  );
  const light = lighting(scene);
  const body = makeBody(source, root);
  const ripples = surface(650, 280);
  ripples.globalCompositeOperation = "copy";
  const nose = makeNose();
  const wheels = makeWheels();
  const sprung = new T.Group();
  sprung.position.y = 0.59;
  const carriage = new T.Group();
  carriage.position.y = -0.59;
  carriage.add(body.group, makeLuggage(), nose.group);
  sprung.add(carriage);
  scene.add(sprung, wheels.group);

  // Share a single tracked projection for shadows, water, spray and light
  // bloom so their anchors never drift when the tracking camera rounds a bend.
  const front = new T.Vector3(),
    rear = new T.Vector3();
  const head = new T.Vector3(),
    farHead = new T.Vector3(),
    tail = new T.Vector3();
  function project(p: T.Vector3, attached = false) {
    if (attached) p.applyMatrix4(carriage.matrixWorld);
    p.project(camera);
    p.x *= span * 50;
    p.y *= -height * 50;
    return p;
  }
  function resize(width: number, density: number) {
    const size = Math.min(
      1560,
      Math.max(576, Math.round(width * 1.3 * Math.max(1.55, density))),
    );
    renderer.setSize(size, Math.round((size * height) / span), false);
  }

  function draw(
    ctx: Context,
    time: number,
    distance: number,
    night: number,
    wet: number,
    fog: number,
    passing: number,
    honk: number,
    mix: Exposure,
  ) {
    if (renderer.getContext().isContextLost()) return false;
    const power = Math.min(1, 0.94 * night + 0.27 * fog + honk);
    const near = suspension(distance + 334),
      back = suspension(distance - 288);
    const pitch = Math.atan2(near - back, 622);
    sprung.rotation.z = pitch;
    sprung.rotation.x =
      0.004 * Math.sin(time * 2.15) + 0.003 * Math.sin(time * 3.97);
    sprung.position.y = 0.59 + (back + 288 * pitch) / 100;
    wheels.update(distance / 100, wet);
    nose.update(time, power, night, wet);
    body.update(time, night, wet, passing, mix);
    light.update(time, night, distance, mix);
    const yaw =
      0.535 + 0.102 * Math.sin(time * 0.116) + 0.018 * Math.sin(time * 0.29);
    camera.position.set(
      Math.sin(yaw) * eyeDistance,
      3.11 + 0.29 * Math.cos(time * 0.138),
      Math.cos(yaw) * eyeDistance,
    );
    camera.lookAt(0, focus, 0);
    renderer.render(scene, camera);
    project(front.set(3.34, 0, 1.06));
    project(rear.set(-2.88, 0, 1.06));
    project(head.set(5.53, 0.916, 0.91), true);
    project(farHead.set(5.53, 0.916, -0.91), true);
    project(tail.set(-5.39, 1.418, 1.234), true);

    ctx.save();
    const ground = (front.y + rear.y) * 0.5;
    ctx.translate(-30, 11 - ground);
    const left = -span * 50,
      top = -height * 50;
    if (wet > 0.02) {
      // One cross-context copy for all the reflected strips, even in storms.
      ripples.drawImage(canvas, 0, 0, 650, 280);
      mirror(ctx, ripples.canvas, left, ground, ground - top, time, wet);
    }
    bloom(ctx, -38, ground + 3, 701, 53, "0 1 9", 0.93);
    bloom(ctx, -52, ground - 6, 611, 33, "0 0 5", 0.87);
    for (const tire of [rear, front]) {
      bloom(ctx, tire.x, tire.y, 128, 16, "1 1 6", 0.92);
      bloom(ctx, tire.x, tire.y, 56, 7, "0 0 0", 1);
    }
    lightsOnRoad(ctx, head, tail, power, fog, wet);
    ctx.drawImage(canvas, left, top, span * 100, height * 100);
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
      light.dispose();
      release(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
