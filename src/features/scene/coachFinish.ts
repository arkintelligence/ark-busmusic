import { brand } from "../../shared/brand";
import { places } from "../journey/journey";
import { plates, type Exposure } from "./exposure";
import { nearestLamp } from "./roadside";
import { amber, bloom, surface, warm, type Context } from "./optics";
import { randomStream } from "./world";

// Body-local centimetres. The horizontal dividers and vertical sliding sash
// stay outside the reflection mask, so the brass and rubber never move.
const saloon = [
  [33, 72, 116],
  [132, 204, 278],
  [294, 361, 426],
  [441, 510, 580],
  [596, 664, 733],
  [748, 789, 831],
];

function panes() {
  const glass = new Path2D();
  for (const [left, divider, right] of saloon) {
    glass.roundRect(left, 106, right - left, 39, [5, 5, 1, 1]);
    glass.roundRect(left, 150, divider - left - 2, 40, [1, 1, 1, 5]);
    glass.roundRect(divider + 2, 150, right - divider - 2, 40, [1, 1, 5, 1]);
  }
  glass.roundRect(851, 113, 62, 77, 5);
  glass.moveTo(932, 113);
  glass.lineTo(942, 113);
  glass.lineTo(962, 185);
  glass.lineTo(934, 185);
  glass.closePath();
  return glass;
}

export function nameplate(ctx: Context) {
  ctx.save();
  const enamel = ctx.createLinearGradient(0, 227, 0, 270);
  enamel.addColorStop(0, "#146562");
  enamel.addColorStop(0.42, "#034744");
  enamel.addColorStop(1, "#063132");
  ctx.beginPath();
  ctx.roundRect(401, 227, 201, 44, 7);
  ctx.fillStyle = enamel;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#e7b572";
  ctx.stroke();
  ctx.font = "italic bold 26px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe2aa";
  ctx.shadowColor = "#270e06";
  ctx.shadowOffsetY = 2;
  ctx.fillText(brand.name, 501.5, 257, 182);
  ctx.restore();
}

// Cabin light stays attached to the sprung coach. Preserve the contrasting
// faces and curtains by restoring the saloon beneath the tinted glass.
function cabin(ctx: Context, glass: Path2D, day: HTMLCanvasElement) {
  ctx.save();
  ctx.clip(glass);
  ctx.drawImage(day, 0, 0, 1000, 400);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "#ffbe83";
  ctx.fillRect(26, 105, 815, 85);
  ctx.fillStyle = "#b4bdcb";
  ctx.fillRect(841, 105, 132, 85);
  ctx.globalCompositeOperation = "lighter";
  for (const [i, [left, , right]] of saloon.entries()) {
    const mid = (left + right) / 2;
    const width = right - left;
    ctx.globalAlpha = [0.65, 0.95, 0.74, 0.84, 1, 0.6][i];
    bloom(ctx, mid, 112, width, 90, amber, 0.52);
    bloom(ctx, mid, 111, width * 0.6, 16, warm, 0.93);
    ctx.fillStyle = "#ffedc2";
    ctx.fillRect(mid - width * 0.23, 110, width * 0.46, 2);
  }
  bloom(ctx, 886, 183, 60, 60, amber, 0.52);
  ctx.restore();
}

function makeMetal() {
  const metal = new Path2D();
  metal.rect(76, 55, 697, 8);
  metal.rect(19, 86, 905, 6);
  metal.rect(12, 201, 960, 7);
  metal.rect(290, 273, 435, 7);
  metal.rect(318, 339, 405, 4);
  for (const x of [27, 122, 286, 433, 588, 740, 840, 920])
    metal.rect(x, 104, 4, 88);
  return metal;
}

// Mirror the neighbouring plate at the wrap point. The reflected horizon
// travels independently of both the camera and objects near the glass.
function reflectionStrip(photo: HTMLImageElement, tree?: HTMLImageElement) {
  if (!photo.naturalWidth) return;
  const ctx = surface(1024, 96);
  const h = photo.naturalHeight;
  ctx.drawImage(
    photo,
    0,
    h * 0.36,
    photo.naturalWidth,
    h * 0.61,
    0,
    0,
    1024,
    96,
  );
  if (tree?.naturalWidth) {
    const width = (172 * tree.naturalWidth) / tree.naturalHeight;
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(tree, 174, -33, width, 172);
    ctx.drawImage(tree, 660, -5, width * 0.84, 145);
  }
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createLinearGradient(0, 0, 0, 96);
  fade.addColorStop(0, "#fff");
  fade.addColorStop(0.48, "#ffffffcd");
  fade.addColorStop(1, "#ffffff51");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 1024, 96);
  return ctx.canvas;
}

function rainOnGlass() {
  const ctx = surface(1024, 128);
  const random = randomStream(1976);
  for (let i = 0; i < 410; i++) {
    const x = random() * 1024;
    const y = random() * 128;
    ctx.fillStyle = "#101b28ac";
    ctx.fillRect(x, y, 1.8, 2.4);
    ctx.fillStyle = "#e4f4ffc9";
    ctx.fillRect(x, y + 1, 1.3, 1.1);
    if (i % 8 === 0) {
      ctx.strokeStyle = "#d4eeff5a";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y - 7 - (i % 17));
      ctx.stroke();
    }
  }
  return ctx.canvas;
}

