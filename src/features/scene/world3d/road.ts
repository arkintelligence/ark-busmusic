import * as T from "three";
import { makeSoil } from "./soil";
import type { Exposure } from "../exposure";
import { lane } from "./path";
import type { makeSky } from "./sky";
import { makeBitumen, roadWidth, tileLength } from "./bitumen";

// Chunks are sampled on fixed global stations. Translate the whole chunk
// between rebuilds so the road never slips under a tyre or a guard post.
function ribbon(
  material: T.Material,
  offsets: number[],
  step: number,
  length: number,
  isRoad = false,
) {
  const tile = isRoad ? tileLength : 9;
  const repeat = isRoad ? tile : tile * 64;
  const count = Math.round(length / step),
    cols = offsets.length;
  const geometry = new T.BufferGeometry();
  const vertices = (count + 1) * cols;
  const positions = new T.BufferAttribute(new Float32Array(vertices * 3), 3);
  const uv = new T.BufferAttribute(new Float32Array(vertices * 2), 2);
  const index: number[] = [];
  for (let row = 0; row < count; row++)
    for (let c = 0; c < cols - 1; c++) {
      const i = row * cols + c;
      index.push(i, i + 1, i + cols, i + cols, i + 1, i + cols + 1);
    }
  geometry.setAttribute("position", positions);
  geometry.setAttribute("uv", uv);
  geometry.setIndex(index);
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  let lastKey = NaN,
    lastHeight = NaN;
  function update(distance: number, height = 0) {
    const key = Math.floor(distance / (step * 6)) * step * 6;
    const shift = lane(key, 0, distance);
    mesh.position.set(shift.x, 0, shift.z);
    if (lastKey === key && lastHeight === height) return;
    lastKey = key;
    lastHeight = height;
    for (let row = 0; row <= count; row++) {
      const s = key + (row - count / 2) * step;
      for (let c = 0; c < cols; c++) {
        const d = offsets[c],
          i = row * cols + c;
        // Past the buildings, ease away from the road normal to avoid
        // folding the terrain over itself on the inside of tight curves.
        const p = lane(s, Math.max(-33, d), key);
        const depth = Math.max(0, -d - 33);
        const roll =
          Math.sin(0.043 * s + d * 0.126) +
          0.46 * Math.cos(0.081 * s - d * 0.22) +
          0.19 * Math.sin(0.215 * s + d * 0.5) +
          0.089 * Math.sin(0.46 * s + d * 0.68) +
          0.054 * Math.cos(0.91 * s - d * 0.83);
        const rise = T.MathUtils.smoothstep(depth, 0, 64);
        const y = isRoad
          ? 0
          : -0.016 + rise * (height * (1 + 0.52 * roll) - 2.4);
        positions.setXYZ(i, p.x, y, p.z - depth);
        uv.setXY(
          i,
          (s - Math.floor(key / repeat) * repeat) / tile,
          isRoad ? c : d / 9,
        );
      }
    }
    positions.needsUpdate = uv.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return { mesh, update };
}

export function makeRoad(sky: ReturnType<typeof makeSky>) {
  const group = new T.Group();
  const film = makeBitumen();
  const soil = makeSoil();
  const curb = roadWidth / 2;
  const road = ribbon(film.material, [-curb, curb], 0.75, 240, true);
  const bank = ribbon(
    soil.ground,
    [
      -196,
      -175,
      -150,
      -128,
      -107,
      -96,
      -86,
      -76,
      -67,
      -58,
      -50,
      -43,
      -37,
      -33,
      -24,
      -12,
      -curb,
      curb,
      18,
      32,
    ],
    1.5,
    420,
  );
  group.add(road.mesh, bank.mesh);

  const sea = sky.makeWater();
  group.add(sea);
  function update(
    _time: number,
    distance: number,
    _night: number,
    wet: number,
    mix: Exposure,
  ) {
    const { goa, bombay, munnar, ladakh, jaisalmer } = mix.places;
    road.update(distance);
    soil.update(wet, mix);
    bank.update(distance, 9 * munnar + 4.2 * jaisalmer + 6.7 * ladakh);
    sea.visible = goa + bombay > 0.003;
    sea.position.y = -0.88 - 2.1 * (1 - goa - bombay);
  }
  return {
    group,
    update,
    resize: film.resize,
    reflect: film.reflect,
    dispose() {
      film.dispose();
      soil.dispose();
    },
  };
}
