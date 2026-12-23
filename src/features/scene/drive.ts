import type { Trip } from "../journey/trip";
import { makeReflection, paintContact, paintRoad } from "./asphalt";
import { drawCoach, prepareCoach } from "./coach";
import { createExposure } from "./exposure";
import { createPanorama } from "./panorama";
import { makeAsphalt } from "./roadMaterial";
import { paintVerge } from "./roadside";
import { createTrees } from "./trees";
import { createWeather } from "./weather";
import { metresPerSecond } from "./world";
import type { makeCoachRenderer } from "./coach3d/renderer";

export type DriveSettings = Trip & {
  honking: boolean;
  travel?: (seconds: number) => void;
};

function viewGeometry(canvas: HTMLCanvasElement, vehicle: HTMLElement) {
  const rect = canvas.getBoundingClientRect();
  const bus = vehicle.getBoundingClientRect();
  const density = Math.min(
    window.devicePixelRatio || 1,
    2,
    Math.sqrt(2_700_000 / (rect.width * rect.height)),
  );
  canvas.width = Math.round(density * rect.width);
  canvas.height = Math.round(density * rect.height);
  const scale = bus.width / 1000;
  const center = bus.left - rect.left + bus.width / 2;
  const baseline = bus.bottom - rect.top;
  return {
    scale,
    density,
    center,
    baseline,
    bottom: (rect.height - baseline) / scale,
    left: -center / scale - 1,
    right: (rect.width - center) / scale + 1,
  };
}

// One tracking shot. All motion is integrated on the same visible-time clock
// and the wheels, trees, road and lamps share a common distance in centimetres.
export function startDrive(
  root: HTMLElement,
  read: () => DriveSettings,
  still: boolean,
  createModel?: typeof makeCoachRenderer,
) {
  const canvas = root.querySelector<HTMLCanvasElement>(".driving")!;
  const air = root.querySelector<HTMLCanvasElement>(".atmosphere")!;
  const road = root.querySelector<HTMLElement>(".tarmac")!;
  const vehicle = root.querySelector<HTMLImageElement>(".coach-anchor")!;
  const ctx = canvas.getContext("2d");
  if (!ctx || !vehicle.naturalWidth) return;
  let model: ReturnType<typeof makeCoachRenderer> | undefined;
  try {
    model = createModel?.(root, vehicle);
  } catch (error) {
    console.warn(
      "Using canvas coach because WebGL initialization failed",
      error,
    );
  }
  let fallback: ReturnType<typeof prepareCoach> | undefined;
  let reflection: ReturnType<typeof makeReflection> | undefined;
  let grain: ReturnType<typeof makeAsphalt> | undefined;
  let panorama: ReturnType<typeof createPanorama> | undefined;
  let trees: ReturnType<typeof createTrees> | undefined;
  const expose = createExposure(read().journey);
  let view = viewGeometry(canvas, vehicle);
  model?.resize();
  let weather = createWeather(air, road, vehicle);
  let honk = 0,
    time = 0;

  const draw = (elapsed: number) => {
    const state = read();
    const mix = expose(state.journey, elapsed, state.automatic, still);
    // Keep itinerary time independent of frame rate. Only limit physical
    // displacement, so a late paint cannot fling drops and trees across the road.
    const dt = Math.min(0.085, elapsed);
    const { rain, storm, mist } = mix;
    const night = mix.night + (1 - mix.night) * (0.32 * storm + 0.15 * rain);
    const wet = storm + 0.82 * rain + 0.16 * mist;
    const fog = mist + 0.75 * storm + 0.35 * rain;
    honk += (Number(state.honking) - honk) * (1 - Math.exp(-20 * dt));
    time += dt;
    const distance = time * metresPerSecond * 100;
    const { scale, center, baseline, left, right, density, bottom } = view;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(density, density);
    ctx.translate(center, baseline);
    ctx.scale(scale, scale);
    if (!model?.draw(ctx, time, distance, night, wet, fog, honk, mix)) {
      if (!panorama) {
        panorama = createPanorama(root);
        panorama.resize();
      }
      trees ??= createTrees(root);
      grain ??= makeAsphalt();
      panorama.draw(time, mix);
      trees(ctx, mix, distance, left, right);
      paintRoad(ctx, left, right, distance, night, wet, grain, bottom, mix);
      const exposure = paintVerge(
        ctx,
        mix.places,
        left,
        right,
        distance,
        night,
        wet,
      );
      ctx.translate(6 * Math.sin(time * 0.79) + 2 * Math.sin(time * 1.6), 0);

      // Preserve the trip on devices with WebGL2 blocked or temporarily lost.
      fallback ??= prepareCoach(vehicle, root);
      reflection ??= makeReflection(fallback.day);
      paintContact(ctx, reflection, wet, night, distance);
      drawCoach(
        ctx,
        fallback,
        time,
        distance,
        night,
        wet,
        fog,
        exposure,
        honk,
        mix,
      );
    }
    weather(time, dt, mix);
  };

  let frame = 0,
    timer = 0,
    previous = 0;
  function pause() {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    previous = 0;
  }
  function advance(stamp: number) {
    const dt = previous ? Math.max(0, (stamp - previous) / 1000) : 0;
    previous = stamp;
    read().travel?.(dt);
    return dt;
  }
  const tick = (stamp: number) => {
    if (document.hidden) return;
    draw(advance(stamp));
    frame = requestAnimationFrame(tick);
  };
  // A user opting back into Auto with reduced motion gets static stops,
  // without an animation loop or weather flashes.
  const step = () => {
    if (document.hidden) return;
    advance(performance.now());
    timer = window.setTimeout(step, 250);
  };
  const refresh = () => {
    pause();
    if (document.hidden) return;
    if (still) {
      draw(0);
      previous = performance.now();
      if (read().automatic && read().travel)
        timer = window.setTimeout(step, 250);
    } else tick(performance.now());
  };
  const observer = new ResizeObserver(() => {
    view = viewGeometry(canvas, vehicle);
    model?.resize();
    panorama?.resize();
    weather = createWeather(air, road, vehicle);
    refresh();
  });
  observer.observe(canvas);
  observer.observe(air);
  observer.observe(vehicle);
  document.addEventListener("visibilitychange", refresh);
  refresh();
  canvas.dataset.ready = "true";
  return {
    refresh,
    stop() {
      pause();
      model?.dispose();
      observer.disconnect();
      document.removeEventListener("visibilitychange", refresh);
    },
  };
}
