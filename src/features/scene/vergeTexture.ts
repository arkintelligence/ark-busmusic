import { surface, type Context } from "./optics";

export function moonlit(image: HTMLCanvasElement | HTMLImageElement) {
  const width =
    image instanceof HTMLImageElement ? image.naturalWidth : image.width;
  const height =
    image instanceof HTMLImageElement ? image.naturalHeight : image.height;
  const dark = surface(width, height);
  dark.drawImage(image, 0, 0);
  dark.globalCompositeOperation = "source-atop";
  const tint = dark.createLinearGradient(0, 0, 0, height);
  tint.addColorStop(0, "#101d35b8");
  tint.addColorStop(1, "#050a17da");
  dark.fillStyle = tint;
  dark.fillRect(0, 0, width, height);
  return dark.canvas;
}

// Composite the two exposures without brightening a fading silhouette.
export function daylightAlpha(amount: number, shade: number) {
  return shade < 1 ? (amount * (1 - shade)) / (1 - amount * shade) : 0;
}

// A repeat pattern interpolates across tile edges as they move past at
// fractional pixel positions. Individual drawImage calls can leave seams.
export function vergeStrip(day: Context) {
  const { width, height } = day.canvas;
  const sun = day.createPattern(day.canvas, "repeat-x")!;
  const moon = day.createPattern(moonlit(day.canvas), "repeat-x")!;
  return (
    ctx: Context,
    left: number,
    right: number,
    distance: number,
    amount: number,
    shade: number,
  ) => {
    if (amount <= 0) return;
    const offset = distance % width;
    ctx.save();
    ctx.translate(-offset, -height - 16);
    if (shade < 1) {
      ctx.globalAlpha = daylightAlpha(amount, shade);
      ctx.fillStyle = sun;
      ctx.fillRect(left + offset, 0, right - left, height);
    }
    if (shade > 0) {
      ctx.globalAlpha = amount * shade;
      ctx.fillStyle = moon;
      ctx.fillRect(left + offset, 0, right - left, height);
    }
    ctx.restore();
  };
}
