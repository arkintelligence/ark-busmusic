import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { batch, type Batch } from "./parts";

const rubber = 0x1b1a1c;
const steel = 0xc6c3b6;
const glass = 0x304752;
const amber = 0xffb123;
const red = 0xef331f;
const beam = 0xffedbc;
const pi = Math.PI;

type Axles = {
  rear: number;
  front: number;
  radius: number;
  track: number;
};

function panel(shape: T.Shape, halfWidth: number, bevel: number) {
  const depth = 2 * (halfWidth - bevel);
  return new T.ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  }).translate(0, 0, -depth / 2);
}

// Two distinct stampings. The sedan has a high rounded boot, prominent
// front wings and chrome grille. The hatch has a steep tailgate and low bonnet.
function saloon(
  body: Batch,
  metal: Batch,
  lamps: Batch,
  paint: number,
  hatch: boolean,
) {
  const axles = hatch
    ? { rear: -1.11, front: 1.07, radius: 0.275, track: 0.61 }
    : { rear: -1.25, front: 1.22, radius: 0.334, track: 0.737 };
  const { rear, front, radius } = axles;
  const end = hatch ? 1.59 : 2.052;
  const side = hatch ? 0.714 : 0.827;
  const waist = hatch ? 0.81 : 0.93;
  const top = hatch ? 1.385 : 1.535;
  const taxi = !hatch && paint === rubber;
  const roof = taxi ? 0xf6ad1c : paint;
  const bevel = hatch ? 0.041 : 0.075;
  const sill = 0.245 + bevel;
  const arch = radius + 0.055 + bevel;
  const bodySide = new T.Shape();
  bodySide.moveTo(-end, sill + 0.076);
  for (const x of [rear, front]) {
    bodySide.lineTo(x - arch, sill);
    bodySide.absarc(x, sill, arch, pi, 0, true);
  }
  bodySide.lineTo(end - 0.06, sill + 0.075);
  if (hatch) {
    bodySide.lineTo(end, 0.708);
    bodySide.lineTo(0.91, waist - bevel);
    bodySide.lineTo(-end, waist - bevel);
  } else {
    bodySide.lineTo(end, 0.68);
    bodySide.quadraticCurveTo(end, 0.85, 1.49, 0.878);
    bodySide.lineTo(-1.21, 0.883);
    bodySide.quadraticCurveTo(-end, 0.884, -end, 0.653);
  }
  bodySide.closePath();
  body.add(panel(bodySide, side, bevel), paint);
  body.box(rubber, [0, 0.337, 0], [2 * end - 0.32, 0.228, side * 1.39]);

  // Glazing narrows toward the drip rail. The sloping windscreen and the
  // rear window continue around the corners behind the pillars.
  const tail = hatch ? -1.542 : -1.423;
  const c = hatch ? -1.377 : -1.004;
  const a = hatch ? 0.364 : 0.508;
  const rake = 0.929;
  const slope = (rake - a) / (top - 0.088 - waist);
  const screen = (height: number) =>
    rake + 0.045 * Math.hypot(1, slope) + 0.011 - slope * height;
  const cabin = new T.Shape();
  cabin.moveTo(tail, waist);
  cabin.lineTo(rake, waist);
  cabin.lineTo(a, top - 0.088);
  cabin.lineTo(c, top - 0.088);
  cabin.closePath();
  const glazing = panel(cabin, side - 0.05, 0.045);
  const vertices = glazing.getAttribute("position");
  const taper = 0.101 / (top - waist);
  for (let i = 0; i < vertices.count; i++) {
    const z = vertices.getZ(i);
    vertices.setZ(i, z - Math.sign(z) * (vertices.getY(i) - waist) * taper);
  }
  glazing.computeVertexNormals();
  metal.add(glazing, glass);
  // The older sedan has a much softer roof pressing than the hatchback.
  const cap = new RoundedBoxGeometry(
    a - c + 0.234,
    0.465,
    2 * side - 0.205,
    2,
    hatch ? 0.079 : 0.222,
  );
  body.add(cap.scale(1, 0.33, 1).translate((a + c) / 2, top - 0.05, 0), roof);
  if (hatch) {
    body.rod(rubber, [-1.587, 0.872, -0.43], [-1.532, 1.033, 0.072], 0.013);
    body.box(rubber, [-1.641, 0.679, 0], [0.029, 0.08, 0.338], 0.011);
    body.box(steel, [-1.662, 0.677, 0], [0.017, 0.037, 0.193], 0.008);
  }
  if (taxi) {
    body.box(rubber, [0.077, top + 0.047, 0], [0.373, 0.079, 0.354], 0.03);
    lamps.box(amber, [0.077, top + 0.106, 0], [0.315, 0.081, 0.334], 0.03);
  }
  for (const s of [-1, 1]) {
    const z = side * s;
    const low = (side - 0.05) * s;
    const high = (side - 0.137) * s;
    for (const [x, u, width] of [
      [tail, c, 0.077],
      [-0.223, -0.245, 0.043],
      [rake, a, 0.047],
    ]) {
      body.rod(roof, [x, waist, low], [u, top - 0.071, high], width);
    }
    metal.rod(steel, [tail, waist, low], [rake, waist, low], 0.017);
    if (!hatch) {
      metal.rod(steel, [0.586, waist, low], [0.526, top - 0.136, high], 0.015);
      metal.rod(steel, [c, top - 0.108, high], [a, top - 0.108, high], 0.014);
      metal.rod(steel, [-0.798, 0.281, z], [0.767, 0.281, z], 0.023);
    }
    const blade = 0.304 * s;
    body.rod(
      rubber,
      [screen(0.037), waist + 0.037, blade + 0.159],
      [screen(0.088), waist + 0.088, blade - 0.021],
      0.012,
    );
    body.rod(
      rubber,
      [screen(0.065), waist + 0.065, blade + 0.184],
      [screen(0.111), waist + 0.111, blade - 0.226],
      0.014,
    );
    body.box(
      hatch ? rubber : steel,
      [0, waist - 0.105, z],
      [end * 1.77, 0.023, 0.018],
    );
    for (const x of [-0.928, -0.223, 0.854]) {
      const lower = Math.abs(x) > 0.5 ? 0.649 : 0.266;
      body.box(
        rubber,
        [x, (waist + lower - 0.051) / 2, z],
        [0.013, waist - lower - 0.051, 0.009],
      );
    }
    for (const x of [-0.756, -0.095]) {
      metal.box(steel, [x, waist - 0.062, z], [0.149, 0.029, 0.049], 0.013);
    }
    body.rod(
      rubber,
      [0.765, waist, low],
      [0.742, waist + 0.104, z + s * 0.15],
      0.021,
    );
    body.box(
      hatch ? rubber : steel,
      [0.73, waist + 0.11, z + s * 0.103],
      [0.082, 0.109, 0.183],
      0.036,
    );
    const f = end + bevel;
    if (hatch) {
      lamps.box(beam, [f, 0.624, 0.468 * s], [0.043, 0.147, 0.29], 0.017);
      lamps.box(amber, [f, 0.624, 0.644 * s], [0.045, 0.148, 0.062]);
    } else {
      body.box(paint, [1.779, 0.688, 0.612 * s], [0.659, 0.36, 0.366], 0.17);
      metal.rod(
        steel,
        [f - 0.043, 0.682, 0.602 * s],
        [f + 0.034, 0.682, 0.602 * s],
        0.14,
      );
      lamps.rod(
        beam,
        [f + 0.035, 0.682, 0.602 * s],
        [f + 0.051, 0.682, 0.602 * s],
        0.116,
      );
      lamps.box(amber, [f, 0.521, 0.602 * s], [0.089, 0.056, 0.119], 0.023);
      metal.box(
        steel,
        [f + 0.037, 0.41, 0.461 * s],
        [0.106, 0.25, 0.076],
        0.023,
      );
    }
    const lampZ = (side - 0.097) * s;
    const w = hatch ? 0.206 : 0.108;
    metal.box(
      steel,
      [-f + 0.051, 0.6, lampZ],
      [0.126, 0.252, w + 0.026],
      0.027,
    );
    lamps.box(red, [-f + 0.042, 0.573, lampZ], [0.157, 0.154, w], 0.023);
    lamps.box(amber, [-f + 0.042, 0.685, lampZ], [0.155, 0.061, w], 0.017);
    const bumper = hatch ? body : metal;
    bumper.box(
      hatch ? rubber : steel,
      [s * f, 0.392, 0],
      [0.164, 0.115, 2 * side - 0.022],
      0.05,
    );
    body.box(
      taxi ? amber : 0xe7e1cc,
      [s * (f + 0.088), 0.392, 0],
      [0.012, 0.115, 0.352],
    );
  }
  const bars = hatch ? 2 : 5;
  body.box(
    rubber,
    [end + bevel, 0.616, 0],
    [0.048, hatch ? 0.155 : 0.275, 0.666],
  );
  for (let n = 0; n < bars; n++) {
    metal.box(
      steel,
      [end + bevel + 0.028, 0.616 + (n - (bars - 1) / 2) * 0.05, 0],
      [0.017, 0.018, 0.627],
    );
  }
  return { axles, end: end + bevel, width: side * 2 };
}

