import * as T from "three";
import type { Exposure } from "../exposure";
import { wrap, type Place } from "../world";
import { Architecture, facadeMaps } from "./architecture";
import { lane } from "./path";
import { makeFalloff } from "./parts";

const sides = [-1, 1];
const plaster = 0xfff2d3,
  teak = 0x563525,
  iron = 0x373738;

function windowBay(
  b: Architecture,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  frame: number,
  lit: boolean,
) {
  b.block(x, y, z + 0.062, w + 0.22, h + 0.2, 0.16, frame);
  b.block(x, y, z + 0.149, w + 0.08, h + 0.08, 0.04, 0x211e1d);
  b.block(x, y, z + 0.176, w, h, 0.02, 0xffffff, lit ? "occupied" : "glass");
  b.block(x, y, z + 0.198, 0.063, h, 0.044, frame);
  b.block(x, y + h * 0.23, z + 0.2, w, 0.058, 0.048, frame);
  b.block(x, y - h * 0.5 - 0.095, z + 0.16, w + 0.4, 0.105, 0.39, frame);
}

function entrance(
  b: Architecture,
  x: number,
  z: number,
  w: number,
  frame: number,
) {
  b.block(x, 1.44, z + 0.06, w + 0.3, 2.66, 0.24, frame);
  b.block(x, 1.4, z + 0.194, w, 2.42, 0.06, 0x322520);
  for (const side of sides) {
    const a = x + side * w * 0.25;
    b.block(a, 1.3, z + 0.24, w * 0.46, 2.04, 0.05, teak, "shutters");
    b.block(x + side * 0.08, 1.2, z + 0.28, 0.045, 0.24, 0.05, 0xdba44a);
  }
  b.block(x, 2.47, z + 0.232, w, 0.19, 0.04, plaster, "occupied");
  b.block(x, 0.1, z + 0.65, w + 0.85, 0.2, 1.3, 0x938573);
  b.block(x, 0.22, z + 0.42, w + 0.62, 0.14, 0.84, 0xc3b29e);
}

function aerial(b: Architecture, x: number, base: number, z: number) {
  b.column(x, base + 1.24, z, 0.052, 2.52, iron);
  b.block(x + 0.12, base + 2.4, z, 1.76, 0.034, 0.036, iron);
  for (let i = 0; i < 6; i++)
    b.block(
      x - 0.65 + i * 0.3,
      base + 2.42,
      z,
      0.032,
      0.032,
      1.05 - i * 0.12,
      iron,
    );
}

function balcony(
  b: Architecture,
  x: number,
  base: number,
  width: number,
  trim: number,
) {
  const span = width - 1;
  // Curved concrete ends on the projecting verandas.
  for (const side of sides) {
    const edge = x + side * span * 0.5;
    b.column(edge, base, 3.93, 1.18, 0.21, plaster);
    b.column(edge, base + 0.36, 3.93, 1.09, 0.62, trim);
    b.column(edge, base + 0.69, 3.93, 1.14, 0.075, plaster);
    b.block(edge, base + 0.86, 4.4, 0.045, 0.33, 0.045, iron);
  }
  b.block(x, base, 3.9, span, 0.22, 1.26, plaster);
  b.block(x, base + 0.36, 4.39, span, 0.63, 0.17, trim);
  b.block(x, base + 0.69, 4.39, span, 0.09, 0.25, plaster);
  b.block(x, base + 0.97, 4.4, span, 0.054, 0.06, iron);
  b.block(x, base + 0.86, 4.4, 0.045, 0.33, 0.045, iron);
}

