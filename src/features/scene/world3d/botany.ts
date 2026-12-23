import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { surface, type Context } from "../optics";
import { randomStream } from "../world";

const tile = 256;
const columns = 3;
const rows = 2;
const cell = { frond: 0, oak: 1, thorn: 2, wood: 3, grass: 4, stone: 5 };
const tau = Math.PI * 2;
const up = new T.Vector3(0, 1, 0);

// The ribs bend with the mesh. Narrow gaps between neighbouring leaflets
// let the silhouette break up naturally against the sun.
function feather(ctx: Context) {
  const random = randomStream(804);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 92; i++) {
      const f = i / 92;
      const y = 241 - f * 238;
      const reach = Math.sin(f * 2.83 + 0.31) ** 0.56;
      const x = 128 + side * (80 + 39 * random()) * reach;
      const tip = y - Math.min(y - 3, (18 + 45 * random()) * reach);
      const g = ctx.createLinearGradient(128, y, x, tip);
      g.addColorStop(0, "#354418");
      g.addColorStop(0.5, side > 0 ? "#819039" : "#62782e");
      g.addColorStop(1, "#b4b054");
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.64 + random() * 0.36;
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo((128 + x) / 2, y - 4, x, tip);
      ctx.quadraticCurveTo((128 + x) / 2, y - 13, 128, y - 3);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#c5a257";
  ctx.beginPath();
  ctx.moveTo(123, tile);
  ctx.lineTo(128, 0);
  ctx.lineTo(133, tile);
  ctx.fill();
}

// Preserve the fine outer leaves on a section of the source canopy. The
// trunk, limbs and their forks are geometry, never part of the cutout.
function leaves(ctx: Context, source: HTMLImageElement, thorn: boolean) {
  if (source?.naturalWidth) {
    const w = source.naturalWidth;
    const h = source.naturalHeight;
    if (thorn) ctx.drawImage(source, 0, 0, w, h * 0.62, 3, 3, 250, 250);
    else ctx.drawImage(source, w * 0.1, 0, w * 0.58, h * 0.305, 3, 3, 250, 250);
    const mask = ctx.createRadialGradient(128, 113, 76, 128, 113, 130);
    mask.addColorStop(0, "#fff");
    mask.addColorStop(1, "#fff0");
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, tile, tile);
    return;
  }
  const random = randomStream(30);
  for (let i = 0; i < 1800; i++) {
    const a = random() * tau,
      r = Math.sqrt(random()) * 111;
    ctx.fillStyle = ["#7a8135", "#465323", "#616531"][i % 3];
    ctx.beginPath();
    ctx.ellipse(128 + r * Math.sin(a), 128 + r * Math.cos(a), 9, 4, a, 0, tau);
    ctx.fill();
  }
}

function tuft(ctx: Context) {
  const random = randomStream(2214);
  for (let i = 0; i < 110; i++) {
    const x = 88 + random() * 80;
    const dx = (random() - 0.48) * 159;
    const y = 12 + random() * 148 + Math.abs(dx);
    const blade = ctx.createLinearGradient(0, y, 0, tile);
    blade.addColorStop(0, ["#c8cd83", "#efd287", "#8a9952"][i % 3]);
    blade.addColorStop(1, "#362c19");
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(x - 4, tile);
    ctx.quadraticCurveTo(x + dx * 0.27, y + 14, x + dx, y);
    ctx.quadraticCurveTo(x + dx * 0.27 + 7, y + 19, x + 4, tile);
    ctx.fill();
  }
}

