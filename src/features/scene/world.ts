import type { Journey } from "../journey/journey.ts";

export type Place = Journey["place"];
export type Frame = { width: number; height: number };
export type Rectangle = Frame & { x: number; y: number };

// The coach travels at 10 m/s. The camera tracks its right side on a parallel
// road. The apparent motion of a fixed object is inversely proportional to depth.
export const metresPerSecond = 10;
export const wrap = (x: number, span: number) =>
  x - span * Math.floor(x / span);

export function projection(frame: Frame) {
  const focal = Math.max(frame.height * 1.48, frame.width * 0.87);
  return (metres: number, depth: number) => (metres * focal) / depth;
}

const landmarks = {
  bombay: { focus: 0.11, depth: 2500 },
  munnar: { focus: 0.84, depth: 1900 },
  jaisalmer: { focus: 0.26, depth: 1540 },
  goa: { focus: 0.1, depth: 1740 },
  ladakh: { focus: 0.18, depth: 3800 },
};

function landscapeHeight(width: number, height: number) {
  return Math.max(height, Math.min(height * 1.36, width * 0.568));
}

// Register the two shorelines at the same screen height. Leave enough of
// the sky and foreground in frame on a phone and on ultrawide displays.
export function landscapeFrame(
  frame: Frame,
  place: Place,
  night: boolean,
  travelled: number,
): Rectangle {
  const { width: w, height: h } = frame;
  const skyline = landmarks[place];
  const coast = place === "bombay";
  const horizon = night ? 0.757 : 0.693;
  const shore = h * 0.696;
  const highlands = place === "ladakh";
  const height = Math.max(
    highlands
      ? h
      : Math.min(landscapeHeight(w, h), place === "goa" ? h * 1.11 : Infinity),
    coast ? Math.max(shore / horizon, (h - shore) / (1 - horizon)) : 0,
  );
  const width = Math.max(
    w * 1.26,
    height * (place === "goa" ? 2.02 : 1672 / 941),
  );
  const y = coast ? Math.min(0, shore - height * horizon) : h - height;
  const offset = (width - w) * (w < h * 1.4 ? skyline.focus : 0.24);
  const x = -offset - projection(frame)(travelled, skyline.depth);
  return { x, y, width, height };
}

export function sunlight(
  { width, height }: Frame,
  time: number,
  night: number,
) {
  // In portrait the title spans the width. In landscape the clear sky is
  // on either side of the title, and a tighter crop raises the ridgeline.
  const narrow = width < 640;
  const compact = height < 320;
  const sky = landscapeHeight(width, height);
  const ridge = height - sky * 0.52;
  const altitude = Math.min(
    ridge - height * 0.055,
    height * (narrow ? 0.22 : 0.27),
  );
  const twilight = 4 * night * (1 - night);
  const angle = time / 64;
  const orbit = 0.018 * height * Math.cos(angle);
  // Short laptop screens leave a band of sky between the corner controls
  // and the track count. Landscape phones use the space above the coach.
  let sunX = narrow ? 0.83 : 0.889;
  let moonX = narrow && height < 540 ? 0.8 : 0.113;
  let sunY = altitude;
  let moonY = altitude;
  if (compact) {
    sunX = moonX = 0.72;
  } else if (width >= 831 && height < 585) {
    moonX = 0.289;
    moonY = height * 0.128;
    if (height < 485) {
      sunX = 0.715;
      sunY = moonY;
    }
  }
  return {
    x: width * (sunX + 0.04 * Math.sin(angle)),
    y: sunY + orbit + height * night * 0.17,
    moonX: width * (moonX + 0.032 * Math.sin(angle * 0.83)),
    moonY: moonY - orbit + height * (1 - night) * 0.17,
    ridge,
    twilight,
  };
}

// Local repeatable random stream, independent of animation timing.
export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