function apartments(b: Architecture, variant: number) {
  const wall = [0xffe6c0, 0xc7d9cb, 0xffdebe][variant];
  const trim = [0x529696, 0xb06c55, 0x75899a][variant];
  const frame = [0x344f50, 0x5e3b28, 0x444659][variant];
  const floors = [3, 2, 3][variant];
  const top = floors * 3.15;
  const half = variant === 1 ? 4.8 : 5.56;
  const wing = (half + 1.06) / 2;
  b.block(0, top * 0.5 - 0.25, 0, half * 2, top + 0.5, 6.8, wall, "plaster");
  b.block(0, 0.05, 0, half * 2 + 0.08, 1.04, 6.89, 0x706359, "stone");
  for (let floor = 0; floor < floors; floor++) {
    const base = floor * 3.15;
    for (const side of sides) {
      for (const pane of sides) {
        const x = side * wing + pane * 0.91;
        windowBay(
          b,
          x,
          base + 1.72,
          3.4,
          1.36,
          1.63,
          frame,
          (floor + side + pane + variant) % 3 !== 0,
        );
      }
      if (floor) {
        balcony(b, side * wing, base, half - 1.58, trim);
        if (side === 1 && floor === 1) {
          const x = wing - 0.95;
          b.block(x, base + 0.9, 4.19, 0.94, 0.33, 0.29, 0x9f4830);
          for (let i = -1; i <= 1; i++)
            b.dome(
              x + i * 0.28,
              base + 1.03,
              4.19,
              0.41,
              i ? 0x455b38 : 0x59744e,
            );
        }
      } else if (variant === 2) {
        b.block(side * wing, 2.99, 4.05, half - 1.26, 0.14, 1.52, trim);
        for (const edge of sides)
          b.column(side * wing + edge * 1.76, 1.4, 4.52, 0.25, 3.04, plaster);
      } else {
        const count = 9;
        const stripe = (half - 1.34) / count;
        for (let i = 0; i < count; i++) {
          const x = side * wing + (i - 4) * stripe;
          const canvas = i % 2 ? 0xf8e9c8 : variant === 1 ? 0x476153 : 0xae4635;
          b.block(x, 2.77, 4, stripe, 0.075, 1.52, canvas, "paint", 0.29);
          b.block(x, 2.48, 4.71, stripe, 0.19, 0.065, canvas);
        }
      }
      b.onSide(side, () => {
        for (const x of [-1.58, 1.54]) {
          windowBay(
            b,
            x,
            base + 1.6,
            half,
            1.36,
            1.32,
            frame,
            (floor === variant ? x : -x) > 0,
          );
          b.block(x, base + 2.49, half + 0.26, 1.95, 0.1, 0.66, plaster);
        }
      });
    }
    b.block(0, base + 3.08, 0, half * 2 + 0.4, 0.15, 7.15, plaster);
  }
  // A raised central stairwell with continuous fins, shaded shopfronts
  // below and a gravity-fed rooftop water tank.
  b.block(0, top * 0.5 + 0.44, 3.24, 2.21, top + 1.25, 1.33, wall, "plaster");
  for (const side of sides)
    b.block(side * 0.92, top * 0.5 + 0.74, 3.95, 0.14, top + 1.84, 0.34, trim);
  for (let y = 3.2; y < top; y += 3.15)
    windowBay(b, 0, y + 0.85, 3.91, 1.12, 1.94, frame, y < 4.5);
  entrance(b, 0, 3.91, 1.28, frame);
  b.block(0, 2.97, 4.26, 2.55, 0.16, 1.38, plaster);
  b.block(0, 2.85, 4.56, 1.03, 0.095, 0.14, plaster, "lantern");
  b.block(0, top + 0.24, 0, half * 2, 0.55, 6.8, wall);
  b.block(0, top + 0.55, 0, half * 2 + 0.26, 0.11, 7.03, trim);
  for (const side of sides)
    b.column(side * (half + 0.09), top * 0.5, 2.89, 0.14, top + 0.72, 0x70695d);
  const tank = variant === 1 ? -2.5 : 2.5;
  b.column(tank, top + 1.16, -0.85, 1.36, 1.32, 0x2d2b2a);
  for (let i = 0; i < 4; i++)
    b.column(tank, top + 0.65 + i * 0.36, -0.85, 1.42, 0.068, iron);
  b.column(tank, top + 1.86, -0.85, 0.88, 0.09, iron);
  aerial(b, -tank, top + 0.55, 0.58);
}

