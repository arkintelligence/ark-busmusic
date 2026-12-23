import type { Exposure } from "./exposure";
import { bloom, type Context } from "./optics";
import { projection, randomStream, wrap, type Frame } from "./world";

// Small kites above the hills. The leading edge rises before the wing tips
// on the recovery stroke, then the flock rides the same updraft.
function bird(
  ctx: Context,
  x: number,
  y: number,
  size: number,
  phase: number,
  lift: number,
  bank: number,
) {
  const elbow = Math.sin(phase) * lift * 0.32 - 0.19;
  const tip = Math.sin(phase - 0.65) * lift * 0.73 - 0.14;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate(bank);
  ctx.beginPath();
  for (const sign of [-1, 1]) {
    ctx.moveTo(0, 0.06);
    ctx.quadraticCurveTo(sign * 0.38, elbow - 0.16, sign * 0.57, elbow);
    ctx.lineTo(sign, tip);
    ctx.quadraticCurveTo(sign * 0.76, tip + 0.1, sign * 0.58, elbow + 0.13);
    ctx.quadraticCurveTo(sign * 0.34, elbow, sign * 0.04, 0.16);
    ctx.lineTo(0, 0.23);
  }
  ctx.fill();
  ctx.restore();
}

export function makeWildlife() {
  const rand = randomStream(78);
  const flock = Array.from({ length: 7 }, () => ({
    x: rand() * 105,
    z: 148 + rand() * 100,
    height: 18 + rand() * 10,
    phase: rand() * 6.28,
  }));
  const fireflies = Array.from({ length: 57 }, () => ({
    u: rand(),
    v: rand(),
    phase: rand() * 6.28,
    rate: 1.5 + rand(),
  }));

  return (ctx: Context, frame: Frame, time: number, mix: Exposure) => {
    const { width: w, height: h } = frame;
    const { night, rain, storm, mist, places } = mix;
    const clear = Math.max(0, 1 - rain * 0.88 - storm - mist * 0.52);
    if (clear <= 0.01) return;
    ctx.save();
    const project = projection(frame);
    const visible = Math.max(0, 1 - night * 1.46) * clear;
    if (visible > 0) {
      ctx.fillStyle = "#191b21";
      const span = w + project(150, 148);
      const motion =
        wrap(0.84 * w - project(time * 13, 190) + span * 0.25, span) -
        span * 0.25;
      for (const p of flock) {
        const drift = 3 * Math.sin(time * 0.4 + p.phase);
        const x = motion + project(p.x - 52 + drift, p.z);
        if (x < -20 || x > w + 20) continue;
        const y = h * 0.335 + project(p.height - 22 + drift * 0.56, p.z);
        const bank = 0.22 * Math.cos(p.phase + time * 0.8);
        const flap = Math.max(0, Math.sin(p.phase + time * 1.32));
        ctx.globalAlpha = visible * (0.42 + 45 / p.z);
        bird(ctx, x, y, project(1.09, p.z), time * 13 + p.phase, flap, bank);
      }
    }
    // Warm pinpoints in the low, sheltered vegetation on the tea estates.
    if (night * places.munnar > 0) {
      ctx.globalCompositeOperation = "lighter";
      for (const fly of fireflies) {
        const flash = Math.sin(fly.phase + time * fly.rate);
        if (flash < 0.25) continue;
        const x =
          wrap(
            w * fly.u -
              project(time * 10, 44 + fly.v * 49) +
              7 * Math.cos(fly.phase + time),
            w + 14,
          ) - 7;
        const y =
          h * (0.77 + fly.v * 0.21) + 9 * Math.sin(fly.phase + time * 0.8);
        ctx.globalAlpha = clear * places.munnar * night * flash ** 4;
        bloom(ctx, x, y, 5, 5, "224 247 99", 0.26);
        ctx.fillStyle = "#fff7a3";
        ctx.fillRect(x, y, 1.4, 1.4);
      }
    }
    ctx.restore();
  };
}
