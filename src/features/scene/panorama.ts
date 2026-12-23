import { opacityFor, plates, type Exposure } from "./exposure";
import { makeHarbour } from "./harbour";
import { cloudBank, surroundings } from "./layers";
import { createMist } from "./mist";
import { bloom, surface } from "./optics";
import { makeSky } from "./sky";
import { makeWildlife } from "./wildlife";
import { landscapeFrame, metresPerSecond, type Frame } from "./world";

function grade(sky: HTMLElement, mix: Exposure) {
  const { night, storm, rain, mist, places } = mix;
  const daylight = 1 - night;
  const crossing =
    2 *
    (1 - Object.values(places).reduce((sum, value) => sum + value * value, 0));
  const brightness =
    1 -
    mix.dawn * 0.08 -
    mix.dusk * 0.16 -
    mist * 0.055 -
    rain * (0.04 + daylight * 0.16) -
    storm * (0.18 + daylight * 0.17);
  const saturation =
    1 -
    mist * 0.29 -
    rain * (0.08 + daylight * 0.23) -
    storm * (0.19 + daylight * 0.3);
  const set = (key: string, value: number) =>
    sky.style.setProperty("--" + key, value.toFixed(4));
  set("level", brightness);
  set("saturation", saturation);
  set("contrast", 1 - 0.12 * mist);
  set("haze", mist * 0.18);
  set(
    "shower",
    rain * (0.06 + daylight * 0.12) + storm * (0.12 + daylight * 0.12),
  );
  set("passage", Math.min(1, crossing));
  set("shade", 0.34 + daylight * 0.18);
}

// The distant view has its own resolution budget. It shares the road clock,
// so stopping the animation also stops the water, wind, birds and celestial arc.
export function createPanorama(root: HTMLElement) {
  const sky = root.querySelector<HTMLElement>(".landscape")!;
  const canvas = sky.querySelector<HTMLCanvasElement>("canvas")!;
  const ctx = canvas.getContext("2d", { alpha: false });
  const photos = Array.from(
    sky.querySelectorAll<HTMLImageElement>(".scenery-plates img"),
  );
  const weather = sky.querySelector<HTMLImageElement>(".cloud-source")!;
  const layers: (ReturnType<typeof surroundings> | undefined)[] = [];
  const departed = { bombay: 0, munnar: 0, jaisalmer: 0, goa: 0, ladakh: 0 };
  const cloud = weather.naturalWidth ? cloudBank(weather) : null;
  const heavens = makeSky();
  const harbour = makeHarbour();
  const wildlife = makeWildlife();
  const buffer = surface(1, 1);
  let previous: Exposure | undefined;
  let lastTime = -1;
  let density = 1;
  let frame: Frame;
  let valleyMist: ReturnType<typeof createMist>;

  function resize() {
    if (!ctx) return;
    const { width, height } = sky.getBoundingClientRect();
    frame = { width, height };
    density = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(1_850_000 / (width * height)),
    );
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    valleyMist = createMist(ctx, width, height * 0.83);
    lastTime = -1;
  }

  function draw(time: number, mix: Exposure) {
    if (previous !== mix) grade(sky, mix);
    if (!ctx) return;
    // Distant features move slowly. Limit their redraws independently of the
    // faster wheels and foreground, but never skip exposure changes.
    if (time - lastTime < 1 / 34 && previous === mix) return;
    lastTime = time;
    previous = mix;
    const { width: w, height: h } = frame;
    let sum = 0;
    for (let i = 0; i < plates.length; i++) {
      const { place, light } = plates[i];
      // Release large offscreen strips when the location is completely gone.
      // A return starts at the landmark. Relighting keeps the camera moving.
      if (mix.places[place] <= 0) {
        departed[place] = time;
        layers[i] = undefined;
        continue;
      }
      const weight = mix.views[i];
      if (weight <= 0 || !photos[i].naturalWidth) continue;
      const distance = (time - departed[place]) * metresPerSecond;
      const render = (layers[i] ??= surroundings(photos[i], place));
      const rect = landscapeFrame(frame, place, light === "night", distance);
      sum += weight;
      // Composite a complete, opaque view for each destination. Blending the
      // individual cloud/ground layers would cause a double exposure at dusk.
      if (sum === weight) {
        render(ctx, frame, rect, time, distance);
      } else {
        if (
          buffer.canvas.width !== canvas.width ||
          buffer.canvas.height !== canvas.height
        ) {
          buffer.canvas.width = canvas.width;
          buffer.canvas.height = canvas.height;
          buffer.setTransform(density, 0, 0, density, 0, 0);
        }
        render(buffer, frame, rect, time, distance);
        ctx.globalAlpha = opacityFor(weight, sum);
        ctx.drawImage(
          buffer.canvas,
          0,
          0,
          canvas.width / density,
          canvas.height / density,
        );
        ctx.globalAlpha = 1;
      }
    }
    if (sum === 0) return;
    const light = heavens(ctx, frame, time, mix);
    const { rain, storm, night, mist, places } = mix;
    if (cloud) {
      ctx.globalAlpha =
        (0.06 + rain * 0.72 + storm * 0.9 + mist * 0.32) * (1 - night * 0.58);
      cloud(ctx, frame, time);
      ctx.globalAlpha = 1;
    }
    harbour(ctx, frame, time, mix, light);
    const valley = places.munnar + 0.56 * places.ladakh + 0.26 * places.goa;
    if (valley > 0) {
      valleyMist(time, valley * (0.32 + mist * 0.34 + rain * 0.13), night);
      if (night < 1) {
        // Slowly passing cloud shadows stretch across the valley.
        bloom(
          ctx,
          w * (0.52 + 0.56 * Math.sin(time * 0.14)),
          h * 0.82,
          w * 0.52,
          h * 0.23,
          "19 38 49",
          0.3 * valley * (1 - night) * (1 - storm),
        );
      }
    }
    if (places.jaisalmer + places.ladakh > 0) {
      const dust =
        (places.jaisalmer + places.ladakh * 0.3) *
        (1 - night) *
        (1 - rain - storm);
      bloom(
        ctx,
        w * (0.44 + 0.45 * Math.cos(time * 0.23)),
        h * 0.84,
        w * 0.64,
        h * 0.13,
        "255 187 96",
        dust * 0.29,
      );
      valleyMist(time * 1.32, Math.max(0, dust) * 0.22, 0);
    }
    wildlife(ctx, frame, time, mix);
    if (!canvas.hasAttribute("data-ready")) canvas.dataset.ready = "";
  }
  return { draw, resize };
}
