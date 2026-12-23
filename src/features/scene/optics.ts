export type Context = CanvasRenderingContext2D;

// Prepare expensive lighting and texture passes once, outside the frame loop.
export function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

export function bloom(
  ctx: Context,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rgb: string,
  strength: number,
) {
  if (strength <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.globalAlpha *= Math.min(1, strength);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  glow.addColorStop(0, "rgb(" + rgb + ")");
  glow.addColorStop(0.24, "rgb(" + rgb + " / .54)");
  glow.addColorStop(0.53, "rgb(" + rgb + " / .16)");
  glow.addColorStop(1, "rgb(" + rgb + " / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export const amber = "255 167 70";
export const warm = "255 224 163";

export function lamp(
  ctx: Context,
  x: number,
  y: number,
  size: number,
  color: string,
  intensity: number,
) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha *= intensity;
  bloom(ctx, x, y, size * 6, size * 5, color, 0.34);
  bloom(ctx, x, y, size * 1.75, size * 1.75, color, 0.88);
  bloom(ctx, x, y, size * 4, size * 0.18, color, 0.6);
  ctx.fillStyle = "rgb(" + color + ")";
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.44, size * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
