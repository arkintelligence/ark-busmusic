import type { Journey } from "./journey";

const horizon =
  "M2 18h20M6 21h12M6.5 18a5.5 5.5 0 0 1 11 0M2 13l1.5.5M5 8l1.5 1.5M19 8l-1.5 1.5M22 13l-1.5.5";
const paths = {
  dawn: horizon + "M12 9V2m-3 3 3-3 3 3",
  day: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z",
  dusk: horizon + "M12 2v7m-3-3 3 3 3-3",
  night: "M20.8 14.2A9.2 9.2 0 0 1 9.8 3a9.2 9.2 0 1 0 11 11.2Z",
  mist: "M6 5h12M2 10h12m4 0h3M3 15h4m4 0h11M6 20h11",
  rain: "M5 15A4 4 0 0 1 6 7.1a6.2 6.2 0 0 1 12 1.4 3.4 3.4 0 0 1 .4 6.7M9 14l-1 4m5-1-1 4m5-7-1 4",
  storm:
    "M6 16a4.5 4.5 0 0 1 0-9 6.2 6.2 0 0 1 12 1.4A4 4 0 0 1 18.5 16M13 10l-4 6h5l-4 6",
};

export function SkyIcon({
  light,
  weather = "clear",
}: Pick<Journey, "light"> & Partial<Pick<Journey, "weather">>) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[weather === "clear" ? light : weather]} />
    </svg>
  );
}