function rickshaw(body: Batch, metal: Batch, lamps: Batch) {
  const axles = { rear: -0.828, front: 0.993, radius: 0.214, track: 0.491 };
  // Open passenger bay, canvas hood and a single steerable front wheel.
  body.box(rubber, [-0.23, 0.315, 0], [2.018, 0.117, 1.119], 0.048);
  body.box(amber, [-0.864, 0.621, 0], [0.703, 0.535, 1.219], 0.095);
  body.box(rubber, [-1.108, 1.237, 0], [0.253, 0.917, 1.145], 0.11);
  body.box(rubber, [-0.227, 1.634, 0], [1.949, 0.307, 1.247], 0.142);
  metal.box(glass, [-1.235, 1.259, 0], [0.03, 0.292, 0.72], 0.014);
  body.box(amber, [0.769, 0.72, 0], [0.446, 0.797, 1.04], 0.178);
  body.box(amber, [1.043, 0.499, 0], [0.518, 0.114, 0.258], 0.052);
  metal.box(glass, [0.769, 1.297, 0], [0.054, 0.55, 0.962], 0.024);
  metal.rod(steel, [0.969, 0.691, 0], [1.039, 0.691, 0], 0.139);
  lamps.rod(beam, [1.04, 0.691, 0], [1.065, 0.691, 0], 0.111);
  body.rod(rubber, [0.599, 0.947, -0.249], [0.599, 0.947, 0.249], 0.025);
  body.rod(rubber, [0.291, 0.321, 0], [0.291, 0.593, 0], 0.067);
  for (const s of [-1, 1]) {
    body.rod(
      rubber,
      [0.839, 0.851, s * 0.478],
      [0.723, 1.59, s * 0.488],
      0.055,
    );
    body.rod(rubber, [0.021, 0.334, s * 0.54], [0.021, 1.613, s * 0.54], 0.037);
    metal.rod(
      steel,
      [0.885, 0.936, s * 0.139],
      [0.985, 0.205, s * 0.094],
      0.024,
    );
    body.box(rubber, [-0.788, 0.663, s * 0.605], [0.846, 0.166, 0.043]);
    lamps.box(red, [-1.212, 0.632, s * 0.44], [0.06, 0.123, 0.106], 0.026);
    lamps.box(amber, [0.973, 0.856, s * 0.354], [0.072, 0.092, 0.109], 0.025);
    metal.rod(
      steel,
      [0.801, 0.936, s * 0.447],
      [0.837, 1.179, s * 0.648],
      0.016,
    );
    body.box(rubber, [0.837, 1.179, s * 0.648], [0.074, 0.13, 0.12], 0.036);
    // Bent elbows on the grips, feet set either side of the fork.
    body.rod(
      0xb59a72,
      [0.266, 1.045, s * 0.164],
      [0.374, 0.916, s * 0.192],
      0.065,
    );
    body.rod(
      0x9c5d39,
      [0.374, 0.916, s * 0.192],
      [0.61, 0.954, s * 0.214],
      0.045,
    );
    body.rod(
      0x494336,
      [0.263, 0.76, s * 0.087],
      [0.456, 0.718, s * 0.134],
      0.087,
    );
    body.rod(
      0x494336,
      [0.446, 0.734, s * 0.134],
      [0.49, 0.432, s * 0.148],
      0.066,
    );
    body.box(rubber, [0.519, 0.415, s * 0.148], [0.166, 0.09, 0.117], 0.032);
  }
  body.box(0x522e20, [-0.581, 0.711, 0], [0.436, 0.191, 1.087], 0.086);
  body.box(rubber, [0.25, 0.645, 0], [0.32, 0.195, 0.499], 0.084);
  body.box(0xb59a72, [0.256, 0.923, 0], [0.245, 0.402, 0.434], 0.105);
  body.add(
    new T.SphereGeometry(0.13, 10, 8).translate(0.285, 1.238, 0),
    0x844927,
  );
  body.add(
    new T.SphereGeometry(0.129, 10, 8).translate(0.253, 1.287, 0),
    rubber,
  );
  return { axles, end: 1.206, width: 1.233 };
}