function cottage(b: Architecture, variant: number, goa: boolean) {
  const half = 4.55 - variant * 0.42;
  const wall = (
    goa ? [0xfffaeb, 0xffbf69, 0xb5d3cd] : [0xece5ce, 0xe7e8d3, 0xfac583]
  )[variant];
  const wood = goa ? [0x31645f, 0x354c56, 0x733e31][variant] : 0x30483a;
  const roof = (
    goa ? [0xba5632, 0x9e4027, 0xd26541] : [0x863c2e, 0x4b6959, 0x8c5240]
  )[variant];
  const rise = goa ? 1.82 : 2.54;
  const upstairs = variant === 1;
  const eaves = (goa ? 3.87 : 3.52) + (upstairs ? 2.65 : 0);
  const ridge = eaves + rise;
  const angle = Math.atan2(rise, half);
  const span = half + 0.73;
  b.block(0, eaves * 0.5 - 0.25, 0, half * 2, eaves + 0.5, 6, wall, "plaster");
  b.block(
    0,
    0.065,
    0,
    half * 2 + 0.16,
    1.11,
    6.1,
    goa ? wood : 0x867867,
    "stone",
  );
  b.pediment(0, eaves, 3, half * 2, rise, wall);
  if (upstairs) {
    b.block(0, 3.4, 0, half * 2 + 0.26, 0.13, 6.31, wood);
    b.block(0, 3.74, 3.28, half * 2, 0.15, 0.73, wood);
    b.block(0, 4.47, 3.59, half * 2, 0.092, 0.13, wood);
    for (let i = -13; i <= 13; i++)
      b.block((i * half) / 13, 4.09, 3.59, 0.056, 0.78, 0.056, wood);
    for (const x of [-2.55, 0, 2.55])
      windowBay(b, x, 4.88, 3, 1.21, 1.53, wood, x !== 0);
  }
  for (const side of sides) {
    const x = side * span * 0.5,
      y = ridge - span * 0.5 * Math.tan(angle);
    b.block(
      x,
      y,
      0,
      span / Math.cos(angle) + 0.04,
      0.18,
      7.48,
      roof,
      "roof",
      0,
      -side * angle,
    );
    b.block(
      x,
      y - 0.065,
      3.75,
      span / Math.cos(angle),
      0.24,
      0.14,
      teak,
      "paint",
      0,
      -side * angle,
    );
    b.block(
      x,
      y - 0.06,
      3.84,
      span / Math.cos(angle),
      0.09,
      0.06,
      plaster,
      "paint",
      0,
      -side * angle,
    );
    b.block(side * span, y * 2 - ridge, 0, 0.19, 0.22, 7.64, wood);
    const bay = side * half * 0.59;
    windowBay(b, bay, 1.76, 3, 1.12, 1.61, wood, side > 0 || variant === 0);
    for (const s of sides)
      b.block(bay + s * 0.88, 1.76, 3.09, 0.48, 1.76, 0.13, wood, "shutters");
    b.onSide(side, () => {
      for (const a of [-1.36, 1.36]) {
        windowBay(b, a, 1.64, half, 1.15, 1.43, wood, a < 0);
        if (upstairs) windowBay(b, a, 4.83, half, 1.15, 1.43, wood, a > 0);
      }
    });
  }
  b.block(0, ridge + 0.08, 0, 0.22, 0.13, 7.74, roof);
  windowBay(b, 0, eaves + rise * 0.31, 3, 1.04, 0.58, wood, false);
  entrance(b, 0, 3, 1.38, wood);

  // Shaded front porch and a row of exposed rafter ends.
  b.block(0, 3.28, 3.85, half * 2 + 0.36, 0.16, 2.22, roof, "roof", 0.3);
  b.block(0, 2.88, 4.89, half * 2 + 0.42, 0.2, 0.12, wood);
  for (let x = -half; x < half; x += 0.51)
    b.block(x, 2.94, 4.64, 0.07, 0.1, 0.68, teak, "paint", 0.3);
  for (const side of sides) {
    for (const post of [1.19, half - 0.25]) {
      const x = post * side;
      b.block(x, 1.49, 4.49, 0.19, 2.96, 0.21, goa ? plaster : wood);
      b.block(x, 0.31, 4.49, 0.4, 0.87, 0.43, wood);
      b.block(x, 2.8, 4.49, 0.42, 0.21, 0.42, wood);
    }
    const center = side * (half + 0.94) * 0.5;
    const span = half - 1.44;
    b.block(center, 0.97, 4.49, span, 0.13, 0.18, wood);
    b.block(center, 0.11, 4.49, span, 0.49, 0.21, wood);
    for (let i = -4; i <= 4; i++)
      b.block(
        center + (i * span) / 10,
        0.63,
        4.49,
        0.076,
        0.65,
        0.08,
        goa ? plaster : wood,
      );
  }
  b.block(0, 2.81, 3.64, 0.24, 0.25, 0.24, plaster, "lantern");
  if (goa) {
    b.block(0, ridge + 0.26, 3.7, 0.33, 0.43, 0.37, plaster);
    b.dome(0, ridge + 0.48, 3.7, 0.46, plaster);
    aerial(b, -1.7, ridge - 0.59, -1);
  } else {
    b.block(
      half * 0.5,
      ridge - 0.56,
      -1.55,
      0.74,
      2.26,
      0.86,
      0x886d5a,
      "stone",
    );
    b.block(half * 0.5, ridge + 0.56, -1.55, 0.92, 0.2, 1.04, teak);
    for (const side of sides)
      b.block(side * 1.39, eaves + rise * 0.21, 3.07, 0.13, 1.42, 0.13, wood);
    b.block(0, eaves + 0.065, 3.07, half * 2, 0.15, 0.17, wood);
  }
}

