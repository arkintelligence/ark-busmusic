import * as T from "three";
import type { Exposure } from "../exposure";
import { randomStream } from "../world";
import {
  coconut,
  outcrop,
  rushes,
  spreadingTree,
  vegetationMap,
} from "./botany";
import { lane } from "./path";

export function makeForest(root: HTMLElement) {
  const group = new T.Group();
  const map = vegetationMap(root);
  const transform = new T.Matrix4();
  const foliage = new T.Color();
  const grasses = new T.Color();
  const stones = new T.Color();

  function row(
    geometry: T.BufferGeometry,
    spacing: number,
    offset: number,
    seed: number,
    sway = 1,
    color = foliage,
  ) {
    const ground = Math.abs(offset) < 8.5;
    const radius = Math.ceil((ground ? 46 : 70) / spacing) + 1;
    const material = new T.MeshLambertMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
      alphaTest: 0.32,
      transparent: true,
      forceSinglePass: true,
    });
    // Fade distant rows before their instances wrap into the next bend.
    material.onBeforeCompile = (shader) => {
      const varying = "varying float vergeFade;\n";
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        vergeFade = 1. - smoothstep(${ground ? "31.,42." : "47.,65."},abs(instanceMatrix[3].x));
      `,
        );
      shader.fragmentShader =
        varying +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        diffuseColor.a*=vergeFade;
        #include <opaque_fragment>
      `,
        );
    };
    material.customProgramCacheKey = () =>
      ground ? "short-grass" : "tree-row";
    const mesh = new T.InstancedMesh(geometry, material, radius * 2 + 1);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.renderOrder = offset < 0 ? -2 : 0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);

    // Keep spacing, size and yaw attached to absolute stations. Recycling
    // an instance past the camera never moves a plant already in view.
    const random = randomStream(seed);
    const scatter = Array.from({ length: 97 }, () => ({
      dx: (random() - 0.5) * 0.77 * spacing,
      dz: (random() - 0.5) * (ground ? 0.84 : 2.5),
      size: ground ? 0.49 + random() ** 2 * 0.75 : 0.75 + random() * 0.33,
      width: 0.85 + random() * 0.31,
      turn: random() * Math.PI * 2,
    }));

    return (
      time: number,
      distance: number,
      wind: number,
      opacity: number,
      size = 1,
    ) => {
      mesh.visible = opacity > 0.002;
      if (!mesh.visible) return;
      material.color.copy(color);
      material.opacity = opacity;
      material.alphaTest = 0.32 * opacity;
      mesh.castShadow = opacity > 0.48;
      const center = Math.floor(distance / spacing);
      for (let i = -radius; i <= radius; i++) {
        const index = center + i;
        const plant =
          scatter[((index % scatter.length) + scatter.length) % scatter.length];
        const station = index * spacing + plant.dx;
        const p = lane(station, offset + plant.dz, distance);
        const h = size * plant.size,
          w = h * plant.width;
        const angle = plant.turn + p.yaw;
        const x = Math.cos(angle) * w,
          z = Math.sin(angle) * w;
        // Shear the vertical axis about the root, so the height-dependent
        // wind displacement also reaches the shadow pass without a second rig.
        const wave =
          0.52 +
          0.48 * Math.sin(time * 1.42 + station * 0.34) +
          0.23 * Math.sin(time * 3.61 + plant.turn);
        const bend = wind * wave * sway * h;
        transform.set(
          x,
          bend,
          z,
          p.x,
          0,
          h,
          0,
          p.y,
          -z,
          bend * 0.31,
          x,
          p.z,
          0,
          0,
          0,
          1,
        );
        mesh.setMatrixAt(i + radius, transform);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
  }

  const palm = coconut();
  const coastal = row(palm, 19.5, -10.2, 1800);
  const grove = row(palm, 7.9, -11.4, 169);
  const oak = spreadingTree("oak");
  const hill = row(oak, 10.4, -10.6, 41, 0.63);
  const wood = row(oak, 6.7, -31, 227, 0.66);
  const backshore = row(palm, 12.6, -30, 439);
  const desert = row(spreadingTree("acacia"), 25, -10, 211, 0.35);
  const plateau = row(spreadingTree("poplar"), 31, -10, 901, 0.8);
  const bush = spreadingTree("shrub");
  const scrub = row(bush, 2.8, -8.1, 662, 2);
  const hedge = row(bush, 2.2, -13.3, 32, 1.6);
  const grass = rushes(),
    stone = outcrop();
  const verge = row(grass, 0.93, -7.2, 33, 5, grasses);
  const foreground = row(grass, 1.41, 7.3, 221, 5, grasses);
  const gravel = row(stone, 6.4, -7.4, 2201, 0, stones);
  const rocks = row(stone, 7.4, 7.5, 672, 0, stones);
  const bedrock = row(stone, 4.3, -11.8, 583, 0, stones);
  const shale = row(stone, 5.1, -31, 349, 0, stones);
  const thorn = row(bush, 8.5, -11.5, 1697, 0.46);
  const reeds = row(grass, 1.55, -28.8, 35, 3, grasses);

  function update(
    time: number,
    distance: number,
    night: number,
    wet: number,
    mix: Exposure,
  ) {
    const { bombay, goa, munnar, jaisalmer, ladakh } = mix.places;
    const wind = 0.011 + wet * 0.017 + mix.storm * 0.032;
    const dry = jaisalmer + ladakh;
    const lush = goa + munnar;
    const blades = 0.59 + 0.47 * lush - 0.16 * dry;
    const boulders = 0.54 + 0.64 * dry;
    const light = (1 - 0.15 * night) * (1 - 0.1 * wet);
    // Damp foliage deepens in a storm. Keep the texture and full crown
    // through each dissolve, even when changing destinations mid-transition.
    foliage.setScalar(light);
    grasses
      .setRGB(0.65 + dry * 0.68, 0.92 - dry * 0.13, 0.43)
      .multiplyScalar(light);
    stones
      .setRGB(0.86 + jaisalmer * 0.38, 0.84, 0.82 + ladakh * 0.27)
      .multiplyScalar(light);
    coastal(time, distance, wind, bombay + goa);
    grove(time, distance, wind, goa, 0.84);
    hill(time, distance, wind, munnar);
    wood(time, distance, wind, munnar, 0.93);
    backshore(time, distance, wind, goa + bombay, 0.82);
    hedge(
      time,
      distance,
      wind,
      lush + bombay + ladakh,
      1.16 + lush * 0.49 - 0.48 * ladakh,
    );
    desert(time, distance, wind, jaisalmer);
    plateau(time, distance, wind, ladakh, 0.84);
    scrub(time, distance, wind, lush + bombay, 0.61 + lush * 0.7);
    verge(time, distance, wind, 1, blades);
    foreground(time, distance, wind, 1, blades * 0.71);
    gravel(time, distance, wind, 1, boulders);
    rocks(time, distance, wind, 1, boulders * 0.74);
    bedrock(time, distance, wind, dry, 1.81 + 1.2 * ladakh);
    shale(time, distance, wind, dry, 3.3 + 3.6 * ladakh);
    thorn(time, distance, wind, jaisalmer, 0.87);
    reeds(time, distance, wind, 1, 1.68 + 0.44 * lush);
  }

  return { group, update };
}
