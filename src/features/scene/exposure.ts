import {
  places,
  photoLights,
  photoLight,
  type Journey,
} from "../journey/journey.ts";
import type { Atmosphere } from "./weather";

export const plates = places.flatMap((place) =>
  photoLights.map((light) => ({
    place,
    light,
    url: `/journey/${place}-${light}.webp`,
  })),
);

type Blend = Atmosphere & {
  dawn: number;
  dusk: number;
  views: number[];
  places: Record<Journey["place"], number>;
};

const darkness = { dawn: 0.32, day: 0, dusk: 0.44, night: 1 };

function weights(value: (place: Journey["place"]) => number) {
  return Object.fromEntries(
    places.map((p) => [p, value(p)]),
  ) as Blend["places"];
}

function single(journey: Journey): Blend {
  const { light, weather, place } = journey;
  return {
    views: plates.map((p) =>
      Number(p.place === place && p.light === photoLight(light)),
    ),
    places: weights((p) => Number(place === p)),
    dawn: Number(light === "dawn"),
    dusk: Number(light === "dusk"),
    night: darkness[light],
    rain: Number(weather === "rain"),
    storm: Number(weather === "storm"),
    mist: Number(weather === "mist"),
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => Math.min(1, x * x * x * (x * (6 * x - 15) + 10));

// All contributions sum to one, including when the destination is changed
// halfway through a dissolve. Allow weather to settle slightly after the view.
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
      duration = automatic ? (moving ? 10 : relighting ? 16 : 12) : 3.6;
    }
    elapsed += dt;
    if (still || elapsed >= duration) {
      current = end;
      return current;
    }
    const position = elapsed / duration;
    const image = smooth(position);
    const air = smooth(position - 0.07 * Math.sin(Math.PI * position));
    current = {
      views: start.views.map((weight, i) => mix(weight, end.views[i], image)),
      places: weights((p) => mix(start.places[p], end.places[p], image)),
      dawn: mix(start.dawn, end.dawn, image),
      dusk: mix(start.dusk, end.dusk, image),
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