function monastery(b: Architecture, variant: number) {
  const red = variant === 1 ? 0x8d3c26 : 0x822b25;
  const gold = 0xf8b952;
  const levels = variant === 1 ? 2 : 3;
  const high = 2.93;
  const bias = variant === 2 ? -1 : 1;
  for (let i = 0; i < levels; i++) {
    const width = 11 - i * 2.9;
    const x = i * bias * 0.98,
      y = i * high,
      depth = 3.6 - 0.76 * i;
    const skin = i === 2 ? red : plaster;
    b.block(
      x,
      y + high * 0.5 - 0.25,
      0,
      width,
      high + 0.5,
      depth * 2,
      skin,
      "plaster",
    );
    b.block(x, y + high - 0.41, 0, width + 0.14, 0.41, depth * 2 + 0.16, red);
    b.block(x, y + high - 0.25, 0, width + 0.48, 0.1, depth * 2 + 0.44, teak);
    b.block(x, y + high - 0.08, 0, width + 0.74, 0.18, depth * 2 + 0.68, skin);
    for (let j = -4; j <= 4; j++) {
      b.block(
        x + j * width * 0.102,
        y + high - 0.4,
        depth + 0.115,
        0.17,
        0.25,
        0.16,
        gold,
      );
    }
    for (let j = i - 2; j <= 2 - i; j++) {
      const a = x + j * 2.04;
      if (i === 0 && !j) {
        entrance(b, 0, depth, 1.3, red);
      } else {
        windowBay(
          b,
          a,
          y + 1.43,
          depth,
          0.93,
          1.14,
          teak,
          (j + i + variant) % 2 === 0,
        );
        b.block(a, y + 2.18, depth + 0.16, 1.58, 0.2, 0.54, red);
        b.block(a, y + 2.32, depth + 0.11, 1.74, 0.085, 0.58, plaster);
      }
    }
    for (const side of sides) {
      b.onSide(side, () =>
        windowBay(
          b,
          0,
          y + 1.48,
          width * 0.5 + side * x,
          1.14,
          1.25,
          teak,
          i === 1,
        ),
      );
    }
  }
  const y = levels * high;
  for (let j = -1; j <= 1; j++) {
    const x = bias * (levels - 1) * 0.98 + 2.03 * j;
    b.column(x, y + 0.32, 0, 0.4, 0.64, gold);
    b.column(x, y + 0.58, 0, 0.58, 0.14, teak);
    b.dome(x, y + 0.65, 0, 0.56, gold);
    b.column(x, y + 0.91, 0, 0.105, 0.62, gold);
  }
  const mast = -bias * 4.96;
  b.column(mast, 5.14, 1.56, 0.072, 4.6, teak);
  b.block(mast, 6.09, 1.56, 0.46, 2.32, 0.068, plaster);
  b.block(mast, 6.98, 1.56, 0.49, 0.34, 0.09, red);
}