// Soft leaf shadows pass over the enamel as the coach goes under a tree.
// The canopy and its soft edges are cached during scene setup.
function projection(tree: HTMLImageElement) {
  if (!tree.naturalWidth) return;
  const ctx = surface(256, 160);
  ctx.save();
  ctx.filter = "blur(2px)";
  ctx.transform(1, 0, -0.24, 1, 44, 0);
  ctx.drawImage(tree, 0, -30, 204, 280);
  ctx.restore();
  ctx.globalCompositeOperation = "source-in";
  const shade = ctx.createLinearGradient(0, 0, 0, 160);
  shade.addColorStop(0, "#07173300");
  shade.addColorStop(0.23, "#07173375");
  shade.addColorStop(0.74, "#07173369");
  shade.addColorStop(1, "#07173300");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 160);
  return ctx.canvas;
}

export function coachFinish(day: HTMLCanvasElement, root?: HTMLElement) {
  const glass = panes();
  const metal = makeMetal();
  const night = surface(day.width, day.height);
  night.drawImage(day, 0, 0);
  night.scale(day.width / 1000, day.height / 400);
  night.globalCompositeOperation = "source-atop";
  const shade = night.createLinearGradient(0, 0, 0, 400);
  shade.addColorStop(0, "#0c1c399c");
  shade.addColorStop(0.25, "#0e152f80");
  shade.addColorStop(0.57, "#35191351");
  shade.addColorStop(0.86, "#040d239c");
  shade.addColorStop(1, "#020713b5");
  night.fillStyle = shade;
  night.fillRect(0, 0, 1000, 400);
  cabin(night, glass, day);
  const trees = root?.querySelectorAll<HTMLImageElement>(".tree-source");
  const photos = root?.querySelectorAll<HTMLImageElement>(
    ".scenery-plates img",
  );
  const reflections = Array.from(photos ?? [], (photo, i) =>
    reflectionStrip(photo, trees?.[places.indexOf(plates[i].place)]),
  );
  return {
    night: night.canvas,
    glass,
    metal,
    reflections,
    shade: Array.from(trees ?? [], projection),
    beads: rainOnGlass(),
  };
}

type Finish = ReturnType<typeof coachFinish>;

export function paintFinish(
  ctx: Context,
  finish: Finish,
  distance: number,
  darkness: number,
  wet: number,
  passingLight: number,
  exposure?: Exposure,
) {
  const daylight = 1 - darkness;
  const solar = exposure?.night ?? darkness;
  const twilight = 4 * solar * (1 - solar);
  const sweep = nearestLamp(distance) + 500;
  const glint = 1470 - ((distance * 0.54 + 180) % 2060);

  if (exposure && solar < 1) {
    const strength = (1 - solar) * (1 - wet) * (1 - exposure.mist);
    for (let i = 0; i < finish.shade.length; i++) {
      const canopy = finish.shade[i];
      const amount = strength * exposure.places[places[i]];
      const x = 1940 - ((distance + i * 950) % (i === 1 ? 3300 : 4960));
      if (!canopy || amount < 0.01 || x > 950 || x < -540) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(17, 65, 933, 274);
      ctx.clip();
      ctx.globalAlpha = amount;
      ctx.drawImage(canopy, x, 65, 560, 274);
      ctx.restore();
    }
  }

  ctx.save();
  ctx.clip(finish.glass);
  if (exposure) {
    const shift = (distance * 0.23) % 2048;
    for (let i = 0; i < finish.reflections.length; i++) {
      const photo = finish.reflections[i];
      if (!photo || exposure.views[i] < 0.001) continue;
      ctx.globalAlpha = exposure.views[i] * (0.33 + 0.1 * wet);
      if (shift < 1024) ctx.drawImage(photo, -shift, 102);
      ctx.save();
      ctx.translate(2048 - shift, 102);
      ctx.scale(-1, 1);
      ctx.drawImage(photo, 0, 0);
      ctx.restore();
      if (shift > 1048) ctx.drawImage(photo, 2048 - shift, 102);
    }
  }
  ctx.globalAlpha = 1;
  if (wet > 0) {
    const dy = (distance * 0.012) % 128;
    ctx.globalAlpha = wet * 0.75;
    ctx.drawImage(finish.beads, 0, 104 + dy);
    ctx.drawImage(finish.beads, 0, 104 + dy - 128);
    ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = "lighter";
  ctx.transform(1, 0, -0.32, 1, 50, 0);
  bloom(ctx, glint, 126, 174, 93, "183 210 230", 0.28 * daylight);
  bloom(ctx, glint - 61, 124, 21, 104, warm, 0.16 * daylight);
  bloom(ctx, sweep, 132, 68, 81, warm, passingLight * 0.4);
  ctx.restore();

  ctx.save();
  ctx.clip(finish.metal);
  ctx.globalCompositeOperation = "lighter";
  bloom(ctx, glint, 205, 230, 415, warm, daylight * 0.85);
  bloom(ctx, sweep, 186, 186, 460, amber, 0.98 * passingLight);
  if (twilight > 0) bloom(ctx, 752, 117, 766, 392, amber, twilight * 0.63);
  ctx.restore();
}