// A single sRGB atlas allows each species to draw in one instanced batch,
// including bark and cutout leaves in the directional shadow pass.
export function vegetationMap(root: HTMLElement) {
  const ctx = surface(tile * columns, tile * rows);
  const images = root.querySelectorAll<HTMLImageElement>(".tree-source");
  const paint = (slot: number, draw: (ctx: Context) => void) => {
    ctx.save();
    ctx.translate(tile * (slot % columns), tile * Math.floor(slot / columns));
    ctx.beginPath();
    ctx.rect(0, 0, tile, tile);
    ctx.clip();
    draw(ctx);
    ctx.restore();
  };
  paint(cell.frond, feather);
  paint(cell.oak, (c) => leaves(c, images[1], false));
  paint(cell.thorn, (c) => leaves(c, images[2], true));
  paint(cell.grass, tuft);
  const random = randomStream(204);
  for (const slot of [cell.wood, cell.stone])
    paint(slot, (c) => {
      c.fillStyle = slot === cell.wood ? "#937b5b" : "#ae9883";
      c.fillRect(0, 0, tile, tile);
      for (let i = 0; i < 3500; i++) {
        c.fillStyle = i % 2 ? "#241e164f" : "#ffe6b644";
        c.fillRect(
          random() * tile,
          random() * tile,
          1 + random() * 5,
          1 + random() * (slot === cell.wood ? 24 : 4),
        );
      }
      if (slot === cell.wood) {
        for (let i = 0; i < tile; i += 12) {
          c.fillStyle = "#2b211957";
          c.fillRect(0, i, tile, 3);
          c.fillStyle = "#ffd6aa50";
          c.fillRect(0, i + 3, tile, 1);
        }
      }
    });
  const map = new T.CanvasTexture(ctx.canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function part(
  g: T.BufferGeometry,
  slot: number,
  color: number,
  brightness = 1,
) {
  const uv = g.attributes.uv;
  const c = new T.Color(color).multiplyScalar(brightness);
  const colors = new T.BufferAttribute(new Float32Array(uv.count * 3), 3);
  const inset = 4 / tile;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      ((slot % columns) + inset + uv.getX(i) * (1 - 2 * inset)) / columns,
      1 -
        (Math.floor(slot / columns) +
          inset +
          (1 - uv.getY(i)) * (1 - 2 * inset)) /
          rows,
    );
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  return g.setAttribute("color", colors);
}

function limb(start: T.Vector3, end: T.Vector3, base: number, tip: number) {
  const delta = end.clone().sub(start);
  const mid = start.clone().lerp(end, 0.5);
  const tube = new T.CylinderGeometry(
    tip,
    base,
    delta.length() + tip,
    base > 0.12 ? 9 : 5,
    1,
    true,
  );
  tube.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
  );
  return part(tube.translate(mid.x, mid.y, mid.z), cell.wood, 0xffeee0);
}

function frond(length: number, lift: number, bend: number) {
  const blade = new T.PlaneGeometry(1, 1, 2, 7);
  const { position, uv } = blade.attributes;
  for (let i = 0; i < position.count; i++) {
    const t = uv.getY(i),
      side = uv.getX(i) - 0.5;
    const width = 0.32 + 0.91 * Math.sin(t * 2.7);
    position.setXYZ(
      i,
      side * width + bend * t * t,
      lift * t - 2.45 * t * t - Math.abs(side) * width * 0.68,
      length * t * (1.34 - 0.34 * t),
    );
  }
  blade.computeVertexNormals();
  return blade;
}

export function coconut() {
  const random = randomStream(1983);
  const parts: T.BufferGeometry[] = [];
  let crown = new T.Vector3(0, -0.09, 0);
  let radius = 0.26;
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    const top = new T.Vector3(
      t * t - 0.23 * t,
      6.47 * t,
      0.23 * Math.sin(t * 4),
    );
    const next = 0.174 - 0.06 * t;
    parts.push(limb(crown, top, radius, next));
    crown = top;
    radius = next;
  }
  for (let i = 0; i < 18; i++) {
    const f = i / 18;
    const blade = frond(
      2.95 + random() * 0.56 - 1.67 * f ** 3,
      0.36 + 4.22 * f + random() * 0.36,
      random() - 0.5,
    );
    blade
      .rotateY(i * 2.4 + random() * 0.26)
      .translate(crown.x, crown.y + 0.33 * f, crown.z);
    parts.push(
      part(blade, cell.frond, i < 2 ? 0xd19459 : 0xf1ffef, 0.7 + 0.7 * f),
    );
  }
  for (let i = 0; i < 8; i++) {
    const nut = new T.SphereGeometry(0.145, 6, 4).scale(1, 1.38, 1);
    nut.translate(
      crown.x + 0.23 * Math.cos(i * 2.4),
      crown.y - 0.14 * random(),
      crown.z + 0.23 * Math.sin(i * 2.4),
    );
    parts.push(part(nut, cell.stone, 0xc8a72e));
  }
  return mergeGeometries(parts);
}

