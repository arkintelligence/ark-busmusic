import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeFinish } from "./finish";

const arches = [-2.88, 3.34];
const rail = 1.23;
const panes = [
  // Ends in metres, then the window's interior on the original upholstery atlas.
  [-5.18, -4.22, 66, 228],
  [-4.1, -2.52, 265, 547],
  [-2.4, -0.93, 588, 839],
  [-0.81, 0.69, 882, 1142],
  [0.81, 2.31, 1184, 1450],
  [2.43, 3.36, 1487, 1642],
  [3.55, 4.31, 1692, 1806],
];
const sill = 1.99,
  header = 2.915;

function rounded(
  path: T.Path,
  l: number,
  b: number,
  r: number,
  t: number,
  corner: number,
) {
  path.moveTo(l + corner, b);
  path.lineTo(r - corner, b);
  path.quadraticCurveTo(r, b, r, b + corner);
  path.lineTo(r, t - corner);
  path.quadraticCurveTo(r, t, r - corner, t);
  path.lineTo(l + corner, t);
  path.quadraticCurveTo(l, t, l, t - corner);
  path.lineTo(l, b + corner);
  path.quadraticCurveTo(l, b, l + corner, b);
  path.closePath();
  return path;
}

function quarterLight() {
  const p = new T.Shape();
  p.moveTo(4.65, 1.99);
  p.lineTo(5.25, 1.99);
  p.lineTo(4.93, 2.915);
  p.lineTo(4.65, 2.915);
  p.closePath();
  return p;
}

function coachwork() {
  // A closed coachbuilder's shell with real wheel arches and window reveals.
  const p = new T.Shape();
  p.moveTo(-5.4, 0.52);
  for (const x of arches) {
    p.lineTo(x - 0.77, 0.52);
    p.absarc(x, 0.59, 0.77, Math.PI, 0, true);
    p.lineTo(x + 0.77, 0.52);
  }
  p.lineTo(5.42, 0.52);
  p.lineTo(5.43, 1.88);
  p.lineTo(5.025, 3.06);
  p.lineTo(5.025, 3.21);
  p.quadraticCurveTo(5.025, 3.31, 4.85, 3.31);
  p.lineTo(-5.13, 3.31);
  p.quadraticCurveTo(-5.43, 3.31, -5.43, 3.02);
  p.lineTo(-5.43, 0.63);
  p.closePath();
  for (const [l, r] of panes)
    p.holes.push(rounded(new T.Path(), l, sill, r, header, 0.09));
  p.holes.push(quarterLight());
  const geo = new T.ExtrudeGeometry(p, {
    depth: 2.42,
    bevelSegments: 3,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    curveSegments: 14,
  });
  geo.translate(0, 0, -1.21);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i);
    uv.setXY(i, (x + 5.45) / 10.9, (y - 0.51) / 2.82);
  }
  return geo;
}

function trim(l: number, r: number, edge: number, thickness: number) {
  const shape = new T.Shape();
  rounded(shape, l - edge, sill - edge, r + edge, header + edge, 0.09 + edge);
  const b = edge - thickness;
  shape.holes.push(
    rounded(new T.Path(), l - b, sill - b, r + b, header + b, 0.09 + b),
  );
  return new T.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelSize: 0.004,
    bevelThickness: 0.006,
    bevelSegments: 1,
    curveSegments: 4,
  });
}

function windowInsert(
  l: number,
  r: number,
  from: number,
  to: number,
  driver: boolean,
  glass: boolean,
) {
  const geo = new T.PlaneGeometry(r - l, header - sill).translate(
    (l + r) / 2,
    (header + sill) / 2,
    0,
  );
  const { uv, position } = geo.attributes;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    if (glass) uv.setX(i, (position.getX(i) + 5.45) / 10.9);
    else
      uv.setXY(
        i,
        (from + (to - from) * u) / 1983,
        1 - (179 - v * (driver ? 150 : 166)) / 192,
      );
  }
  return geo;
}

