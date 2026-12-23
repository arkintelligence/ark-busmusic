import { places, type Journey } from "../journey/journey";
import { surface, type Context } from "./optics";
import type { Exposure } from "./exposure";

type Place = Journey["place"];
export const trees = {
  bombay: "palm",
  munnar: "silveroak",
  jaisalmer: "khejri",
};

// Backlit bark and the cool moonlight side use exactly the same alpha matte.
// Cache the dark pass, so no filters are needed on the moving canvas.
function foliage(image: HTMLImageElement) {
  const layer = surface(image.naturalWidth, image.naturalHeight);
  layer.drawImage(image, 0, 0);
  layer.globalCompositeOperation = "source-atop";
  layer.fillStyle = "#091022cf";
  layer.fillRect(0, 0, layer.canvas.width, layer.canvas.height);
  return {
    day: image,
    night: layer.canvas,
    aspect: image.naturalWidth / image.naturalHeight,
  };
}

function drawTree(
  ctx: Context,
  tree: ReturnType<typeof foliage>,
  x: number,
  height: number,
  mirrored: boolean,
  opacity: number,
  shade: number,
) {
  ctx.save();
  ctx.translate(x, -17);
  if (mirrored) ctx.scale(-1, 1);
  const width = height * tree.aspect;
  ctx.globalAlpha = opacity;
  if (shade < 1) ctx.drawImage(tree.day, -width / 2, -height, width, height);
  if (shade > 0) {
    ctx.globalAlpha = opacity * shade;
    ctx.drawImage(tree.night, -width / 2, -height, width, height);
  }
  ctx.restore();
}

const species = {
  bombay: { height: 575, interval: 3220, speed: 0.39, start: 1090 },
  munnar: { height: 465, interval: 2470, speed: 0.28, start: -875 },
  jaisalmer: { height: 292, interval: 3980, speed: 0.33, start: 1690 },
};

// Fixed world positions prevent a tree from popping into the frame on resize.
// A second, slower row is visible only where the hill slopes away in Munnar.
export function createTrees(container: HTMLElement) {
  const sprites: Partial<Record<Place, ReturnType<typeof foliage>>> = {};
  const images = container.querySelectorAll<HTMLImageElement>(".tree-source");
  for (const [i, place] of places.entries()) {
    const source = images[i];
    if (source.complete && source.naturalWidth)
      sprites[place] = foliage(source);
  }

  return (
    ctx: Context,
    view: Exposure,
    distance: number,
    left: number,
    right: number,
  ) => {
    const shade =
      view.night + (1 - view.night) * (0.34 * view.storm + 0.19 * view.rain);
    for (const place of places) {
      const amount = view.places[place];
      if (amount === 0) continue;
      const tree = sprites[place];
      if (!tree) continue;
      const { height, interval, speed, start } = species[place];
      const row = (scale: number, offset: number, visibility: number) => {
        const travel = distance * speed * scale - start - offset;
        const first = Math.floor((left + travel - height) / interval);
        for (let i = first; i * interval - travel < right + height; i++) {
          const x = i * interval - travel + Math.sin(i * 73) * 220;
          if (x < left - height || x > right + height) continue;
          const h = height * scale * (0.93 + 0.11 * Math.sin(i * 4.71));
          const opacity = amount * visibility * (1 - view.mist * 0.21);
          drawTree(ctx, tree, x, h, i % 2 === 0, opacity, shade);
          if (i % 3 === 1 && place !== "jaisalmer")
            drawTree(
              ctx,
              tree,
              x + 187 * scale,
              h * 0.7,
              false,
              opacity * 0.95,
              shade,
            );
        }
      };
      if (place === "munnar") row(0.56, 1280, 0.8);
      row(1, 0, 0.98);
    }
  };
}
