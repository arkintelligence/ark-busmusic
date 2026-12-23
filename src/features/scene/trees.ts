import { places } from "../journey/journey";
import { surface, type Context } from "./optics";
import type { Exposure } from "./exposure";
import { daylightAlpha, moonlit, vergeStrip } from "./vergeTexture";
import { randomStream, type Place } from "./world";

export const trees = {
  bombay: "palm",
  munnar: "silveroak",
  jaisalmer: "khejri",
};

// The root is measured within each cutout. Pin it to the ground even when
// a gust rocks the crown or when a tree faces the opposite side of the road.
const species = {
  bombay: { height: 560, interval: 3120, speed: 0.39, start: 1090, root: 0.5 },
  munnar: { height: 455, interval: 2450, speed: 0.28, start: -875, root: 0.41 },
  jaisalmer: {
    height: 290,
    interval: 3940,
    speed: 0.33,
    start: 1690,
    root: 0.32,
  },
};

function foliage(day: HTMLImageElement) {
  return {
    day,
    night: moonlit(day),
    aspect: day.naturalWidth / day.naturalHeight,
  };
}
type Tree = ReturnType<typeof foliage>;

function drawTree(
  ctx: Context,
  tree: Tree,
  x: number,
  height: number,
  root: number,
  phase: number,
  wind: number,
  amount: number,
  shade: number,
) {
  const width = height * tree.aspect;
  const stretch = (phase % 2 ? -1 : 1) * (1 + 0.11 * Math.cos(phase * 5.73));
  const lean = Math.sin(phase * 1.41) * 0.064 + wind;
  ctx.save();
  ctx.transform(stretch, 0, lean, 1, x, -17);
  if (shade < 1) {
    ctx.globalAlpha = daylightAlpha(amount, shade);
    ctx.drawImage(tree.day, -width * root, -height, width, height);
  }
  if (shade > 0) {
    ctx.globalAlpha = amount * shade;
    ctx.drawImage(tree.night, -width * root, -height, width, height);
  }
  ctx.restore();
}

// A lower, faster plane gives the shoulder depth beneath the taller trees.
// Reuse the photographed crown detail for clipped tea hedges and desert scrub.
function makeBank(tree: Tree, dry: boolean) {
  const width = 2280;
  const ctx = surface(width, 166);
  const random = randomStream(dry ? 1977 : 1994);
  ctx.translate(0, ctx.canvas.height);
  const leaves = tree.day;
  const crop = leaves.naturalHeight * (dry ? 0.61 : 0.57);
  const count = dry ? 9 : 33;
  for (let i = 0; i < count; i++) {
    const x = ((i + random()) * width) / count;
    const h = dry
      ? 28 + random() * 58
      : 77 + 29 * Math.cos((x * Math.PI * 6) / width) + random() * 26;
    const w = h * (1.24 + random() * 0.8);
    const flip = random() > 0.5 ? -1 : 1;
    for (const offset of [-width, 0, width]) {
      const pos = x + offset;
      if (pos < -w / 2 || pos > width + w / 2) continue;
      ctx.save();
      ctx.translate(pos, 0);
      ctx.scale(flip, 1);
      ctx.drawImage(leaves, 0, 0, leaves.naturalWidth, crop, -w / 2, -h, w, h);
      ctx.restore();
    }
  }
  // Darken the roots where the canopies overlap.
  const roots = ctx.createLinearGradient(0, -135, 0, -8);
  roots.addColorStop(0, dry ? "#c995450d" : "#75891820");
  roots.addColorStop(1, dry ? "#58370d94" : "#07190ce6");
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = roots;
  ctx.fillRect(0, -140, width, 140);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = dry ? "#b2824b" : "#3e3723";
  ctx.fillRect(0, -15, width, 15);
  const grass = dry
    ? ["#513417", "#c39249", "#f2ce7b", "#825422"]
    : ["#152208", "#687321", "#c2bd4b", "#3c5017"];
  for (let i = 0; i < (dry ? 58 : 195); i++) {
    const x = random() * width;
    const height = 11 + random() * (dry ? 28 : 44);
    for (let blade = 0; blade < 17; blade++) {
      const base = x + 18 * (random() - 0.5);
      const lean = (random() - 0.42) * height;
      ctx.fillStyle = grass[blade % grass.length];
      ctx.beginPath();
      ctx.moveTo(base - 1.4, -6);
      ctx.lineTo(base + lean, -11 - height * random());
      ctx.lineTo(base + 1.4, -6);
      ctx.fill();
    }
  }
  // Loose gravel catches the same low side light as the cutouts.
  for (let i = 0; i < 2200; i++) {
    const x = random() * width;
    const y = -3 - 12 * random();
    const size = 1 + random() ** 4 * 11;
    ctx.fillStyle = dry ? "#4626036b" : "#160d086b";
    ctx.fillRect(x, y, size, size * 0.45);
    ctx.fillStyle = dry ? "#f5d59b8a" : "#d2bc7a59";
    ctx.fillRect(x, y - 1, size * 0.7, size * 0.18);
  }
  return vergeStrip(ctx);
}

export function createTrees(container: HTMLElement) {
  const sprites: Partial<Record<Place, Tree>> = {};
  const images = container.querySelectorAll<HTMLImageElement>(".tree-source");
  for (const [i, place] of places.entries()) {
    const source = images[i];
    if (source.complete && source.naturalWidth)
      sprites[place] = foliage(source);
  }
  const tea = sprites.munnar && makeBank(sprites.munnar, false);
  const scrub = sprites.jaisalmer && makeBank(sprites.jaisalmer, true);
  return (
    ctx: Context,
    view: Exposure,
    distance: number,
    left: number,
    right: number,
  ) => {
    const shade =
      view.night + (1 - view.night) * (0.37 * view.storm + 0.2 * view.rain);
    const gust = 0.008 + 0.016 * view.rain + 0.042 * view.storm;
    const time = distance / 1000;
    for (const place of places) {
      const amount = view.places[place];
      const tree = sprites[place];
      if (!amount || !tree) continue;
      const { height, interval, speed, start, root } = species[place];
      const row = (scale: number, offset: number, visibility: number) => {
        const travel = distance * speed * scale - start - offset;
        // Include the widest off-centre canopy, its lean and a neighbouring sapling.
        const margin = 420 + height * tree.aspect;
        const first = Math.ceil((left + travel - margin) / interval);
        for (let i = first; i * interval - travel < right + margin; i++) {
          const phase = i + (scale < 1 ? 17 : 0);
          const x = i * interval - travel + Math.sin(phase * 73) * 248;
          const h = height * scale * (0.93 + 0.16 * Math.sin(phase * 4.71));
          const opacity =
            amount * visibility * (1 - view.mist * (1 - scale * 0.68));
          const wind =
            gust *
            (0.56 +
              0.51 * Math.sin(time * 1.33 + phase) +
              0.16 * Math.cos(time * 3.61 + x / 580));
          drawTree(ctx, tree, x, h, root, phase, wind, opacity, shade);
          if (phase % 3 === 1 && place !== "jaisalmer")
            drawTree(
              ctx,
              tree,
              x + 187 * scale,
              h * 0.7,
              root,
              phase + 1,
              wind * 0.8,
              opacity * 0.95,
              shade,
            );
        }
      };
      if (place === "munnar") row(0.52, 1280, 0.74);
      row(1, 0, 0.98);
    }
    tea?.(ctx, left, right, distance * 0.56, view.places.munnar, shade);
    scrub?.(ctx, left, right, distance * 0.62, view.places.jaisalmer, shade);
  };
}
