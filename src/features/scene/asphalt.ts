import { amber, bloom, surface, warm, type Context } from "./optics";

export function makeAsphalt() {
  const ctx = surface(1024, 320);
  // Aggregate, small cracks and lengthwise streaks, softened by the shutter.
  for (let i = 0; i < 17500; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 320;
    const length = (1 + y * 0.01) * (2 + Math.random() * 10);
    ctx.fillStyle = i % 2 ? "#d7deea" : "#00000c";
    ctx.globalAlpha = Math.random() * 0.31;
    ctx.fillRect(x, y, length, Math.random() * 2.6);
    if (x + length > 1024) ctx.fillRect(x - 1024, y, length, 2);
  }
  return ctx.canvas;
}

export function makeReflection(coach: HTMLCanvasElement) {
  const ctx = surface(800, 176);
  const step = coach.height / 198;
  // Break the vertical reflection into water ripples. Keep the contacts crisp.
  for (let row = 0; row < 176; row++) {
    const spread = row / 176;
    const shift = Math.sin(row * 2.4) * spread * 19 + 3 * Math.sin(row * 0.4);
    ctx.globalAlpha = (0.44 + Math.random() * 0.45) * (1 - spread) ** 1.35;
    const y = coach.height - (row + 1) * step;
    ctx.drawImage(coach, 0, y, coach.width, step * 1.75, shift, row, 800, 1);
  }
  const soft = surface(800, 176);
  soft.filter = "blur(1.6px)";
  soft.drawImage(ctx.canvas, 0, 0);
  return soft.canvas;
}

export function paintRoad(
  ctx: Context,
  left: number,
  right: number,
  distance: number,
  night: number,
  wet: number,
  grain: HTMLCanvasElement,
) {
  const gradient = ctx.createLinearGradient(0, -20, 0, 450);
  const value = (lo: number, hi: number) => Math.round(lo + (hi - lo) * night);
  gradient.addColorStop(
    0,
    `rgb(${value(101, 23)} ${value(98, 27)} ${value(96, 38)})`,
  );
  gradient.addColorStop(
    0.16,
    `rgb(${value(68, 18)} ${value(68, 20)} ${value(73, 32)})`,
  );
  gradient.addColorStop(1, "#0a0a11");
  ctx.fillStyle = gradient;
  ctx.fillRect(left, -20, right - left, 500);
  if (wet > 0) {
    ctx.globalAlpha = wet * (0.25 + night * 0.15);
    const sheen = ctx.createLinearGradient(0, -20, 0, 185);
    sheen.addColorStop(0, "#d3cac0");
    sheen.addColorStop(0.17, "#818ca0");
    sheen.addColorStop(0.53, "#3e526b");
    sheen.addColorStop(1, "transparent");
    ctx.fillStyle = sheen;
    ctx.fillRect(left, -20, right - left, 205);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = "rgba(242,222,177,.55)";
  ctx.fillRect(left, -16, right - left, 3);
  // Project successive depth bands. The near lane moves faster than the verge.
  const advance = distance * 1.14;
  ctx.fillStyle = "rgba(248,233,204,.53)";
  for (
    let x = -(advance % 500) + Math.floor(left / 500) * 500;
    x < right;
    x += 500
  )
    ctx.fillRect(x, 82, 242, 6);
  for (let i = 0; i < 6; i++) {
    const y = i * 57;
    const offset = distance * (0.96 + i * 0.09);
    ctx.globalAlpha = (0.22 + wet * 0.26) * (1 - 0.13 * i);
    for (
      let x = Math.floor(left / 1024) * 1024 - (offset % 1024);
      x < right;
      x += 1024
    )
      ctx.drawImage(grain, 0, i * 52, 1024, 52, x, y - 20, 1024, 57);
  }
  ctx.globalAlpha = 1;
}

export function paintContact(
  ctx: Context,
  reflection: HTMLCanvasElement,
  wet: number,
  night: number,
) {
  if (wet > 0) {
    ctx.globalAlpha = 0.62 * wet;
    ctx.drawImage(reflection, -500, 1, 1000, 199);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    bloom(ctx, -492, 46, 48, 96, "255 48 15", 0.36 * wet * night);
    bloom(ctx, 490, 44, 62, 99, warm, 0.31 * wet * night);
    bloom(ctx, 541, 15, 122, 43, amber, 0.35 * wet * night);
    ctx.restore();
  }
  bloom(ctx, -26, 1, 740, 38, "1 2 9", 0.94);
  bloom(ctx, -130, -8, 668, 46, "0 0 5", 0.98);
  bloom(ctx, 138, -11, 537, 48, "0 0 4", 0.95);
}
