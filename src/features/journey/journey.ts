export const places = [
  "bombay",
  "munnar",
  "jaisalmer",
  "goa",
  "ladakh",
] as const;
export const lights = ["dawn", "day", "dusk", "night"] as const;
export const photoLights = ["day", "night"] as const;
export const conditions = ["clear", "mist", "rain", "storm"] as const;

export type Journey = {
  place: (typeof places)[number];
  light: (typeof lights)[number];
  weather: (typeof conditions)[number];
};

// Sunrise and sunset use the daylight landscape with their own lighting.
export function photoLight(light: Journey["light"]) {
  return light === "night" ? "night" : "day";
}

const defaultJourney: Journey = {
  place: "bombay",
  light: "night",
  weather: "rain",
};

// Keep valid choices if only one saved field is stale or corrupt.
export function restoreJourney(saved: unknown, base = defaultJourney): Journey {
  if (!saved || typeof saved !== "object") return base;
  const values = saved as Record<string, unknown>;
  return {
    place: places.find((place) => place === values.place) ?? base.place,
    light: lights.find((light) => light === values.light) ?? base.light,
    weather:
      conditions.find((weather) => weather === values.weather) ?? base.weather,
  };
}