export function makeBody(source: HTMLImageElement, root: HTMLElement) {
  const group = new T.Group();
  group.name = "Coach body";
  const finish = makeFinish(source, root);
  finish.interior.side = T.DoubleSide;
  finish.glass.side = T.DoubleSide;
  finish.glass.forceSinglePass = true;
  const { steel, rubber, running, tail, lamp } = finish;
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  function part(mat: T.Material, geo: T.BufferGeometry, x = 0, y = 0, z = 0) {
    const a = batches.get(mat) ?? [];
    a.push((geo.index ? geo.toNonIndexed() : geo).translate(x, y, z));
    batches.set(mat, a);
  }
  function bar(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    part(mat, new T.BoxGeometry(w, h, d), x, y, z);
  }
  part(finish.paint, coachwork());
  bar(rubber, 0.02, 0.51, 0, 10.55, 0.31, 1.16);
  // The shaped arches are finished with a rolled chrome lip and dark liner.
  for (const x of arches) {
    part(
      rubber,
      new T.CylinderGeometry(0.755, 0.755, 1.08, 36)
        .rotateX(Math.PI / 2)
        .scale(1, 0.79, 1),
      x,
      0.737,
    );
    for (const side of [-1, 1]) {
      for (const [radius, tube, mat] of [
        [0.759, 0.036, rubber],
        [0.795, 0.032, steel],
      ] as const)
        part(
          mat,
          new T.TorusGeometry(radius, tube, 8, 38, Math.PI),
          x,
          0.59,
          side * rail,
        );
    }
  }
  for (const side of [-1, 1]) {
    const z = side * rail;
    for (const [i, [l, r, a, b]] of panes.entries()) {
      const driver = i === panes.length - 1;
      part(rubber, trim(l, r, 0.027, 0.052), 0, 0, z - 0.011);
      part(steel, trim(l, r, 0.038, 0.011), 0, 0, z - 0.007);
      // The saloon, reflective glass and sash are at separate depths.
      part(
        finish.interior,
        windowInsert(l, r, a, b, driver, false),
        0,
        0,
        side * 1.137,
      );
      part(
        finish.glass,
        windowInsert(l, r, a, b, driver, true),
        0,
        0,
        side * 1.21,
      );
      bar(
        lamp,
        (l + r) / 2,
        header - 0.065,
        side * 1.149,
        (r - l) * 0.39,
        0.015,
        0.021,
      );
      if (!driver) {
        bar(steel, (l + r) / 2, 2.442, z, r - l, 0.027, 0.027);
        bar(steel, (l + r) / 2, 2.218, z, 0.021, 0.451, 0.035);
      }
    }
    part(rubber, new T.ShapeGeometry(quarterLight()), 0, 0, side * 1.12);
    part(finish.glass, new T.ShapeGeometry(quarterLight()), 0, 0, side * 1.2);
    // Rain gutters, belt mouldings, lower rub rails and hatch hardware.
    for (const [x, y, w, h] of [
      [-0.19, 3.043, 10.38, 0.034],
      [-0.01, 1.905, 10.8, 0.045],
      [-0.02, 1.78, 10.81, 0.019],
    ]) {
      bar(steel, x, y, z, w, h, 0.05);
    }
    for (const [a, b] of [
      [-5.39, -3.7],
      [-2.06, 2.52],
      [4.16, 5.39],
    ]) {
      bar(steel, (a + b) / 2, 0.55, z, b - a, 0.04, 0.046);
      bar(steel, (a + b) / 2, 1.233, z, b - a + 0.27, 0.048, 0.043);
    }
    for (const x of [-1.25, 0.49, 1.81]) {
      bar(rubber, x, 0.87, z, 0.012, 0.616, 0.012);
      for (const y of [0.666, 1.086]) bar(steel, x, y, z, 0.077, 0.046, 0.037);
    }
    for (const x of [3.457, 4.493]) {
      const lower = x < 4 ? 1.384 : 0.584;
      bar(rubber, x, (lower + 3) / 2, z, 0.015, 3 - lower, 0.013);
    }
    bar(steel, 3.69, 1.823, z, 0.195, 0.034, 0.069);
    for (const x of [-5.103, 4.91]) {
      bar(steel, x, 1.454, z, 0.22, 0.121, 0.045);
      bar(running, x, 1.454, z + side * 0.026, 0.165, 0.081, 0.037);
    }
    bar(tail, -5.403, 1.418, z, 0.087, 0.252, 0.04);
    bar(tail, -5.09, 3.174, z, 0.147, 0.064, 0.056);
    for (const y of [0.71, 0.785, 0.86, 0.935, 1.01, 1.085])
      bar(rubber, -4.602, y, z, 0.61, 0.029, 0.02);
    bar(rubber, -5.431, 1.002, side * 1.024, 0.075, 0.563, 0.189);
    bar(tail, -5.472, 1.045, side * 1.024, 0.045, 0.236, 0.148);
    bar(running, -5.472, 1.219, side * 1.024, 0.045, 0.08, 0.148);
  }
  // Rear step, folded roof ladder, exhaust and spare-wheel enclosure.
  part(steel, new RoundedBoxGeometry(0.354, 0.2, 2.54, 2, 0.06), -5.32, 0.595);
  bar(rubber, -5.503, 0.605, 0, 0.034, 0.065, 2.49);
  bar(rubber, -5.424, 2.443, 0, 0.058, 0.975, 1.934);
  for (const z of [0.56, 1.026])
    bar(steel, -5.532, 2.121, z, 0.048, 2.516, 0.038);
  for (let i = 0; i < 10; i++)
    bar(steel, -5.532, 0.924 + i * 0.259, 0.793, 0.033, 0.036, 0.493);
  part(
    steel,
    new T.CylinderGeometry(0.052, 0.052, 0.8, 12).rotateZ(Math.PI / 2),
    -5.13,
    0.406,
    0.845,
  );
  for (const [material, pieces] of batches) {
    const mesh = new T.Mesh(mergeGeometries(pieces), material);
    mesh.castShadow = material === finish.paint || material === steel;
    mesh.receiveShadow = material !== finish.interior;
    group.add(mesh);
  }
  return { group, update: finish.update };
}
