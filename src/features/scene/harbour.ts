import { bloom, lamp, warm, type Context } from "./optics";
import type { Exposure } from "./exposure";
import {
  projection,
  landscapeFrame,
  randomStream,
  wrap,
  type Frame,
  type sunlight,
} from "./world";

// A small launch crossing the bay. The hull heaves and pitches about its
// waterline, leaving an expanding wake behind the stern.
function launch(
  ctx: Context,
  x: number,
  y: number,
  time: number,
  size: number,
  night: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.lineWidth = 0.9;
  for (let row = 0; row < 8; row++) {
    const length = (time * 2 + row / 8) % 1;
    ctx.strokeStyle = `rgb(216 229 230 / ${0.57 * (1 - length) * (1 - 0.55 * night)})`;
    ctx.beginPath();
    ctx.moveTo(18 + 99 * length, length * 3);
    ctx.lineTo(
      37 + 139 * length,
      0.2 + 6 * length + Math.sin(time * 4 + length * 24),
    );
    ctx.stroke();
  }
  ctx.translate(0, Math.sin(time * 2.1) * 0.52);
  ctx.rotate(0.019 * Math.sin(time * 1.85));
  ctx.fillStyle = "#172633";
  ctx.beginPath();
  ctx.moveTo(-37, -8);
  ctx.lineTo(33, -6);
  ctx.lineTo(29, 0);
  ctx.lineTo(-29, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgb(${252 - 167 * night} ${223 - 134 * night} ${173 - 75 * night})`;
  ctx.fillRect(-20, -15, 44, 8);
  ctx.fillRect(-14, -20, 13, 5);
  ctx.fillStyle = "#253036";
  ctx.fillRect(-11, -25, 1, 5);
  ctx.fillRect(-15, -21, 15, 1.5);
  ctx.fillRect(-23, -16, 49, 1.5);
  ctx.fillRect(-13, -19, 9, 3);
  for (let i = 0; i < 8; i++) ctx.fillRect(-18 + 5 * i, -13, 4, 4);
  if (night > 0) {
    for (let i = 1; i < 8; i += 2)
      lamp(ctx, -16 + i * 5, -11, 2.2, warm, night);
    lamp(ctx, -10, -25, 1.8, "255 76 38", night);
    bloom(ctx, 0, 8, 32, 15, "255 156 50", night * 0.18);
  }
  ctx.restore();
}

export function makeHarbour() {
  const random = randomStream(1934);
  // At grazing angles distant ripples occupy less than one pixel. Group
  // the near crests into several depth bands, each with its own apparent speed.
  const crests = Array.from({ length: 520 }, () => ({
    u: random(),
    v: random(),
    size: 0.12 + random() * 0.88,
    phase: random() * Math.PI * 2,
    frequency: 1.3 + random() * 2.6,
  }));
  return (
    ctx: Context,
    frame: Frame,
    time: number,
    mix: Exposure,
    light: ReturnType<typeof sunlight>,
  ) => {
    const { width: w, height: h } = frame;
    const { night, storm, mist, rain } = mix;
    const coast = mix.places.bombay + mix.places.goa;
    const visibility = coast * (1 - mist * 0.52 - storm * 0.48 - rain * 0.3);
    if (visibility < 0.001) return;
    const project = projection(frame);
    const river = h - landscapeFrame(frame, "goa", false, 0).height * 0.185;
    const waterline =
      (mix.places.goa * river + mix.places.bombay * h * 0.702) / coast;
    // Each reflection stays below its own light as day fades into night.
    const clear = Math.max(0, 1 - storm - rain - 0.7 * mist);
    ctx.save();
    ctx.globalAlpha = visibility;
    ctx.globalCompositeOperation = "screen";
    bloom(
      ctx,
      light.x,
      h * 0.88,
      h * 0.16,
      h * 0.21,
      "255 172 83",
      clear * 0.22 * (1 - night),
    );
    bloom(
      ctx,
      light.moonX,
      h * 0.88,
      h * 0.16,
      h * 0.21,
      "109 173 255",
      clear * 0.22 * night,
    );
    const swell = 1 + 0.4 * rain + storm * 1.1;
    const colors = ["#e5efff", "#ffcd82", "#ffedb4"];
    for (let i = 0; i < crests.length; i++) {
      const { u, v, phase, size, frequency } = crests[i];
      const depth = 1 + v * 4;
      const f = phase + frequency * time;
      const x =
        wrap(
          u * (w + 54) - project(time * 10, 1350 / depth) + Math.sin(f) * depth,
          w + 54,
        ) - 27;
      const y =
        waterline +
        v * (h - waterline) +
        Math.cos(f * 0.36) * depth * 0.22 * swell;
      const strength = Math.max(0, Math.sin(f + Math.sin(f * 0.33)));
      if (strength < 0.1) continue;
      const spread = h * 0.027 * depth;
      const gold = (clear * (1 - night)) / (1 + ((x - light.x) / spread) ** 2);
      const silver = (clear * night) / (1 + ((x - light.moonX) / spread) ** 2);
      ctx.fillStyle = colors[gold > 0.23 ? 2 : i % 4 === 0 ? 1 : 0];
      ctx.globalAlpha =
        visibility * strength * strength * (0.25 + (gold + silver) * 0.63);
      ctx.fillRect(
        x,
        y,
        depth * size * (1.7 + 2.8 * strength),
        0.3 + depth * 0.16 * swell,
      );
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = visibility * 0.94;
    const size = Math.min(1.15, Math.max(0.45, project(15, 270) / 65));
    const x = wrap(w * 0.88 + 100 - project(13 * time, 525), w + 220) - 100;
    launch(ctx, x, waterline + h * 0.065, time, size, night);
    ctx.restore();
  };
}
