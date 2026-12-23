import type { Atmosphere } from "./weather";

type Context = CanvasRenderingContext2D;

const random = (low: number, high: number) =>
  low + Math.random() * (high - low);

interface Splash {
  x: number;
  y: number;
  size: number;
  age: number;
  heavy: boolean;
}

function drawSplashes(
  context: Context,
  splashes: Splash[],
  dt: number,
  roadSpeed: number,
  volume: number,
  storm: number,
) {
  context.lineWidth = 0.9;
  for (let i = splashes.length - 1; i >= 0; i--) {
    const splash = splashes[i];
    splash.age += dt;
    const life = splash.age / 0.28;
    if (life >= 1) {
      splashes.splice(i, 1);
      continue;
    }
    // The surface moves with the road while the camera tracks the bus.
    splash.x -= dt * roadSpeed;
    const { x, y, size } = splash;
    const radius = (1 - (1 - life) ** 2) * size;
    context.globalAlpha =
      (splash.heavy ? storm : volume) * 0.38 * (1 - life) ** 2;
    context.beginPath();
    context.ellipse(x, y, radius, radius * 0.17, 0, 0, Math.PI * 2);
    if (life < 0.5) {
      const lift = size * life * (0.5 - life) * 5;
      for (const side of [-1, 1]) {
        context.moveTo(x + side * radius * 0.45, y - lift);
        context.lineTo(x + side * radius * 0.68, y - 1.4 * lift);
      }
    }
    context.stroke();
  }
  context.globalAlpha = 1;
}

// Different apparent speeds and shutter lengths correspond to successively
// nearer planes. Batch ordinary and storm-only drops separately so the latter
// can fade in without disturbing drops already in flight.
const layers = [
  { density: 21, speed: 420, weight: 0.92, alpha: 0.16, landing: -1 },
  { density: 8, speed: 690, weight: 1.27, alpha: 0.17, landing: 0 },
  { density: 4.8, speed: 990, weight: 1.49, alpha: 0.215, landing: 1 },
  { density: 0.72, speed: 1760, weight: 3.8, alpha: 0.075, landing: 2 },
];

export function createRain(
  context: Context,
  width: number,
  height: number,
  surface: number,
  roadSpeed: number,
  occlude: () => void,
) {
  const area = Math.min(20, Math.max(4, (width * height) / 100_000));
  const budget = (navigator.hardwareConcurrency ?? 8) <= 4 ? 0.65 : 1;
  const splashes: Splash[] = [];
  const planes = layers.flatMap((layer) =>
    [false, true].map((heavy) => {
      const count = Math.round(
        area * layer.density * budget * (heavy ? 0.75 : 1),
      );
      const drops = Array.from({ length: count }, () => {
        const depth = random(0, 1);
        const speed = layer.speed * (0.77 + 0.46 * depth);
        const floor =
          layer.landing === 2
            ? height + 90
            : surface + (layer.landing + depth) * Math.min(38, height * 0.05);
        return {
          x: random(0, width),
          y: random(0, floor),
          speed,
          length: speed * random(0.017, 0.043),
          width: layer.weight * random(0.35, 0.7),
          floor,
          gust: random(-0.05, 0.05),
        };
      });
      return { ...layer, drops, heavy };
    }),
  );

  return (time: number, dt: number, { rain, storm, night }: Atmosphere) => {
    const volume = Math.min(1, rain + storm);
    if (!volume) {
      splashes.length = 0;
      occlude();
      return;
    }
    const wind =
      0.47 +
      0.37 * storm +
      Math.sin(time * 0.55) * 0.1 +
      Math.sin(time * 0.92) * 0.04;
    const r = Math.round(249 - 38 * night);
    const g = Math.round(251 - 23 * night);
    const b = Math.round(255 - 3 * night);
    const color = `rgb(${r} ${g} ${b})`;
    context.fillStyle = context.strokeStyle = color;
    for (const plane of planes) {
      if (plane.landing === 0 && !plane.heavy) occlude();
      const weight = plane.heavy ? storm : volume;
      if (!weight) continue;
      context.globalAlpha = plane.alpha * weight * (1.24 - 0.24 * night);
      context.beginPath();
      for (const drop of plane.drops) {
        const drift = wind + drop.gust;
        drop.x -= drop.speed * drift * dt;
        drop.y += drop.speed * dt;
        if (drop.x < -100) drop.x += width + 100;
        if (drop.y >= drop.floor) {
          if (plane.landing === 1 && splashes.length < 60) {
            splashes.push({
              x: drop.x,
              y: drop.floor,
              age: 0,
              size: random(7, 15),
              heavy: plane.heavy,
            });
          }
          drop.x = random(0, width);
          drop.y = -random(0, 80);
          continue;
        }
        // Taper toward the tail to simulate the drop streaking through light.
        const head = drop.length * 0.26;
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x + head * drift - drop.width, drop.y - head);
        context.lineTo(drop.x + drop.length * drift, drop.y - drop.length);
        context.lineTo(drop.x + head * drift + drop.width, drop.y - head);
      }
      context.fill();
    }
    drawSplashes(context, splashes, dt, roadSpeed, volume, storm);
  };
}

// Soft sky illumination, with a single short rise and a longer afterglow.
export function createLightning(
  context: Context,
  width: number,
  surface: number,
) {
  let next: number | undefined;
  let glow: CanvasGradient | undefined;
  return (time: number, storm: number, night: number) => {
    if (storm <= 0) {
      next = undefined;
      glow = undefined;
      return;
    }
    next ??= time + random(3, 7);
    const phase = (time - next) / 0.64;
    if (phase < 0) return;
    if (phase >= 1) {
      next = time + random(12, 26);
      glow = undefined;
      return;
    }
    if (!glow) {
      const x = width * (Math.random() < 0.5 ? 0.22 : 0.78);
      const y = surface * 0.28;
      glow = context.createRadialGradient(x, y, 0, x, y, surface * 0.72);
      glow.addColorStop(0, "#e1ecff");
      glow.addColorStop(1, "rgba(186, 207, 255, 0)");
    }
    context.fillStyle = glow;
    context.globalAlpha =
      storm * (0.15 + 0.07 * night) * Math.min(phase * 9, (1 - phase) ** 2);
    context.fillRect(0, 0, width, surface);
    context.globalAlpha = 1;
  };
}
