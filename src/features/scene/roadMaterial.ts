import { surface, type Context } from "./optics";
import { randomStream } from "./world";

const width = 1152;

// Interpolate a periodic field. Long undulations locate low patches that
// collect water, shorter ones model the aggregate under a moving shutter.
function octave(
  field: Float32Array,
  columns: number,
  rows: number,
  strength: number,
  random: () => number,
) {
  const height = field.length / width;
  const values = new Float32Array(columns * (rows + 1));
  for (let i = 0; i < values.length; i++)
    values[i] = strength * (2 * random() - 1);
  const line = new Float32Array(columns + 1);
  for (let y = 0; y < height; y++) {
    const v = (y * rows) / height;
    const dy = v - Math.floor(v);
    const row = Math.floor(v) * columns;
    for (let i = 0; i < columns; i++)
      line[i] = values[row + i] * (1 - dy) + values[row + columns + i] * dy;
    line[columns] = line[0];
    for (let x = 0; x < width; x++) {
      const u = (x * columns) / width;
      const first = Math.floor(u);
      field[y * width + x] +=
        line[first] + (line[first + 1] - line[first]) * (u - first);
    }
  }
}

function repairs(ctx: Context, random: () => number, height: number) {
  // Irregular tar seams, with a lighter edge where the fill catches light.
  for (let i = 0; i < 5; i++) {
    let x = 36 + i * 214 + random() * 85;
    let y = height * (0.32 + random() * 0.5);
    const seam = new Path2D();
    seam.moveTo(x, y);
    for (let j = 0; j < 17; j++) {
      x += 2 + random() * 5;
      y += (random() - 0.48) * 5;
      seam.lineTo(x, y);
    }
    if (i === 1) {
      seam.lineTo(x + 34, y + 20);
      seam.lineTo(x - 49, y + 18);
      seam.closePath();
      ctx.fillStyle = "#100f152f";
      ctx.fill(seam);
    }
    ctx.strokeStyle = "#110e11a0";
    ctx.lineWidth = i === 1 ? 1.6 : 1;
    ctx.stroke(seam);
    ctx.save();
    ctx.translate(0, 1.25);
    ctx.strokeStyle = "#f2e1ba2c";
    ctx.stroke(seam);
    ctx.restore();
  }
}

function makeBand(
  top: number,
  height: number,
  overlap: number,
  taper: number,
  speed: number,
  period: number,
) {
  const random = randomStream(period);
  const rows = Math.ceil((height * 0.65) / speed);
  const road = surface(width, rows);
  const water = surface(width, rows);
  const dry = road.createImageData(width, rows);
  const wet = water.createImageData(width, rows);
  const dips = new Float32Array(width * rows);
  const stone = new Float32Array(width * rows);
  octave(dips, 9, 3, 1, random);
  octave(dips, 29, 8, 0.6, random);
  octave(stone, 73, 22, 16, random);
  octave(stone, 230, rows, 28, random);
  for (let j = 0; j < rows; j++) {
    const y = top + (j * height) / rows;
    const track =
      Math.exp(-(((y - 12) / 10) ** 2)) +
      Math.exp(-(((y - 58) / 12) ** 2)) +
      Math.exp(-(((y - 135) / 20) ** 2));
    const rut = track * (9 + random() * 9);
    const grit = y < -6 ? 16 : 0;
    const streak = 8 * (random() - 0.5);
    const edge = Math.min(1, (y - top) / overlap, (top + height - y) / taper);
    for (let x = 0; x < width; x++) {
      const index = j * width + x;
      const k = 4 * index;
      const grain = stone[index] + 63 * (random() - 0.5);
      const brightness = 83 + streak + grain + grit - 12 * dips[index] - rut;
      dry.data[k] = brightness + grit * 0.45;
      dry.data[k + 1] = brightness;
      dry.data[k + 2] = brightness + 2 - grit * 0.7;
      dry.data[k + 3] = 255;

      // Smooth film on the low spots, with tiny broken specular highlights.
      const pool = Math.min(
        1,
        Math.max(0, 4 * (dips[index] + track * 0.27 - 0.43) + grain / 40),
      );
      const value = 143 + stone[index] * 1.6 + streak * 2;
      wet.data[k] = value;
      wet.data[k + 1] = value + 15;
      wet.data[k + 2] = value + 32;
      wet.data[k + 3] = edge * (5 + 102 * pool + Math.max(0, grain - 24) * 2.8);
    }
  }
  road.putImageData(dry, 0, 0);
  water.putImageData(wet, 0, 0);
  repairs(road, random, rows);
  if (top < 0) {
    road.fillStyle = "#e7d9b67a";
    road.fillRect(0, 4, width, 2);
    for (let i = 0; i < 740; i++) {
      road.fillStyle = i % 2 ? "#2c2a2599" : "#f3dbb264";
      road.fillRect(random() * width, random() * 9, random() * 4, 1.4);
    }
  } else {
    // Overlapping depths carry complementary fades, never hard slice edges.
    const fade = road.createLinearGradient(0, 0, 0, (rows * overlap) / height);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(1, "#000");
    road.globalCompositeOperation = "destination-in";
    road.fillStyle = fade;
    road.fillRect(0, 0, width, rows);
  }
  return {
    top,
    height,
    speed,
    period,
    rows,
    width,
    road: road.createPattern(road.canvas, "repeat-x")!,
    water: water.createPattern(water.canvas, "repeat-x")!,
  };
}

function makeDash(seed: number) {
  const random = randomStream(seed);
  const ctx = surface(270, 10);
  ctx.fillStyle = "#efe5ca";
  ctx.fillRect(2, 1, 266, 8);
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 145; i++) {
    ctx.globalAlpha = 0.25 + random() * 0.7;
    ctx.fillRect(random() * 270, random() * 11 - 1, 1 + random() * 8, 1.6);
  }
  return ctx.canvas;
}

export function makeAsphalt() {
  return {
    bands: [
      makeBand(-20, 88, 1, 46, 1, 2270),
      makeBand(22, 144, 44, 80, 1.18, 2670),
      makeBand(86, 310, 76, 136, 1.5, 3510),
    ],
    dashes: [makeDash(13), makeDash(52), makeDash(131)],
  };
}
