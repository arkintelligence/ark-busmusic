import * as THREE from "three";
import { ParametricGeometry } from "three/addons/geometries/ParametricGeometry.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { randomStream } from "../world.ts";

const deck = 3.414;
const chrome = 0xd3cec1;
const brass = 0xb99162;
const cord = 0xdab486;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function tube(points: THREE.Vector3[], radius: number, segments: number) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points),
    segments,
    radius,
    6,
  );
}

// The woven bump and albedo share the same thread pattern. Slightly faded
// warp and weft create highlights on the folds without a large texture file.
function clothMap() {
  const random = randomStream(1992);
  const pixels = new Uint8Array(256 * 128 * 4);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 256; x++) {
      const weave = (x + y) % 2 ? 13 : -21;
      const stain = 14 * Math.sin(x * 0.17 + Math.cos(y * 0.21));
      const value = Math.min(255, 211 + weave + stain + (random() - 0.5) * 50);
      const i = 4 * (y * 256 + x);
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, 256, 128);
  texture.generateMipmaps = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Bake each fixed material into one draw. The lower edges receive less
// ambient light between the rack and the other pieces of luggage.
function batch(name: string, material: THREE.MeshStandardMaterial) {
  const parts: THREE.BufferGeometry[] = [];
  const random = randomStream(1991);
  const add = (
    geometry: THREE.BufferGeometry,
    color: number,
    x = 0,
    y = 0,
    z = 0,
  ) => {
    geometry.translate(x, y, z);
    const p = geometry.getAttribute("position");
    const colors = new Float32Array(p.count * 3);
    const paint = new THREE.Color(color);
    for (let i = 0; i < p.count; i++) {
      const occlusion = THREE.MathUtils.smoothstep(
        p.getY(i),
        deck,
        deck + 0.27,
      );
      const light = material.metalness > 0.5 ? 1 : 0.53 + 0.47 * occlusion;
      const wear = light * (0.86 + 0.24 * random());
      colors[3 * i] = paint.r * wear;
      colors[3 * i + 1] = paint.g * wear;
      colors[3 * i + 2] = paint.b * wear;
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    parts.push(geometry.index ? geometry.toNonIndexed() : geometry);
  };
  const finish = () => {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    return mesh;
  };
  return { add, finish };
}

type Fit = ReturnType<typeof batch>["add"];

function carrier(metal: Fit) {
  const bar = (length: number, radius: number) =>
    new THREE.CylinderGeometry(radius, radius, length, 8, 1, true);
  // Welded crossmembers, rubber mounting pads and diagonal roof brackets.
  for (const x of [-4.91, -4.12, -2.48, -0.9, 1.56, 3.46]) {
    metal(new THREE.BoxGeometry(0.073, 0.046, 2.14), 0x74665a, x, deck - 0.023);
    for (const side of [-1, 1]) {
      metal(
        new THREE.BoxGeometry(0.105, 0.035, 0.13),
        0x332e26,
        x,
        3.341,
        side * 1.103,
      );
      metal(
        new THREE.BoxGeometry(0.053, 0.269, 0.036).rotateX(-side * 0.36),
        chrome,
        x,
        3.451,
        side * 1.09,
      );
      metal(
        bar(0.034, 0.03).rotateX(Math.PI / 2),
        brass,
        x,
        3.562,
        side * 1.063,
      );
    }
  }
  for (const z of [-0.74, 0, 0.74])
    metal(
      new THREE.BoxGeometry(8.45, 0.032, 0.065),
      0x766c5e,
      -0.725,
      deck - 0.016,
      z,
    );
  for (const y of [deck, deck + 0.148]) {
    for (const side of [-1, 1]) {
      metal(
        bar(8.426, 0.024).rotateZ(Math.PI / 2),
        chrome,
        -0.725,
        y,
        side * 1.048,
      );
      for (const x of [-4.938, 3.488])
        metal(
          new THREE.SphereGeometry(0.032, 8, 5),
          chrome,
          x,
          y,
          side * 1.039,
        );
    }
    for (const x of [-4.938, 3.488])
      metal(bar(2.08, 0.024).rotateX(Math.PI / 2), chrome, x, y);
  }
}

function trunk(metal: Fit, leather: Fit, x: number, color: number, h: number) {
  const width = 1.47;
  const z = 0.474;
  const seam = deck + h - 0.126;
  // The second, shallower trunk rests against the far side of the rack.
  leather(
    new RoundedBoxGeometry(width - 0.07, h - 0.08, 0.91, 1, 0.07),
    0x685441,
    x - 0.013,
    deck + (h - 0.08) / 2,
    -0.466,
  );
  leather(
    new RoundedBoxGeometry(width, h - 0.119, 0.91, 2, 0.05),
    color,
    x,
    (seam + deck) / 2,
    z,
  );
  leather(
    new RoundedBoxGeometry(width + 0.008, 0.12, 0.92, 2, 0.043),
    color,
    x,
    seam + 0.066,
    z,
  );
  leather(
    new THREE.BoxGeometry(width - 0.034, 0.028, 0.902),
    0x271a14,
    x,
    seam,
    z,
  );
  for (const side of [-1, 1]) {
    const at = x + side * 0.488;
    leather(
      new RoundedBoxGeometry(0.13, h + 0.014, 0.937, 1, 0.056).scale(
        0.55,
        1,
        1,
      ),
      0x896045,
      at,
      deck + h / 2,
      z,
    );
    metal(
      new THREE.BoxGeometry(0.096, 0.101, 0.022),
      brass,
      at,
      seam - 0.012,
      0.944,
    );
    metal(
      new THREE.BoxGeometry(0.047, 0.054, 0.018),
      0x4c3325,
      at,
      seam - 0.012,
      0.965,
    );
    metal(
      new THREE.BoxGeometry(0.105, 0.059, 0.069),
      brass,
      x + side * 0.685,
      deck + h - 0.041,
      0.891,
    );
    metal(
      new THREE.BoxGeometry(0.054, 0.058, 0.038),
      brass,
      x + side * 0.132,
      seam - 0.089,
      0.934,
    );
  }
  leather(
    tube(
      [
        v(-0.135, 0, 0),
        v(-0.099, -0.045, 0.045),
        v(0.1, -0.045, 0.045),
        v(0.135, 0, 0),
      ],
      0.021,
      10,
    ),
    0x342016,
    x,
    seam - 0.086,
    0.937,
  );
  leather(
    tube(
      [
        v(x - 0.246, deck - 0.019, 1.083),
        v(x - 0.164, deck + h - 0.026, 0.95),
        v(x - 0.142, deck + h + 0.011, 0.869),
        v(x - 0.135, deck + h + 0.009, 0.46),
        v(x - 0.112, deck + h + 0.01, 0.029),
        v(x - 0.06, deck + h - 0.067, -0.854),
        v(x - 0.038, deck + h - 0.101, -0.947),
        v(x - 0.038, deck, -1.088),
      ],
      0.016,
      32,
    ),
    cord,
  );
}

function basket(cloth: Fit) {
  const x = 0.605;
  cloth(
    new RoundedBoxGeometry(1.06, 0.36, 1.765, 2, 0.066),
    0x845433,
    x,
    deck + 0.18,
  );
  for (let i = 0; i < 9; i++)
    cloth(
      new RoundedBoxGeometry(1.082, 0.091, 1.78, 1, 0.045).scale(1, 0.42, 1),
      i % 2 ? 0xae7042 : 0x955b30,
      x,
      deck + 0.029 + i * 0.039,
    );
  cloth(
    new RoundedBoxGeometry(1.094, 0.094, 1.795, 1, 0.045),
    0xa87043,
    x,
    deck + 0.388,
  );
  for (const offset of [-0.36, -0.19, 0.02, 0.2, 0.39]) {
    cloth(
      new RoundedBoxGeometry(0.085, 0.448, 1.809, 1, 0.041).scale(0.37, 1, 1),
      0x663f25,
      x + offset,
      deck + 0.226,
    );
  }
}

// A soft bundle has a rounded rectangular section, bunched ends and valleys
// where its two lashings compress the cloth. Sample the same surface for
// the cords so they track every crease instead of floating above the tarp.
function bundle(cloth: Fit, x: number, width: number, h: number, tint: number) {
  const ties = [0.218, 0.773];
  const soft = (value: number) => Math.sign(value) * Math.abs(value) ** 0.63;
  function sample(
    u: number,
    angle: number,
    position: THREE.Vector3,
    offset = 0,
  ) {
    const edge = Math.max(0, 1 - 8 * Math.min(u, 1 - u));
    const cap = Math.sqrt(1 - edge * edge);
    const pinch = ties.reduce(
      (sum, t) => sum + 0.038 * Math.exp(-(((u - t) * 27) ** 2)),
      0,
    );
    const fold =
      0.016 * Math.sin(36 * u + 4 * angle) +
      0.008 * Math.sin(71 * u - 7 * angle);
    const height = h / 2 - pinch + fold + 0.012 * Math.cos(13 * u);
    const depth = 0.935 - pinch + fold;
    position.set(
      x + (u - 0.5) * width,
      deck + h / 2 + soft(Math.sin(angle)) * (height * cap + offset),
      soft(Math.cos(angle)) * (depth * cap + offset),
    );
  }
  const shell = new ParametricGeometry(
    (u, t, target) => sample(u, t * 2 * Math.PI, target),
    42,
    20,
  );
  // All radial samples meet at each tip. The tangent cross product there
  // is zero, so explicitly supply the end normals for the folded cloth.
  const { normal, uv } = shell.attributes;
  for (let i = 0; i < normal.count; i++) {
    const u = uv.getX(i);
    if (u === 0 || u === 1) normal.setXYZ(i, u === 0 ? -1 : 1, 0, 0);
  }
  cloth(shell, tint);
  for (const u of ties) {
    const at = x + (u - 0.5) * width;
    const rope = [v(at + 0.095, deck - 0.018, 1.08)];
    for (let i = 0; i <= 16; i++) {
      const p = new THREE.Vector3();
      sample(u, (i * Math.PI) / 16, p, 0.015);
      rope.push(p);
    }
    rope.push(v(at - 0.075, deck - 0.018, -1.08));
    cloth(tube(rope, 0.016, 34), cord);
  }
}

export function makeLuggage() {
  const group = new THREE.Group();
  group.name = "Luggage carrier";
  const map = clothMap();
  const metal = batch(
    "Rack and fittings",
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.72,
      roughness: 0.36,
    }),
  );
  const leather = batch(
    "Travel trunks",
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map,
      bumpMap: map,
      bumpScale: 0.004,
      roughness: 0.58,
    }),
  );
  const cloth = batch(
    "Tied parcels and cane hamper",
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map,
      bumpMap: map,
      bumpScale: 0.011,
      roughness: 0.86,
    }),
  );
  carrier(metal.add);
  trunk(metal.add, leather.add, -3.655, 0x64483a, 0.54);
  trunk(metal.add, leather.add, -2.077, 0x425143, 0.552);
  bundle(cloth.add, -0.62, 1.317, 0.481, 0xd6b58c);
  basket(cloth.add);
  bundle(cloth.add, 2.261, 2.092, 0.584, 0x355584);
  group.add(metal.finish(), leather.finish(), cloth.finish());
  return group;
}
