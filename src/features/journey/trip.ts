import { restoreJourney, type Journey } from "./journey.ts";

export type Trip = { journey: Journey; automatic: boolean };

function stop(
  place: Journey["place"],
  light: Journey["light"],
  weather: Journey["weather"],
  seconds: number,
) {
  return { journey: { place, light, weather }, seconds };
}

// Keep the sky unchanged when crossing into a new landscape. Each sunrise
// and sunset plays out in order, including at the loop back to Bombay.
export const itinerary = [
  stop("bombay", "night", "rain", 30),
  stop("goa", "night", "mist", 32),
  stop("goa", "dawn", "mist", 36),
  stop("goa", "day", "clear", 43),
  stop("munnar", "day", "clear", 40),
  stop("munnar", "day", "rain", 35),
  stop("munnar", "dusk", "rain", 36),
  stop("munnar", "night", "storm", 33),
  stop("munnar", "night", "mist", 30),
  stop("jaisalmer", "night", "clear", 40),
  stop("jaisalmer", "dawn", "clear", 35),
  stop("jaisalmer", "day", "clear", 44),
  stop("ladakh", "day", "clear", 45),
  stop("ladakh", "dusk", "clear", 38),
  stop("ladakh", "night", "clear", 41),
  stop("ladakh", "dawn", "mist", 37),
  stop("munnar", "dawn", "mist", 34),
  stop("bombay", "dawn", "rain", 33),
  stop("bombay", "day", "rain", 38),
  stop("bombay", "day", "clear", 43),
  stop("bombay", "dusk", "clear", 34),
  stop("goa", "dusk", "clear", 37),
  stop("jaisalmer", "dusk", "clear", 36),
  stop("jaisalmer", "night", "mist", 34),
  stop("bombay", "night", "clear", 38),
];

export function restoreTrip(saved: unknown, reduced = false): Trip {
  const mode =
    saved && typeof saved === "object" && "automatic" in saved
      ? saved.automatic
      : undefined;
  return {
    journey: restoreJourney(saved),
    automatic: typeof mode === "boolean" ? mode : !reduced,
  };
}

export function chooseScene(trip: Trip, patch: Partial<Journey>): Trip {
  return { automatic: false, journey: restoreJourney(patch, trip.journey) };
}

// A manual detour can end at any of the presets. Rejoin at the same
// location and time of day, keeping the chosen view for a complete stop.
export function routeFrom({ place, light, weather }: Journey) {
  const matches = (item: (typeof itinerary)[number]) =>
    item.journey.place === place && item.journey.light === light;
  let index = itinerary.findIndex(
    (item) => matches(item) && item.journey.weather === weather,
  );
  if (index < 0) index = itinerary.findIndex(matches);
  const current = itinerary[index];
  const next = itinerary[(index + 1) % itinerary.length].journey;
  return { seconds: current.seconds, next };
}
