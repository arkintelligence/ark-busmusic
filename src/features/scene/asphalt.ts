import type { Exposure } from "./exposure";
import { amber, bloom, surface, warm, type Context } from "./optics";
import type { makeAsphalt } from "./roadMaterial";
import { randomStream } from "./world";

type RoadMaterial = ReturnType<typeof makeAsphalt>;

// Broken vertical light columns on the surface film, pre-rendered in two
// phases. Their highlights trade places as different ripples pass the coach.
function shimmer(random: () => number) {
  const ctx = surface(1120, 166);
  for (const [center, color] of [
    [69, "#ff3723"],
    [1045, "#ffeab3"],
  ] as const) {
    ctx.fillStyle = color;
    for (let i = 0; i < 194; i++) {
      const y = random();
      const x = center + (random() - random()) * (17 + y * 60);
      ctx.globalAlpha = (1 - y) * random() * 0.75;
      ctx.fillRect(x - 5, 9 + y * 152, 4 + random() * 20, 0.7 + random() * 2.3);
    }
  }
  return ctx.canvas;
}

export function makeReflection(coach: HTMLCanvasElement) {
  const random = randomStream(784);
  const ctx = surface(800, 176);
  const step = coach.height / 198;
  for (let row = 0; row < 176; row++) {
    const spread = row / 176;
    const shift = (random() - 0.5) * (5 + spread * 36);
    ctx.globalAlpha = (0.36 + random() * 0.61) * (1 - spread) ** 1.35;
    const y = coach.height - (row + 1) * step;
    ctx.drawImage(coach, 0, y, coach.width, step * 1.75, shift, row, 800, 1);
  }
  const soft = surface(800, 176);
  soft.filter = "blur(1.4px)";
  soft.drawImage(ctx.canvas, 0, 0);
  return {
    body: soft.canvas,
    shimmerA: shimmer(random),
    shimmerB: shimmer(random),
  };
}

function drawMaterial(
  ctx: Context,
  material: RoadMaterial,
  left: number,
  right: number,
  distance: number,
  layer: "road" | "water",
) {
  // Project the tiling surfaces from their own depths. The faster near
  // surface fades in over the farther one, concealing hard changes of speed.
  for (const band of material.bands) {
    const origin = (distance * band.speed) % band.period;
    const scale = band.period / band.width;
    ctx.save();
    ctx.translate(-origin, band.top);
    ctx.scale(scale, band.height / band.rows);
    ctx.fillStyle = band[layer];
    ctx.fillRect((left + origin) / scale, 0, (right - left) / scale, band.rows);
    ctx.restore();
  }
}

function markings(
  ctx: Context,
  material: RoadMaterial,
  left: number,
  right: number,
  distance: number,
  night: number,
  wet: number,
) {
  const interval = 560;
  const projection = 1.18;
  const first = Math.floor((left / projection + distance - 135) / interval);
  const last = ((right + 220) / projection + distance) / interval;
  for (let i = first; i < last; i++) {
    const x = (i * interval - distance) * projection;
    ctx.save();
    // Shear each paint stroke towards the horizon, keeping its centre
    // fixed on the same bit of aggregate for its entire time in shot.
    ctx.transform(projection, 0, x / 530, 1, x, 81);
    ctx.globalAlpha = 0.81 - 0.38 * night - 0.1 * wet;
    ctx.drawImage(
      material.dashes[Math.abs(i) % material.dashes.length],
      -135,
      -5,
    );
    ctx.restore();

    // Ceramic road studs in the gaps catch the passing low beam.
    const stud = x - 187;
    const lit = Math.max(0, 1 - Math.abs(stud - 695) / 325) * night;
    ctx.fillStyle = "#121117ae";
    ctx.fillRect(stud - 8, 79, 16, 5);
    ctx.fillStyle = "#e6ae58";
    ctx.fillRect(stud - 6, 78, 11, 3);
    bloom(ctx, stud, 80, 28, 10, warm, lit);
  }
}

