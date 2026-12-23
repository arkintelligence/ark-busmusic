import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Path,
  RepeatWrapping,
  Shape,
  Vector2,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { randomStream } from "../world.ts";

const turn = Math.PI * 2;
const rear = -2.88;
const front = 3.34;
const loadedRadius = 0.59;
const track = 1.015;

// Cross sections are [radius, axial offset] in metres. +Z faces the camera.
function turned(profile: number[][], segments = 40) {
  return new LatheGeometry(
    profile.map(([r, z]) => new Vector2(r, z)),
    segments,
  ).rotateX(Math.PI / 2);
}

// A bias-ply casing with a rounded shoulder, three cuts and a raised bead.
// Flatten only the loaded footprint. Moving the tread coordinates around this
// shell keeps the contact patch on the road as the cast wheel turns inside it.
function casing() {
  const half = [
    [0.336, -0.12],
    [0.355, -0.151],
    [0.389, -0.154],
    [0.46, -0.16],
    [0.537, -0.153],
    [0.575, -0.143],
    [0.596, -0.127],
    [0.602, -0.106],
    [0.602, -0.069],
    [0.586, -0.062],
    [0.602, -0.055],
    [0.602, -0.007],
  ];
  const geometry = turned(
    [...half, [0.586, 0], ...half.map(([r, z]) => [r, -z]).reverse()],
    48,
  );
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const load = Math.max(0, (-y - 0.44) / 0.162);
    positions.setY(i, Math.max(-loadedRadius, y));
    positions.setZ(i, positions.getZ(i) * (1 + 0.034 * load * load));
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Use the same height field for the tread grooves and their dark interiors.
// Mipmaps average the fine cuts at speed, preventing a flickering stripe.
function tread() {
  const width = 1024;
  const height = 128;
  const pixels = new Uint8Array(width * height * 4);
  const random = randomStream(1994);
  for (let y = 0; y < height; y++) {
    const row = Math.abs((24 * (y + 0.5)) / height - 12);
    const grooves = row < 0.43 || Math.abs(row - 3) < 0.39;
    const rib = Math.abs(row - 8.1) < 0.15 || Math.abs(row - 10.25) < 0.19;
    for (let x = 0; x < width; x++) {
      const cut = (x / 16 + 0.19 * row) % 1;
      const recess = grooves || (row < 6.9 && cut < (row > 3 ? 0.23 : 0.1));
      const base = recess ? 42 : rib ? 240 : row < 5 ? 150 : 193;
      const value = Math.min(255, Math.round(base + (random() - 0.5) * 48));
      const i = (y * width + x) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }
  const map = new DataTexture(pixels, width, height);
  map.wrapS = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Cast the enamel, oxidised fasteners and darker recesses as a single mesh
// with local colour variation. Each axle uses the same casting on both sides.
function metalwork() {
  const parts: BufferGeometry[] = [];
  const random = randomStream(302);
  function add(geometry: BufferGeometry, paint: number) {
    const tint = new Color(paint);
    const count = geometry.getAttribute("position").count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const wear = 0.79 + 0.26 * random();
      colors[i * 3] = tint.r * wear;
      colors[i * 3 + 1] = tint.g * wear;
      colors[i * 3 + 2] = tint.b * wear;
    }
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    parts.push(geometry.index ? geometry.toNonIndexed() : geometry);
  }
  return { add, finish: () => mergeGeometries(parts) };
}

function cylinder(radius: number, length: number, sides = 20) {
  return new CylinderGeometry(radius, radius, length, sides).rotateX(
    Math.PI / 2,
  );
}

function rim(isFront: boolean) {
  const batch = metalwork();
  const cream = 0xe7cc9d;
  batch.add(cylinder(0.339, 0.14).translate(0, 0, -0.076), 0x211e1b);
  batch.add(
    turned([
      [0.358, -0.125],
      [0.36, 0.142],
      [0.357, 0.168],
      [0.341, 0.174],
      [0.329, 0.16],
      [0.323, 0.098],
      [0.308, 0.085],
    ]),
    cream,
  );
  batch.add(
    turned([
      [0.36, 0.15],
      [0.361, 0.169],
      [0.352, 0.176],
    ]),
    0xc0b4a5,
  );

  // The hand holes go all the way through the pressing, exposing the dark
  // brake drum. The rear dish faces inward to clear the second tire.
  const plate = new Shape();
  plate.absarc(0, 0, 0.329, 0, turn, false);
  const seat = isFront ? 0.143 : 0.061;
  const center = new Path();
  center.absarc(0, 0, 0.2, 0, turn, true);
  plate.holes.push(center);
  batch.add(
    turned(
      [
        [0.211, seat - 0.015],
        [0.211, seat + 0.014],
        [0.194, seat + 0.021],
        [0.111, seat + 0.021],
      ],
      28,
    ),
    cream,
  );
  for (let i = 0; i < 8; i++) {
    const a = (turn * i) / 8;
    const opening = new Path();
    opening.absellipse(
      0.26 * Math.cos(a),
      0.26 * Math.sin(a),
      0.023,
      0.049,
      0,
      turn,
      true,
      a,
    );
    plate.holes.push(opening);
    const x = 0.143 * Math.cos(a);
    const y = 0.143 * Math.sin(a);
    batch.add(
      cylinder(0.029, 0.017, 10).translate(x, y, seat + 0.022),
      0x5e4734,
    );
    batch.add(
      cylinder(0.021, 0.039, 6).translate(x, y, seat + 0.042),
      0xb79974,
    );
  }
  const dish = new ExtrudeGeometry(plate, {
    depth: 0.018,
    curveSegments: 6,
    bevelSegments: 1,
    bevelSize: 0.003,
    bevelThickness: 0.003,
  });
  const p = dish.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const radius = Math.hypot(p.getX(i), p.getY(i));
    const edge = Math.min(1, Math.max(0, (radius - 0.2) / 0.11));
    p.setZ(i, p.getZ(i) + seat + (0.098 - seat) * edge);
  }
  dish.computeVertexNormals();
  batch.add(dish, cream);
  batch.add(
    turned(
      [
        [0.115, seat],
        [0.115, seat + 0.028],
        [0.099, seat + 0.04],
        [0.084, seat + 0.081],
        [0.068, seat + 0.092],
        [0, seat + 0.092],
      ],
      24,
    ),
    0x574637,
  );
  batch.add(cylinder(0.053, 0.014, 8).translate(0, 0, seat + 0.094), 0x9f896d);
  return batch.finish();
}

function runningGear() {
  const batch = metalwork();
  for (const x of [front, rear]) {
    batch.add(cylinder(0.086, 2, 12).translate(x, 0, 0), 0x282323);
    for (const side of [-1, 1]) {
      const width = x === rear ? 0.69 : 0.36;
      const flap = new BoxGeometry(0.034, 0.408, width);
      flap
        .rotateZ(-0.108)
        .translate(x - 0.759, -0.212, side * (1.192 - width / 2));
      batch.add(flap, 0x282727);
    }
  }
  return batch.finish();
}

export function makeWheels() {
  const group = new Group();
  group.name = "Running gear";
  group.position.y = loadedRadius;
  const map = tread();
  const rubber = new MeshStandardMaterial({
    color: 0x35312e,
    map,
    bumpMap: map,
    bumpScale: 0.008,
    roughness: 0.86,
  });
  const enamel = new MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.35,
    roughness: 0.46,
  });
  const tires = new InstancedMesh(casing(), rubber, 6);
  const frontRims = new InstancedMesh(rim(true), enamel, 2);
  const rearRims = new InstancedMesh(rim(false), enamel, 2);
  const frame = new Mesh(
    runningGear(),
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.83,
      metalness: 0.22,
    }),
  );
  for (const mesh of [tires, frontRims, rearRims, frame]) {
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const pose = new Matrix4();
  const steer = new Matrix4();
  const flip = new Matrix4().makeRotationY(Math.PI);
  for (const [i, sign] of [1, -1].entries()) {
    tires.setMatrixAt(i, pose.makeTranslation(front, 0, sign * track));
    tires.setMatrixAt(i + 2, pose.makeTranslation(rear, 0, sign * track));
    tires.setMatrixAt(
      i + 4,
      pose.makeTranslation(rear, 0, sign * (track - 0.345)),
    );
  }
  for (const mesh of [tires, frontRims, rearRims])
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);

  function update(distance: number, wet: number, curvature = 0) {
    const angle = (distance / loadedRadius) % turn;
    // Ackermann steering. Both front wheels point along circles about
    // a common centre on the rear axle, with the inside tyre turning more.
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? track : -track;
      steer.makeRotationY(
        Math.atan2((front - rear) * curvature, 1 + side * curvature),
      );
      tires.setMatrixAt(i, pose.copy(steer).setPosition(front, 0, side));
      pose.makeRotationZ(-angle).premultiply(steer);
      if (i) pose.multiply(flip);
      frontRims.setMatrixAt(i, pose.setPosition(front, 0, side));
      pose.makeRotationZ(-angle - 0.32);
      if (i) pose.multiply(flip);
      rearRims.setMatrixAt(i, pose.setPosition(rear, 0, side));
    }
    tires.instanceMatrix.needsUpdate =
      frontRims.instanceMatrix.needsUpdate =
      rearRims.instanceMatrix.needsUpdate =
        true;
    map.offset.x = angle / turn;
    rubber.roughness = 0.86 - wet * 0.43;
    enamel.roughness = 0.46 - wet * 0.16;
  }
  update(0, 0);
  return { group, update };
}