// One turned casing and stamped rim shared by all the wheels on a vehicle.
// The casing, rim vents and hub cap rotate together around the axle.
function wheelGeometry(r: number) {
  const wheel = batch();
  const profile = [
    [0.53, -0.285],
    [0.87, -0.285],
    [0.988, -0.228],
    [1, -0.176],
    [1, 0.176],
    [0.988, 0.228],
    [0.87, 0.285],
    [0.61, 0.313],
    [0.53, 0.28],
  ];
  wheel.add(
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(r * x, r * y)),
      24,
    ).rotateX(pi / 2),
    rubber,
  );
  wheel.add(
    new T.CylinderGeometry(0.595 * r, 0.595 * r, 0.622 * r, 24).rotateX(pi / 2),
    steel,
  );
  for (let n = 0; n < 8; n++) {
    const angle = (2 * pi * n) / 8;
    const x = r * 0.472 * Math.cos(angle),
      y = r * 0.472 * Math.sin(angle);
    wheel.add(
      new T.CylinderGeometry(r * 0.08, r * 0.08, 0.022 * r, 7)
        .rotateX(pi / 2)
        .translate(x, y, r * 0.312),
      0x343133,
    );
  }
  wheel.add(
    new T.SphereGeometry(0.333 * r, 12, 7)
      .scale(1, 1, 0.374)
      .translate(0, 0, 0.295 * r),
    0xe4e1d2,
  );
  return wheel.geometry();
}

