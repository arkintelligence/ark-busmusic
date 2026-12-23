import { places, lights, type Journey } from "../journey/journey.ts";
import type { Atmosphere } from "./weather";

export const plates = places.flatMap((place) =>
  lights.map((light) => ({
    place,
    light,
    url: `/journey/${place}-${light}.webp`,
  })),
);

type Blend = Atmosphere & {
  views: number[];
  places: Record<Journey["place"], number>;
};

function single(journey: Journey): Blend {
  const { light, weather, place } = journey;
  return {
    views: plates.map((p) => Number(p.place === place && p.light === light)),
    places: {
      bombay: Number(place === "bombay"),
      munnar: Number(place === "munnar"),
      jaisalmer: Number(place === "jaisalmer"),
    },
    night: Number(light === "night"),
    rain: Number(weather === "rain"),
    storm: Number(weather === "storm"),
    mist: Number(weather === "mist"),
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => Math.min(1, x * x * x * (x * (6 * x - 15) + 10));

// All contributions sum to one, including when the destination is changed
// halfway through a dissolve. Faster sky and slower rain give the air depth.
export function createExposure(initial: Journey) {
  let destination = initial;
  let start = single(initial);
  let end = start;
  let current = start;
  let elapsed = 0;
  let duration = 0;

  return (
    journey: Journey,
    dt: number,
    automatic: boolean,
    still = false,
  ): Blend => {
    if (journey !== destination) {
      const moving = journey.place !== destination.place;
      const relighting = journey.light !== destination.light;
      start = current;
      end = single(journey);
      destination = journey;
      elapsed = 0;
      duration = automatic ? (moving ? 5.8 : relighting ? 7 : 5) : 2.25;
    }
    elapsed += dt;
    if (still || elapsed >= duration) {
      current = end;
      return current;
    }
    const position = elapsed / duration;
    const image = smooth(Math.min(1, position * 1.08));
    const air = smooth(position);
    current = {
      views: start.views.map((weight, i) => mix(weight, end.views[i], image)),
      places: {
        bombay: mix(start.places.bombay, end.places.bombay, image),
        munnar: mix(start.places.munnar, end.places.munnar, image),
        jaisalmer: mix(start.places.jaisalmer, end.places.jaisalmer, image),
      },
      night: mix(start.night, end.night, image),
      rain: mix(start.rain, end.rain, air),
      storm: mix(start.storm, end.storm, air),
      mist: mix(start.mist, end.mist, air),
    };
    return current;
  };
}
export type Exposure = ReturnType<ReturnType<typeof createExposure>>;

// CSS layers composite from back to front. This keeps the bottom layer
// opaque so the page never shows through, even with rapid manual changes.
export function opacityFor(weight: number, sum: number) {
  return sum > 0 ? Math.min(1, weight / sum) : 0;
}
