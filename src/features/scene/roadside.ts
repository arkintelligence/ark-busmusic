import type { Journey } from "../journey/journey";
import { amber, bloom, lamp, warm, type Context } from "./optics";

type PlaceWeights = Record<Journey["place"], number>;

// Precompute the paint colours so dusk changes continuously without allocating
// colour strings for every post and strip of metal on every frame.
function ramp(day: number, night: number) {
  return Array.from({ length: 256 }, (_, step) => {
    const channel = (shift: number) =>
      Math.round(
        (((day >> shift) & 255) * (255 - step) +
          ((night >> shift) & 255) * step) /
          255,
      );
    return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
  });
}

const paint = {
  column: ramp(0x898679, 0x5d5244),
  post: ramp(0x565650, 0x181a25),
  highlight: ramp(0x999585, 0x423f43),
  rim: ramp(0xead6b3, 0xa38a72),
  face: ramp(0xac9f90, 0x594e47),
  channel: ramp(0x3f454b, 0x242633),
  underside: ramp(0x6b6f70, 0x161623),
  wall: ramp(0x545256, 0x14131f),
  cap: ramp(0xb9b193, 0x615654),
  stripe: ramp(0xd29931, 0x8d5f2c),
  sand: ramp(0xb88447, 0x4d3526),
  stone: ramp(0xe2d6ad, 0x9a8d78),
};

function streetlight(
  ctx: Context,
  x: number,
  tone: number,
  intensity: number,
  wet: number,
) {
  ctx.save();
  ctx.translate(x, -34);
  const pole = ctx.createLinearGradient(-7, 0, 7, 0);
  pole.addColorStop(0, "#171724");
  pole.addColorStop(0.32, "#46443b");
  pole.addColorStop(0.61, paint.column[tone]);
  pole.addColorStop(0.9, "#22242b");
  ctx.fillStyle = pole;
  ctx.fillRect(-5, -413, 10, 414);
  ctx.fillRect(-9, -76, 18, 76);
  ctx.fillRect(-13, -13, 26, 13);
  ctx.fillStyle = "#181921";
  ctx.fillRect(-9, -408, 18, 14);
  ctx.beginPath();
  ctx.moveTo(-9, -411);
  ctx.lineTo(-22, -456);
  ctx.lineTo(22, -456);
  ctx.lineTo(9, -411);
  ctx.fill();
  ctx.fillStyle = "#bfb494";
  ctx.beginPath();
  ctx.moveTo(-6, -415);
  ctx.lineTo(-17, -452);
  ctx.lineTo(17, -452);
  ctx.lineTo(6, -415);
  ctx.fill();
  ctx.fillStyle = "#292423";
  ctx.fillRect(-27, -461, 54, 6);
  ctx.beginPath();
  ctx.moveTo(-24, -461);
  ctx.lineTo(0, -481);
  ctx.lineTo(24, -461);
  ctx.fill();
  ctx.fillRect(-3, -482, 6, 30);
  ctx.fillRect(-2, -455, 4, 45);
  if (intensity > 0) {
    ctx.globalCompositeOperation = "lighter";
    bloom(ctx, 0, -431, 183, 180, amber, 0.45 * intensity);
    // lamp sets its own alpha while bloom multiplies the existing alpha.
    lamp(ctx, 0, -433, 26, warm, intensity * ctx.globalAlpha);
    bloom(ctx, 0, 24, 340, 52, amber, 0.25 * intensity);
    bloom(ctx, 0, 84, 65, 191, amber, wet * intensity * 0.41);
    bloom(ctx, 0, 56, 15, 152, warm, wet * intensity * 0.34);
  }
  ctx.restore();
}