function makeWheels({ radius, track, rear, front }: Axles, three: boolean) {
  const centres = [
    [rear, track],
    [rear, -track],
    ...(three
      ? [[front, 0]]
      : [
          [front, track],
          [front, -track],
        ]),
  ];
  const mesh = new T.InstancedMesh(
    wheelGeometry(radius),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.56,
      metalness: 0.14,
    }),
    centres.length,
  );
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = true;
  const pose = new T.Matrix4();
  const spin = new T.Matrix4();
  function roll(distance: number, steer: number) {
    for (let i = 0; i < centres.length; i++) {
      const [x, z] = centres[i];
      // Mirror the outside face, preserving the axle's rolling direction.
      spin.makeRotationZ((distance / radius) * (z < 0 ? 1 : -1));
      pose.makeRotationY((z < 0 ? pi : 0) + (x === front ? steer : 0));
      mesh.setMatrixAt(i, pose.multiply(spin).setPosition(x, radius, z));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, roll };
}

function roadLight(end: number, width: number, auto: boolean, map: T.Texture) {
  const shadow = new T.Mesh(
    new T.PlaneGeometry(end * 3.12, width * 1.95).rotateX(-pi / 2),
    new T.MeshBasicMaterial({
      color: 0x0c0a12,
      map,
      transparent: true,
      opacity: 0.77,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.016;
  const soft = batch();
  soft.add(
    new T.PlaneGeometry(6.7, width * 1.51)
      .rotateX(-pi / 2)
      .translate(end + 2.21, 0.024, 0),
    0xb79a65,
  );
  for (const s of [-1, 1]) {
    const z = s * (width / 2 - 0.065);
    soft.add(new T.PlaneGeometry(0.68, 0.51).translate(-end, 0.594, z), red);
    if (!auto)
      soft.add(new T.PlaneGeometry(0.96, 0.72).translate(end, 0.66, z), beam);
  }
  if (auto)
    soft.add(new T.PlaneGeometry(0.78, 0.64).translate(1.122, 0.69, 0), beam);
  const glow = new T.Mesh(
    soft.geometry(),
    new T.MeshBasicMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.material.forceSinglePass = true;
  return { shadow, glow };
}

export type Vehicle = "taxi" | "sedan" | "hatch" | "auto";

export function makeVehicle(kind: Vehicle, map: T.Texture, paint = 0xede3cb) {
  const group = new T.Group();
  group.name = kind;
  const body = batch(),
    metal = batch(),
    lamps = batch();
  const auto = kind === "auto";
  const { axles, width, end } = auto
    ? rickshaw(body, metal, lamps)
    : saloon(
        body,
        metal,
        lamps,
        kind === "taxi" ? rubber : paint,
        kind === "hatch",
      );
  const enamel = new T.Mesh(
    body.geometry(),
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.14 }),
  );
  const trim = new T.Mesh(
    metal.geometry(),
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.29,
      roughness: 0.2,
    }),
  );
  const lenses = new T.Mesh(
    lamps.geometry(),
    new T.MeshBasicMaterial({ vertexColors: true }),
  );
  enamel.castShadow = enamel.receiveShadow = true;
  trim.castShadow = trim.receiveShadow = true;
  const wheels = makeWheels(axles, auto);
  const { shadow, glow } = roadLight(end, width, auto, map);
  group.add(enamel, trim, lenses, wheels.mesh, shadow, glow);

  const finishes = [
    enamel.material,
    trim.material,
    lenses.material,
    wheels.mesh.material,
  ];
  for (const finish of finishes) finish.transparent = true;
  function update(
    travel: number,
    steer: number,
    power: number,
    wet: number,
    visibility: number,
  ) {
    for (const finish of finishes) finish.opacity = visibility;
    shadow.material.opacity = 0.77 * visibility;
    enamel.material.roughness = 0.38 - 0.18 * wet;
    lenses.material.color.setScalar(0.59 + 1.18 * power);
    glow.visible = power > 0.01;
    glow.material.opacity = (0.31 + 0.15 * wet) * power * visibility;
    wheels.roll(travel, steer);
  }
  return { group, axles, update };
}
