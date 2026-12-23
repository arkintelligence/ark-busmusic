import * as T from "three";
import { surface } from "../optics";
import { lane } from "../world3d/path";
import { fixtureLight } from "../world3d/fixtures";
import type { Exposure } from "../exposure";

// A neutral sky dome, dark ground and bright strips of sky seen between
// trees. The renderer prefilters this once for the different paint finishes.
function dome() {
  const sky = surface(512, 256);
  const stops = sky.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of [
    [0, "#84aeda"],
    [0.38, "#eff8ff"],
    [0.49, "#fff1ce"],
    [0.51, "#544d44"],
    [0.62, "#655c5c"],
    [1, "#191519"],
  ] as const)
    stops.addColorStop(at, color);
  sky.fillStyle = stops;
  sky.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 26; i++) {
    sky.fillStyle = i % 2 ? "#282921aa" : "#575646";
    sky.fillRect(i * 20, 124 - 14 * Math.cos(i * 3.2), 7 + 8 * (i % 3), 20);
  }
  const map = new T.CanvasTexture(sky.canvas);
  map.mapping = T.EquirectangularReflectionMapping;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function lighting(scene: T.Scene) {
  scene.environment = dome();
  const ambient = new T.HemisphereLight(0xfff8ed, 0xdbb398, 1.8);
  const sun = new T.DirectionalLight(0xffedcf, 2.6);
  sun.castShadow = true;
  const shadow = sun.shadow;
  shadow.mapSize.set(2048, 1024);
  Object.assign(shadow.camera, {
    left: -18,
    right: 18,
    top: 11,
    bottom: -11,
    near: 0.5,
    far: 72,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = 0.027;
  shadow.bias = -0.00018;
  shadow.radius = 2;
  sun.target.position.y = 1.62;
  const rim = new T.DirectionalLight(0xa0c9ff, 1);
  rim.position.set(-3, 5, -6);
  const amber = new T.PointLight(0xffb355, 0, 15, 2);
  scene.add(sun, sun.target, ambient, rim, amber);

  const cool = new T.Color(0x8babef),
    warm = new T.Color(0xff833a);
  const soft = new T.Color(0xffbc76),
    sky = new T.Color(0x85a5dd);
  const ground = new T.Color(0x544666);
  function update(time: number, dark: number, distance: number, mix: Exposure) {
    const { dawn, dusk, rain, storm, mist } = mix;
    const low = dawn + dusk;
    const cloud = storm + rain * 0.78 + mist * 0.62;
    const blue = Math.max(0, dark - 0.31 * dawn - 0.44 * dusk);
    const day = 1 - blue;
    const shade =
      0.92 + 0.08 * Math.sin(time * 0.81) + 0.035 * Math.cos(time * 1.7);
    sun.position
      .set(
        6.7 - 13.1 * dawn - 10.7 * blue,
        10 - 6 * low,
        8 + 2.5 * Math.sin(time * 0.17),
      )
      .multiplyScalar(2.4);
    sun.color
      .setHex(0xffead0)
      .lerp(soft, dawn)
      .lerp(warm, dusk)
      .lerp(cool, blue);
    sun.intensity =
      (2.55 * day + 1.02 * blue) *
      (1 - 0.64 * cloud) *
      shade *
      (1 - 0.23 * low);
    ambient.color.setHex(0xfffcf3).lerp(sky, blue * 0.76 + day * cloud * 0.25);
    ambient.groundColor.setHex(0xd5b59e).lerp(ground, blue);
    ambient.intensity = 1.62 * day + 1.18 * blue;
    rim.intensity = 0.83 + blue * 0.31;
    scene.environmentIntensity =
      (0.67 * day + 0.25 * blue) * (1 - 0.35 * cloud);
    scene.environmentRotation.y = time * 0.34;
    // Track the passing fixture in the same road coordinates as the rails.
    const index = Math.round((distance - 14) / 32);
    const pole = lane(index * 32 + 14, -5.1, distance);
    amber.position.set(pole.x, 6.2, pole.z);
    const intensity =
      fixtureLight(index, dark, mix) *
      (1 - T.MathUtils.smoothstep(Math.abs(pole.x), 8, 14));
    amber.intensity = intensity * 156;
    return intensity;
  }
  return {
    update,
    dispose() {
      sun.shadow.dispose();
      scene.environment?.dispose();
    },
  };
}
