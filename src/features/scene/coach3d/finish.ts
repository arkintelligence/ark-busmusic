import * as T from "three";
import { surface, bloom } from "../optics";
import { randomStream } from "../world";
import { brand } from "../../../shared/brand";
import type { Exposure } from "../exposure";

// Unwrap the signwriter's artwork on the lower body rail. Resample between
// the axles so each painted sweep meets its own wheel arch on the longer body.
function paintwork(source: HTMLImageElement) {
  const ctx = surface(2048, 540);
  const random = randomStream(1954);
  const enamel = ctx.createLinearGradient(0, 0, 0, 540);
  enamel.addColorStop(0, "#fff6db");
  enamel.addColorStop(0.49, "#ffebc3");
  enamel.addColorStop(0.55, "#007970");
  enamel.addColorStop(1, "#034d49");
  ctx.fillStyle = enamel;
  ctx.fillRect(0, 0, 2048, 540);
  const stops = [
    [13, 0],
    [476, 483],
    [1591, 1652],
    [1945, 2048],
  ];
  for (let i = 1; i < stops.length; i++) {
    const [a, x] = stops[i - 1],
      [b, y] = stops[i];
    ctx.drawImage(source, a, 408, b - a, 279, x, 261, y - x + 0.5, 275);
  }
  // Printed scrollwork surrounds a fresh, legible company cartouche.
  const panel = ctx.createLinearGradient(0, 301, 0, 394);
  panel.addColorStop(0, "#00776a");
  panel.addColorStop(0.52, "#005852");
  panel.addColorStop(1, "#073e39");
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.roundRect(789, 303, 476, 87, 20);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#efbd70";
  ctx.stroke();
  ctx.font = "bold italic 63px Georgia, serif";
  ctx.fillStyle = "#ffe0a3";
  ctx.textAlign = "center";
  ctx.shadowColor = "#270e06";
  ctx.shadowOffsetY = 3;
  ctx.fillText(brand.name, 1027, 366, 440);
  ctx.shadowOffsetY = 0;
  for (const [y, h, c] of [
    [39, 4, "#035851"],
    [44, 9, "#ad281c"],
    [54, 3, "#fdbe63"],
    [535, 5, "#1b2422"],
  ] as const) {
    ctx.fillStyle = c;
    ctx.fillRect(0, y, 2048, h);
  }
  // Dull lower paint and narrow vertical runoff under each fastener.
  const patina = ctx.createLinearGradient(0, 460, 0, 540);
  patina.addColorStop(0, "#43231700");
  patina.addColorStop(1, "#46230970");
  ctx.fillStyle = patina;
  ctx.fillRect(0, 460, 2048, 80);
  for (let i = 0; i < 17500; i++) {
    ctx.fillStyle = i % 3 ? "#20070021" : "#ffecc343";
    ctx.fillRect(
      random() * 2048,
      random() * 540,
      random() * 2 + 0.4,
      random() * 1.7 + 0.6,
    );
  }
  for (let i = 0; i < 115; i++) {
    const x = i * 18;
    ctx.fillStyle = "#4d28195b";
    ctx.fillRect(x, 265, 3, 4);
    ctx.fillStyle = "#fff1cf";
    ctx.fillRect(x, 265, 2, 2);
    ctx.fillStyle = "#6e250b21";
    ctx.fillRect(x, 269, 2, random() ** 3 * 24);
  }
  return colourMap(ctx.canvas);
}