function spray(
  tip: T.Vector3,
  width: number,
  height: number,
  angle: number,
  thorn: boolean,
  tint: number,
) {
  const leaves = new T.PlaneGeometry(width, height, 2, 2);
  const p = leaves.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / width,
      y = p.getY(i) / height;
    p.setZ(i, width * (0.15 - 0.5 * x * x - 0.21 * y * y));
  }
  leaves.computeVertexNormals();
  leaves.rotateX(-0.28).rotateY(angle).translate(tip.x, tip.y, tip.z);
  return part(leaves, thorn ? cell.thorn : cell.oak, tint, 1.45);
}

export function spreadingTree(species: "oak" | "acacia" | "poplar" | "shrub") {
  const random = randomStream(716);
  const parts: T.BufferGeometry[] = [];
  const thorn = species === "acacia";
  const narrow = species === "poplar";
  const shrub = species === "shrub";
  const tint = narrow ? 0xffea80 : thorn ? 0xffeba5 : 0xcdffde;
  const count = shrub ? 6 : 14;
  const height = shrub ? 0.3 : thorn ? 3.2 : narrow ? 5.4 : 7.1;
  const radius = shrub ? 0.04 : narrow ? 0.112 : 0.23;
  let stem = new T.Vector3(0, -0.08, 0);
  for (let i = 0; i < count; i++) {
    const f = i / count;
    const a = i * 2.4 + random() * 0.43;
    const t = 0.3 + f * 0.7;
    const end = new T.Vector3(
      (thorn ? 0.7 : 0.25) * Math.sin(t * 5),
      t * height,
      0.14 * Math.cos(t * 8),
    );
    const thickness = radius * (1 - f * 0.9);
    parts.push(limb(stem, end, thickness, thickness * 0.89));
    stem = end;
    const reach =
      (0.61 + random() * 0.44) *
      (1 - f ** 3) *
      (thorn ? 3.65 : narrow ? 0.61 : shrub ? 0.68 : 2.15);
    const rise =
      (0.73 + random() * 0.56) * (shrub ? 0.18 : thorn ? 1.26 : 1.45);
    const elbow = end
      .clone()
      .add(new T.Vector3(reach * 0.56, rise * 0.28, 0).applyAxisAngle(up, a));
    const tip = end
      .clone()
      .add(new T.Vector3(reach, rise, 0).applyAxisAngle(up, a + 0.19));
    parts.push(
      limb(end, elbow, thickness * 0.44, thickness * 0.26),
      limb(elbow, tip, thickness * 0.26, thickness * 0.1),
    );
    const w =
      (0.82 + random() * 0.44) *
      (thorn ? 3.24 : narrow ? 1.27 : shrub ? 1.1 : 2.42);
    const h = w * (thorn ? 0.51 : narrow ? 1.86 : 0.89);
    parts.push(
      spray(tip, w, h, a, thorn, tint),
      spray(tip, w, h, a + 1.52, thorn, tint),
    );
  }
  return mergeGeometries(parts);
}

export function rushes() {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const blades = new T.PlaneGeometry(0.94, 0.43, 1, 1);
    blades
      .translate(0, 0.195, 0)
      .rotateX(i * 0.13)
      .rotateY(i * 2.4);
    parts.push(part(blades, cell.grass, 0xffffff));
  }
  return mergeGeometries(parts);
}

export function outcrop() {
  const random = randomStream(1975);
  const parts = [];
  for (let i = 0; i < 8; i++) {
    const r = i ? random() * 0.17 + 0.04 : 0.35;
    const rock = new T.SphereGeometry(r, 7, 4);
    const p = rock.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        z = p.getZ(j);
      p.setY(
        j,
        0.68 * p.getY(j) + x * 0.18 + r * 0.13 * Math.sin((x + z) * 43),
      );
    }
    rock.computeVertexNormals();
    rock
      .rotateY(i * 2.4)
      .translate(i ? random() - 0.5 : 0, 0.022, i ? random() - 0.5 : 0);
    parts.push(part(rock, cell.stone, i % 3 ? 0xe1dcce : 0xffecd1));
  }
  return mergeGeometries(parts);
}