function rail(
  ctx: Context,
  left: number,
  right: number,
  distance: number,
  tone: number,
  weights: PlaceWeights,
) {
  const alpha = ctx.globalAlpha;
  const coverage = weights.bombay + weights.munnar;
  // Both roads share a continuous line of posts. Change its profile in place
  // rather than briefly showing two rails moving through one another.
  const hill = weights.munnar / coverage;
  const y = -68 - 9 * hill;
  ctx.globalAlpha = alpha * coverage;
  ctx.fillStyle = paint.post[tone];
  for (
    let x = Math.floor(left / 212) * 212 - (distance % 212);
    x < right;
    x += 212
  ) {
    ctx.fillRect(x, y, 13, -20 - y);
    ctx.fillStyle = paint.highlight[tone];
    ctx.fillRect(x + 9, y, 4, -20 - y);
    ctx.fillStyle = paint.post[tone];
    if (weights.munnar > 0) {
      ctx.globalAlpha = alpha * weights.munnar;
      ctx.fillRect(x + 1, y - 12, 11, 13);
      ctx.fillStyle = "#df752e";
      ctx.fillRect(x + 2, y - 10, 9, 7);
      ctx.fillStyle = paint.post[tone];
      ctx.globalAlpha = alpha * coverage;
    }
  }
  const edge = ctx.createLinearGradient(0, y, 0, y + 20);
  edge.addColorStop(0, paint.rim[tone]);
  edge.addColorStop(0.17, paint.face[tone]);
  edge.addColorStop(0.56, paint.channel[tone]);
  edge.addColorStop(1, paint.underside[tone]);
  ctx.fillStyle = edge;
  ctx.fillRect(left, y, right - left, 10 + 10 * hill);
  if (weights.bombay > 0) {
    ctx.globalAlpha = alpha * weights.bombay;
    ctx.fillStyle = paint.wall[tone];
    ctx.fillRect(left, -50, right - left, 33);
    ctx.fillStyle = paint.cap[tone];
    ctx.fillRect(left, -50, right - left, 3);
    ctx.fillStyle = paint.stripe[tone];
    for (
      let x = Math.floor(left / 182) * 182 - (distance % 182);
      x < right;
      x += 182
    ) {
      ctx.fillRect(x, -34, 91, 14);
    }
  }
}

export function paintVerge(
  ctx: Context,
  weights: PlaceWeights,
  left: number,
  right: number,
  distance: number,
  night: number,
  wet: number,
) {
  ctx.save();
  const alpha = ctx.globalAlpha;
  const dusk = Math.max(0, Math.min(1, night));
  const tone = Math.round(dusk * 255);
  const travel = distance * 0.79;
  // Overlap the asphalt top edge even when the two verges are translucent.
  ctx.fillStyle = paint.underside[tone];
  ctx.fillRect(left, -23, right - left, 5);
  if (weights.jaisalmer > 0) {
    ctx.globalAlpha = alpha * weights.jaisalmer;
    ctx.fillStyle = paint.sand[tone];
    ctx.fillRect(left, -31, right - left, 12);
    for (
      let x = Math.floor(left / 470) * 470 - (travel % 470);
      x < right;
      x += 470
    ) {
      ctx.fillStyle = paint.stone[tone];
      ctx.fillRect(x, -88, 17, 63);
      ctx.fillStyle = "#222025";
      ctx.fillRect(x, -72, 17, 20);
      ctx.fillStyle = "#ed7d39";
      ctx.fillRect(x + 2, -84, 13, 7);
    }
  }
  let exposure = 0;
  if (weights.bombay > 0) {
    ctx.globalAlpha = alpha * weights.bombay;
    const intensity = dusk * dusk * (3 - 2 * dusk);
    const spacing = 2680;
    const nearest = spacing / 2 - ((travel + 280) % spacing);
    exposure = weights.bombay * intensity * Math.exp(-((nearest / 500) ** 2));
    const radius = 340;
    const start =
      nearest + Math.ceil((left - nearest - radius) / spacing) * spacing;
    for (let x = start; x < right + radius; x += spacing) {
      streetlight(ctx, x, tone, intensity, wet);
    }
  }
  if (weights.bombay + weights.munnar > 0) {
    ctx.globalAlpha = alpha;
    rail(ctx, left, right, travel, tone, weights);
  }
  ctx.restore();
  return exposure;
}
