import * as T from "three";
import { surface } from "../optics";
import { nearestLamp } from "../roadside";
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
  shadow.mapSize.set(1024, 512);
  Object.assign(shadow.camera, {
    left: -7,
    right: 7,
    top: 4.4,
    bottom: -4.4,
    near: 0.5,
    far: 36,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = 0.027;
  shadow.bias = -0.00018;
  shadow.radius = 2;
  sun.target.position.y = 1.62;
  const rim = new T.DirectionalLight(0xa0c9ff, 1);
  rim.position.set(-3, 5, -6);
  const amber = new T.PointLight(0xffb355, 0, 9, 2);
  scene.add(sun, sun.target, ambient, rim, amber);
  const mat = new T.ShadowMaterial({
    opacity: 0.37,
    transparent: true,
    depthWrite: false,
  });
  // A low sun can throw shadows beyond the tracked camera. Feather only
  // the ground shadow into the asphalt at the curb and the camera edges.
  mat.onBeforeCompile = (shader) => {
    const varying = "varying vec3 roadProjection;\n";
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nroadProjection = gl_Position.xyw;",
      );
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        "#include <tonemapping_fragment>",
        `vec2 ndc = roadProjection.xy / roadProjection.z;
       gl_FragColor.a *= (1.0 - smoothstep(0.71, 0.992, abs(ndc.x)))
                       * smoothstep(0.55, 0.68, -ndc.y);
       #include <tonemapping_fragment>`,
      );
  };
  const plane = new T.Mesh(new T.PlaneGeometry(27, 17), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  scene.add(plane);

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
    sun.position.set(
      6.7 - 13.1 * dawn - 10.7 * blue,
      10 - 6 * low,
      8 + 2.5 * Math.sin(time * 0.17),
    );
    sun.color
      .setHex(0xffead0)
      .lerp(soft, dawn)
      .lerp(warm, dusk)
      .lerp(cool, blue);
    sun.intensity =
      (2.55 * day + 0.72 * blue) *
      (1 - 0.74 * cloud) *
      shade *
      (1 - 0.23 * low);
    ambient.color.setHex(0xfffcf3).lerp(sky, blue * 0.86 + day * cloud * 0.25);
    ambient.groundColor.setHex(0xd5b59e).lerp(ground, blue);
    ambient.intensity = 1.62 * day + 1.02 * blue;
    rim.intensity = 0.83 + blue * 0.31;
    mat.opacity = (0.17 + 0.25 * day) * (1 - 0.65 * cloud);
    scene.environmentIntensity =
      (0.67 * day + 0.16 * blue) * (1 - 0.35 * cloud);
    scene.environmentRotation.y = time * 0.34;
    // Track the passing fixture in the same road coordinates as the rails.
    const lampX = nearestLamp(distance) / 100;
    amber.position.set(lampX, 5.45, 3.21);
    amber.intensity =
      mix.places.bombay *
      dark *
      105 *
      (1 - T.MathUtils.smoothstep(Math.abs(lampX), 8, 12));
  }
  return {
    update,
    dispose() {
      sun.shadow.dispose();
      scene.environment?.dispose();
    },
  };
}
