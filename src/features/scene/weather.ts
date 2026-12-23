import { createMist } from "./mist";
import { createLightning, createRain } from "./rain";

export type Atmosphere = {
  night: number;
  rain: number;
  storm: number;
  mist: number;
};

type Context = CanvasRenderingContext2D;

function coachMask(
  context: Context,
  center: number,
  ground: number,
  coachWidth: number,
) {
  // Stretch a cached soft mask over the coach to attenuate distant particles.
  const mask = document.createElement("canvas");
  mask.width = mask.height = 128;
  const layer = mask.getContext("2d");
  if (!layer) return () => {};
  const fade = layer.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(0,0,0,0.82)");
  fade.addColorStop(0.52, "rgba(0,0,0,0.64)");
  fade.addColorStop(1, "transparent");
  layer.fillStyle = fade;
  layer.fillRect(0, 0, 128, 128);
  const radius = 0.72 * coachWidth;
  return () => {
    context.save();
    context.globalAlpha = 1;
    context.globalCompositeOperation = "destination-out";
    context.drawImage(
      mask,
      center - radius,
      ground - 0.79 * radius,
      radius * 2,
      radius,
    );
    context.restore();
  };
}

// Weather shares the road's clock and viewport. Only resize or remount this
// painter when the viewport changes, so drops survive every scenery change.
export function createWeather(
  canvas: HTMLCanvasElement,
  road: HTMLElement,
  vehicle?: HTMLImageElement,
): (time: number, dt: number, weather: Atmosphere) => void {
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const bounds = canvas.getBoundingClientRect();
  const { width, height } = bounds;
  const scale = Math.min(
    window.devicePixelRatio || 1,
    1.5,
    Math.sqrt(2_500_000 / (width * height)),
  );
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.lineCap = "round";
  const roadTop = road.getBoundingClientRect().top - bounds.top;
  const surface = roadTop > 0 && roadTop < height ? roadTop : height * 0.75;
  const bus = vehicle?.getBoundingClientRect();
  const coachWidth = bus?.width ?? Math.min(width * 0.83, height * 0.57);
  const occlude = coachMask(
    context,
    bus ? bus.left - bounds.left + coachWidth / 2 : width / 2,
    bus ? bus.bottom - bounds.top : surface,
    coachWidth,
  );
  const haze = createMist(context, width, surface);
  const shower = createRain(
    context,
    width,
    height,
    surface,
    coachWidth,
    occlude,
  );
  const lightning = createLightning(context, width, surface);
  let clear = true;

  return (time, dt, weather) => {
    const { rain, storm, mist, night } = weather;
    const strength = Math.min(1, mist + storm * 0.41 + rain * 0.18);
    if (clear && strength === 0) return;
    context.clearRect(0, 0, width, height);
    clear = strength === 0;
    lightning(time, storm, night);
    if (!clear) haze(time, strength, night);
    shower(time, dt, weather);
  };
}