function colourMap(source: HTMLCanvasElement | HTMLImageElement) {
  const texture = new T.Texture(source);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function makeFinish(source: HTMLImageElement, root: HTMLElement) {
  const paint = new T.MeshStandardMaterial({
    map: paintwork(source),
    roughness: 0.36,
    metalness: 0.14,
  });
  // Keep the cabin atlas narrow. The original sliding-window bars have
  // physical counterparts now, so sample the reveal beneath the metal.
  const lining = surface(1983, 192);
  lining.drawImage(source, 0, -199);
  const passengers = colourMap(lining.canvas);
  const lamps = surface(1983, 192);
  lamps.drawImage(lining.canvas, 0, 0);
  lamps.globalCompositeOperation = "screen";
  for (const x of [148, 404, 712, 1012, 1314, 1562, 1740]) {
    bloom(lamps, x, 18, 163, 124, "255 161 63", 0.62);
    bloom(lamps, x, 13, 86, 23, "255 225 142", 0.68);
  }
  const interior = new T.MeshStandardMaterial({
    map: passengers,
    roughness: 0.94,
    emissiveMap: colourMap(lamps.canvas),
    emissive: 0xffbb77,
  });
  const steel = new T.MeshStandardMaterial({
    color: 0xeee5db,
    metalness: 0.78,
    roughness: 0.27,
  });
  const rubber = new T.MeshStandardMaterial({
    color: 0x191513,
    roughness: 0.84,
  });
  const tail = new T.MeshStandardMaterial({
    color: 0xc52619,
    emissive: 0xff2310,
  });
  const running = new T.MeshStandardMaterial({
    color: 0xffa32c,
    emissive: 0xff7915,
  });
  const lamp = new T.MeshStandardMaterial({
    color: 0xffdfae,
    emissive: 0xffbf67,
  });
  const photos = Array.from(
    root.querySelectorAll<HTMLImageElement>(".scenery-plates img"),
  );
  const strip = surface(512, 64);
  const reflection = new T.CanvasTexture(strip.canvas);
  reflection.colorSpace = T.SRGBColorSpace;
  reflection.generateMipmaps = false;
  reflection.minFilter = T.LinearFilter;
  const glass = new T.MeshStandardMaterial({
    color: 0x7da9ba,
    emissive: 0xffffff,
    emissiveMap: reflection,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    roughness: 0.13,
    metalness: 0.68,
  });
  const rain = surface(512, 64);
  const rng = randomStream(77);
  for (let i = 0; i < 340; i++) {
    const x = rng() * 512,
      y = rng() * 64;
    rain.fillStyle = "#00000090";
    rain.fillRect(x, y, 1.1, 1.8);
    rain.fillStyle = "#f3fdff";
    rain.fillRect(x, y + 1, 1, 0.85);
  }
  let last = -1;
  function update(
    time: number,
    night: number,
    wet: number,
    passing: number,
    mix: Exposure,
  ) {
    const cabin = Math.min(1, night * 1.34);
    paint.roughness = 0.39 - 0.18 * wet;
    steel.roughness = 0.32 - 0.15 * wet;
    lamp.emissiveIntensity = cabin * 3.2;
    interior.emissiveIntensity = 0.04 + 1.95 * cabin;
    tail.emissiveIntensity = 0.18 + night * 2;
    running.emissiveIntensity = 0.2 + night * 1.6;
    glass.opacity = 0.17 + 0.088 * wet + 0.095 * passing;
    glass.emissiveIntensity = 0.56 + 0.37 * night;
    if (time - last < 0.045 && time !== 0) return;
    last = time;
    strip.fillStyle = "#12191a";
    strip.fillRect(0, 0, 512, 64);
    // Mirrored repeats travel across all panes in one continuous reflection.
    const shift = (time * 115) % 1024;
    strip.globalCompositeOperation = "lighter";
    for (const [i, photo] of photos.entries()) {
      if (!mix.views[i] || !photo.naturalWidth) continue;
      strip.globalAlpha = mix.views[i] * 0.88;
      for (let part = 0; part < 3; part++) {
        const x = 512 * part - shift;
        if (x > 512 || x <= -512) continue;
        strip.save();
        strip.translate(x + (part % 2) * 512, 0);
        strip.scale(part % 2 ? -1 : 1, 1);
        strip.drawImage(
          photo,
          0,
          photo.naturalHeight * 0.28,
          photo.naturalWidth,
          photo.naturalHeight * 0.56,
          0,
          0,
          512,
          64,
        );
        strip.restore();
      }
    }
    strip.globalCompositeOperation = "source-over";
    strip.globalAlpha = wet;
    const y = (time * 6) % 64;
    strip.drawImage(rain.canvas, 0, y);
    strip.drawImage(rain.canvas, 0, y - 64);
    strip.globalAlpha = 1;
    bloom(
      strip,
      575 - ((time * 175) % 655),
      6,
      88,
      98,
      "255 214 163",
      0.32 * (1 - night) + 0.7 * passing,
    );
    reflection.needsUpdate = true;
  }
  return { paint, steel, interior, glass, rubber, running, tail, lamp, update };
}