function haveli(b: Architecture, variant: number) {
  const stone = [0xe4ac69, 0xeac181, 0xcd8649][variant];
  const trim = 0xffd991,
    dark = 0x92552e;
  const top = variant === 2 ? 4.24 : 6.84;
  b.block(0, top * 0.5 - 0.25, 0, 10.4, top + 0.5, 6.64, stone, "stone");
  b.block(0, 0.1, 0, 10.64, 1.2, 6.82, dark, "stone");
  for (const y of [3.08, top - 0.26, top + 0.14])
    b.block(0, y, 0, 10.87, 0.13, 7.04, trim);
  for (let i = -8; i <= 8; i++) {
    b.block(i * 0.61, top + 0.32, 3.21, 0.45, 0.44, 0.29, stone);
    b.dome(i * 0.61, top + 0.54, 3.21, 0.4, trim);
  }
  entrance(b, 0, 3.32, 1.51, dark);
  for (const side of sides) {
    for (const x of [2.11, 4.1])
      windowBay(b, x * side, 1.69, 3.32, 0.92, 1.37, teak, x > 4);
    b.onSide(side, () => {
      for (let level = 1.69; level < top; level += 3.12) {
        for (const x of [-1.63, 1.63])
          windowBay(b, x, level, 5.2, 1.32, 1.46, dark, x > 0);
      }
    });
  }

  // Projecting sandstone jharokhas, with turned columns and deep corbels.
  if (top > 5)
    for (const x of [-3.39, 0, 3.39]) {
      b.block(x, 4.62, 3.45, 2.51, 2.19, 1.08, stone, "stone");
      b.block(x, 3.52, 3.94, 2.89, 0.23, 1.6, trim);
      b.block(x, 3.86, 4.54, 2.56, 0.54, 0.17, dark, "shutters");
      b.block(x, 4.17, 4.54, 2.68, 0.1, 0.25, trim);
      windowBay(
        b,
        x,
        4.9,
        3.99,
        2.08,
        1.28,
        teak,
        (x === 0) === (variant === 1),
      );
      for (let i = 0; i < 4; i++) {
        const a = x + (i - 1.5) * 0.82;
        b.block(a, 3.23, 3.75, 0.21, 0.31, 1.17, dark, "paint", -0.53);
        b.column(a, 4.94, 4.47, 0.15, 1.43, trim);
        b.column(a, 5.58, 4.47, 0.35, 0.18, trim);
      }
      b.block(x, 5.76, 4, 2.84, 0.23, 1.75, dark);
      b.block(x, 5.91, 3.93, 3.06, 0.14, 1.98, trim);
    }
  const turret = variant === 0 ? 3.58 : -3.58;
  for (const x of [turret, variant === 1 ? 0 : -turret]) {
    b.block(x, top + 0.32, 1.13, 2.1, 0.47, 2.14, stone);
    for (const i of sides)
      for (const j of sides)
        b.column(x + i * 0.76, top + 1.22, 1.13 + j * 0.75, 0.17, 1.43, trim);
    b.block(x, top + 1.96, 1.13, 2.29, 0.16, 2.26, dark);
    b.block(x, top + 2.09, 1.13, 2.48, 0.16, 2.48, trim);
    b.dome(x, top + 2.16, 1.13, 1.92, stone);
    b.column(x, top + 3.09, 1.13, 0.14, 0.56, dark);
  }
}

const styles: Record<Place, (b: Architecture, variant: number) => void> = {
  bombay: apartments,
  goa: (b, i) => cottage(b, i, true),
  munnar: (b, i) => cottage(b, i, false),
  ladakh: monastery,
  jaisalmer: haveli,
};