export function paintRoad(
  ctx: Context,
  left: number,
  right: number,
  distance: number,
  night: number,
  wet: number,
  material: RoadMaterial,
  bottom = 500,
  exposure?: Exposure,
) {
  const span = right - left;
  ctx.save();
  ctx.fillStyle = "#0a0a11";
  ctx.fillRect(left, -20, span, bottom + 21);
  drawMaterial(ctx, material, left, right, distance, "road");
  const sand = exposure?.places.jaisalmer ?? 0;
  const hills = exposure?.places.munnar ?? 0;
  const twilight = exposure ? 4 * exposure.night * (1 - exposure.night) : 0;
  const daylight = 1 - night;
  const r = Math.round(6 + daylight * (92 + 113 * sand + 77 * twilight));
  const g = Math.round(8 + daylight * (93 + 40 * sand + 26 * hills));
  const b = Math.round(23 + daylight * 65);
  ctx.fillStyle = `rgba(${r},${g},${b},${0.12 + 0.64 * night + 0.13 * wet})`;
  ctx.fillRect(left, -20, span, 417);

  if (wet > 0) {
    const sky = ctx.createLinearGradient(0, -20, 0, 174);
    sky.addColorStop(0, "#dce3ee9c");
    sky.addColorStop(0.32, "#8ba4c143");
    sky.addColorStop(1, "#243e5f00");
    ctx.globalAlpha = wet * (1 - 0.57 * night);
    ctx.fillStyle = sky;
    ctx.fillRect(left, -20, span, 194);
    drawMaterial(ctx, material, left, right, distance, "water");
    ctx.globalAlpha = 1;
  }
  markings(ctx, material, left, right, distance, night, wet);
  // Keep foreground luminance below the music controls and join the
  // rendered road to the page colour even in very tall portrait views.
  const falloff = ctx.createLinearGradient(0, -20, 0, 390);
  falloff.addColorStop(0, "#09091057");
  falloff.addColorStop(0.08, "#09091000");
  falloff.addColorStop(0.4, "#0a0a115e");
  falloff.addColorStop(1, "#0a0a11");
  ctx.fillStyle = falloff;
  ctx.fillRect(left, -20, span, bottom + 21);
  ctx.restore();
}

export function paintContact(
  ctx: Context,
  reflection: ReturnType<typeof makeReflection>,
  wet: number,
  night: number,
  distance = 0,
) {
  if (wet > 0) {
    ctx.save();
    ctx.globalAlpha = 0.8 * wet;
    ctx.drawImage(reflection.body, -500, 1, 1000, 199);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "lighter";
    const shine = wet * (0.18 + 0.82 * night);
    bloom(ctx, -491, 48, 50, 115, "255 48 15", 0.48 * shine);
    bloom(ctx, 485, 44, 62, 105, warm, 0.39 * shine);
    bloom(ctx, 554, 15, 132, 42, amber, 0.42 * shine);
    const phase =
      0.5 + 0.32 * Math.sin(distance / 41) + 0.18 * Math.sin(distance / 73);
    ctx.globalAlpha = phase * shine;
    ctx.drawImage(reflection.shimmerA, -560, 0);
    ctx.globalAlpha = (1 - phase) * shine;
    ctx.drawImage(reflection.shimmerB, -560, 0);
    ctx.restore();
  }
  bloom(ctx, -50, 3, 758, 53, "1 2 9", 0.82);
  bloom(ctx, -156, -9, 594, 39, "0 0 5", 0.95);
  bloom(ctx, 138, -11, 537, 42, "0 0 4", 0.95);
  for (const axle of [-260, 302]) {
    bloom(ctx, axle - 6, 0, 114, 14, "1 1 4", 0.92);
    bloom(ctx, axle, 0, 46, 6, "0 0 0", 1);
  }
}
