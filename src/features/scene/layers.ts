import { surface, type Context } from "./optics";
import type { Frame, Rectangle, Place } from "./world";
import { projection, wrap } from "./world";

// A feathered overlap at the join lets the tracking camera travel in one
// direction forever. Only build the strip when a given location is first seen.
function strip(source: HTMLImageElement, top: number, bottom: number) {
  const height = Math.round((bottom - top) * source.naturalHeight);
  const blend = Math.round(source.naturalWidth * 0.08);
  const width = source.naturalWidth - blend;
  const tile = surface(width, height);
  const start = Math.round(source.naturalHeight * top);
  tile.drawImage(source, 0, -start);
  const edge = surface(blend, height);
  edge.drawImage(source, -width, -start);
  const fade = edge.createLinearGradient(0, 0, blend, 0);
  fade.addColorStop(0, "black");
  fade.addColorStop(1, "transparent");
  edge.globalCompositeOperation = "destination-in";
  edge.fillStyle = fade;
  edge.fillRect(0, 0, blend, height);
  tile.drawImage(edge.canvas, 0, 0);
  return tile;
}

function soften(layer: Context, a: number, b: number) {
  const { width, height } = layer.canvas;
  const alpha = layer.createLinearGradient(0, a * height, 0, b * height);
  alpha.addColorStop(0, "black");
  alpha.addColorStop(1, "transparent");
  layer.globalCompositeOperation = "destination-in";
  layer.fillStyle = alpha;
  layer.fillRect(0, 0, width, height);
  return layer;
}

// Sample both sides of the join in a single pass. Overlapping translucent
// tiles would draw the same cloud twice along their shared vertical edge.
function panoramaStrip(layer: Context) {
  const pattern = layer.createPattern(layer.canvas, "repeat-x")!;
  const { width, height } = layer.canvas;
  return (ctx: Context, screenWidth: number, rect: Rectangle) => {
    const offset = wrap(-rect.x, rect.width);
    const scale = rect.width / width;
    ctx.save();
    ctx.translate(-offset, rect.y);
    ctx.scale(scale, (rect.height + 0.5) / height);
    ctx.fillStyle = pattern;
    ctx.fillRect(offset / scale, 0, screenWidth / scale, height);
    ctx.restore();
  };
}

export function cloudBank(image: HTMLImageElement) {
  const clouds = panoramaStrip(soften(strip(image, 0, 1), 0.38, 1));
  return (ctx: Context, frame: Frame, time: number) => {
    const { width, height } = frame;
    const span = Math.max(width * 1.14, height * 1.55);
    clouds(ctx, width, {
      x: -time * span * 0.018,
      y: -height * 0.06,
      width: span,
      height: height * 0.72,
    });
  };
}

// The horizon, upper cloud deck and near slopes are rigid layers at
// different distances. The foreground's soft edge follows the terrain.
export function surroundings(source: HTMLImageElement, place: Place) {
  const terrain = panoramaStrip(strip(source, 0, 1));
  const skyLimit = place === "ladakh" ? 0.305 : place === "goa" ? 0.405 : 0.47;
  const sky = panoramaStrip(soften(strip(source, 0, skyLimit), 0.74, 1));
  const shore = place === "bombay" || place === "goa";
  const near = shore
    ? null
    : panoramaStrip(soften(strip(source, 0.82, 1), 0.8, 0.03));
  return (
    ctx: Context,
    frame: Frame,
    rect: Rectangle,
    time: number,
    travelled: number,
  ) => {
    const { width, height } = frame;
    terrain(ctx, width, rect);
    const skyHeight = rect.height * skyLimit;
    const skyWidth = rect.width * 1.05;
    sky(ctx, width, {
      x: -time * skyWidth * 0.008,
      y: rect.y,
      width: skyWidth,
      height: skyHeight,
    });
    if (!near) return;
    const speed = projection(frame)(travelled, place === "munnar" ? 260 : 360);
    const size = Math.max(height * 0.18, rect.height * 0.155);
    near(ctx, width, {
      x: rect.x - speed,
      y: height - size,
      width: rect.width * 0.98,
      height: size,
    });
  };
}
