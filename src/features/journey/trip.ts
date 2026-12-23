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

// Two passes around the route put each town in both light conditions.
// A location change always keeps the sun on the same side of the horizon.
export const itinerary = [
  stop("bombay", "night", "rain", 11),
  stop("munnar", "night", "mist", 13),
  stop("munnar", "day", "mist", 12),
  stop("munnar", "day", "clear", 11),
  stop("jaisalmer", "day", "clear", 15),
  stop("jaisalmer", "night", "clear", 14),
  stop("bombay", "night", "clear", 12),
  stop("bombay", "day", "clear", 13),
  stop("bombay", "day", "rain", 11),
  stop("munnar", "day", "storm", 15),
  stop("munnar", "night", "storm", 14),
  stop("jaisalmer", "night", "mist", 13),
  stop("jaisalmer", "day", "mist", 13),
  stop("bombay", "day", "mist", 14),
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

// A manual detour can end at any of the 24 presets. Rejoin at the same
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