// Absolute station and perpendicular setback, in metres. Recycle beyond the
// camera's view, keeping the buildings stationary even while the road bends.
const parcels: Record<Place, [number, number][]> = {
  bombay: [
    [-22, 20],
    [8, 23],
    [48, 18],
    [90, 25],
    [128, 20],
    [167, 26],
    [203, 19],
  ],
  goa: [
    [-18, 18],
    [21, 23],
    [65, 21],
    [107, 24],
    [143, 20],
    [180, 26],
    [211, 21],
  ],
  munnar: [
    [-23, 25],
    [37, 21],
    [96, 27],
    [145, 22],
    [198, 25],
  ],
  ladakh: [
    [-28, 26],
    [29, 24],
    [95, 28],
    [149, 23],
    [193, 26],
  ],
  jaisalmer: [
    [-21, 25],
    [23, 21],
    [68, 25],
    [103, 20],
    [147, 23],
    [195, 22],
  ],
};
const period = 260;

export function makeBuildings() {
  const group = new T.Group();
  group.name = "Roadside buildings";
  const maps = facadeMaps();
  // Ground the buildings beyond the range of the coach's shadow camera.
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x191417,
      map: makeFalloff(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
    Object.values(parcels).flat().length,
  );
  shade.renderOrder = -3;
  shade.frustumCulled = false;
  shade.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(shade);
  const transform = new T.Matrix4();
  const extent = new T.Vector3();
  const districts = (Object.keys(parcels) as Place[]).map((place) => {
    const models = [0, 1, 2].map((i) => {
      const b = new Architecture();
      styles[place](b, i);
      return b.build();
    });
    const plots = parcels[place].map(([station, setback], i) => {
      const material = new T.MeshStandardMaterial({
        ...maps,
        vertexColors: true,
        transparent: true,
        emissive: 0xffecdc,
      });
      const mesh = new T.Mesh(models[i % models.length], material);
      mesh.name = place + " house " + i;
      mesh.receiveShadow = true;
      mesh.scale.y = [1, 0.97, 1.04, 0.94, 1.05, 1, 0.96][i];
      group.add(mesh);
      mesh.geometry.computeBoundingBox();
      const bounds = mesh.geometry.boundingBox!;
      return {
        mesh,
        station,
        setback,
        width: bounds.max.x - bounds.min.x,
        depth: bounds.max.z - bounds.min.z,
      };
    });
    return { place, plots };
  });

  function update(
    _time: number,
    distance: number,
    night: number,
    wet: number,
    mix: Exposure,
  ) {
    shade.count = 0;
    for (const { place, plots } of districts) {
      const alpha = mix.places[place];
      for (const { mesh, station, setback, width, depth } of plots) {
        const delta =
          wrap(station - distance + period * 0.5, period) - period * 0.5;
        // On long bends even a distant plot can be in the shot. Dissolve
        // before recycling it at the other end of the visible road.
        const opacity =
          alpha * (1 - T.MathUtils.smoothstep(Math.abs(delta), 91, 125));
        mesh.visible = opacity > 0.002;
        if (!mesh.visible) continue;
        const material = mesh.material;
        material.opacity = opacity;
        material.roughness = 0.9 - 0.28 * wet;
        material.color.setScalar(1 - 0.12 * wet);
        material.emissiveIntensity =
          0.015 + Math.min(1, night * 1.7 + wet * 0.16) * 1.34;
        const p = lane(distance + delta, -setback, distance);
        mesh.position.set(p.x, p.y, p.z);
        mesh.rotation.y = p.yaw;
        mesh.castShadow = opacity > 0.48;
        const spread = Math.sqrt(opacity);
        extent.set(width * 2.04 * spread, 1, depth * 2.35 * spread);
        transform
          .makeRotationY(p.yaw)
          .scale(extent)
          .setPosition(p.x, 0.002, p.z);
        shade.setMatrixAt(shade.count++, transform);
      }
    }
    shade.instanceMatrix.needsUpdate = true;
  }

  return { group, update };
}
