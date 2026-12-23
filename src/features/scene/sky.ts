import { bloom, surface, type Context } from "./optics";
import { randomStream, sunlight, type Frame } from "./world";
import type { Exposure } from "./exposure";

function lunarDisc() {
  const ctx = surface(128, 128);
  const rng = randomStream(17);
  ctx.translate(64, 64);
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.clip();
  const rim = ctx.createRadialGradient(24, -21, 5, 23, -18, 83);
  rim.addColorStop(0, "#fffeee");
  rim.addColorStop(0.65, "#e9eff9");
  rim.addColorStop(1, "#5f799b");
  ctx.fillStyle = rim;
  ctx.fillRect(-64, -64, 128, 128);
  for (let i = 0; i < 96; i++) {
    const radius = rng() ** 4 * 17 + 1;
    ctx.fillStyle = i % 3 ? "#3d587016" : "#fffceb64";
    ctx.beginPath();
    ctx.arc(rng() * 128 - 64, rng() * 128 - 64, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  return ctx.canvas;
}

function starField() {
  const sky = surface(1440, 500);
  const rng = randomStream(54);
  for (let i = 0; i < 670; i++) {
    const x = rng() * sky.canvas.width,
      y = rng() * sky.canvas.height;
    const size = 0.4 + rng() ** 5 * 1.5;
    sky.fillStyle = i % 3 ? "#edf6ff" : "#ffd9b1";
    sky.globalAlpha = (1 - y / sky.canvas.height) * (0.25 + rng() * 0.74);
    sky.fillRect(x, y, size, size);
    if (size > 1.65) bloom(sky, x, y, 5, 5, "180 206 255", 0.4);
  }
  return sky.canvas;
}

function crepuscularRays() {
  const ctx = surface(600, 600);
  const rng = randomStream(1994);
  ctx.translate(300, 300);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 52; i++) {
    ctx.save();
    ctx.rotate(rng() * Math.PI);
    const spread = 1 + rng() ** 2 * 42;
    const length = 80 + 210 * rng();
    bloom(ctx, 0, 0, length, spread, "255 192 105", 0.02 + rng() * 0.07);
    ctx.restore();
  }
  return ctx.canvas;
}

export function makeSky() {
  const moon = lunarDisc();
  const stars = starField();
  const rays = crepuscularRays();

  return (ctx: Context, frame: Frame, time: number, mix: Exposure) => {
    const { night, storm, rain, mist } = mix;
    const { width: w, height: h } = frame;
    const light = sunlight(frame, time, night);
    const clear = Math.max(0, 1 - storm - rain * 0.94 - mist * 0.78);
    const day = Math.max(0, 1 - night * 1.67);
    const darkness = Math.max(0, (night - 0.48) / 0.52);
    const radius = Math.max(6, Math.min(h * 0.021, w * 0.026));
    const aboveHills = (y: number) =>
      Math.max(0, Math.min(1, (light.ridge - y - radius) / (h * 0.025)));
    ctx.save();
    if (light.twilight > 0) {
      const horizon = ctx.createLinearGradient(0, 0, 0, h);
      horizon.addColorStop(0, "#301b48");
      horizon.addColorStop(0.3, "#ab5966");
      horizon.addColorStop(0.56, "#ff9145");
      horizon.addColorStop(0.76, "#ffba601a");
      horizon.addColorStop(1, "transparent");
      ctx.globalAlpha = light.twilight * (0.25 + 0.35 * clear);
      ctx.fillStyle = horizon;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    if (clear * darkness > 0) {
      const { moonX: x, moonY: y } = light;
      ctx.globalAlpha = clear * darkness;
      ctx.globalCompositeOperation = "screen";
      const span = Math.max(w * 1.2, h * 1.65);
      ctx.drawImage(
        stars,
        -span * (0.095 + 0.093 * Math.sin(time / 300)),
        0,
        span,
        light.ridge,
      );
      const size = radius * 1.14;
      bloom(ctx, x, y, size * 16, size * 14, "130 170 241", 0.29);
      ctx.globalAlpha *= aboveHills(y);
      bloom(ctx, x, y, size * 3.3, size * 3.3, "190 217 255", 0.34);
      ctx.drawImage(moon, x - size, y - size, size * 2, size * 2);
    }
    if (clear * day > 0) {
      const { x, y } = light;
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = day * clear;
      bloom(ctx, x, y, h * 0.6, h * 0.48, "255 167 71", 0.46);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(time / 12) * 0.09);
      ctx.drawImage(rays, -h * 0.64, -h * 0.64, h * 1.28, h * 1.28);
      ctx.restore();
      ctx.globalAlpha *= aboveHills(y);
      bloom(ctx, x, y, radius * 8, radius * 7, "255 183 74", 0.91);
      bloom(ctx, x, y, radius * 2.35, radius * 2.35, "255 209 113", 0.98);
      const core = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.18);
      core.addColorStop(0.72, "#fffce7");
      core.addColorStop(0.93, "#ffefa2cb");
      core.addColorStop(1, "transparent");
      ctx.fillStyle = core;
      ctx.fillRect(x - 2 * radius, y - 2 * radius, 4 * radius, 4 * radius);
    }
    ctx.restore();
    return light;
  };
}
