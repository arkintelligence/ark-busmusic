import { places } from "../journey/journey";
import { opacityFor, plates, type Exposure } from "./exposure";

// Only the far landscape drifts this slowly. Its motion always follows the
// highway, and its travel resets only after it is completely out of view.
export function createPanorama(root: HTMLElement) {
  const photographs = root.querySelectorAll<HTMLImageElement>(".landscape img");
  const sky = root.querySelector<HTMLElement>(".landscape")!;
  const start = { bombay: 0, munnar: 0, jaisalmer: 0 };
  let previous: Exposure | undefined;

  return (time: number, exposure: Exposure) => {
    const { views, night, rain, storm, mist } = exposure;
    const changing = previous !== exposure;
    for (const place of places)
      if (!exposure.places[place]) start[place] = time;
    let sum = 0;
    for (let i = 0; i < plates.length; i++) {
      const weight = views[i];
      const photo = photographs[i];
      sum += weight;
      if (changing) photo.style.opacity = String(opacityFor(weight, sum));
      if (weight === 0) continue;
      const seconds = time - start[plates[i].place];
      const drift = 14 * (1 - Math.exp(-seconds / 41));
      photo.style.transform = "translate3d(-" + drift.toFixed(4) + "%,0,0)";
    }
    if (!changing) return;
    previous = exposure;
    const daylight = 1 - night;
    const clear = Math.max(0, 1 - storm - mist - rain);
    const warmth = 4 * night * daylight;
    const crossing = Math.min(
      1,
      2 * (1 - places.reduce((s, p) => s + exposure.places[p] ** 2, 0)),
    );
    const brightness =
      1 -
      mist * 0.06 -
      rain * (0.05 + daylight * 0.17) -
      storm * (0.26 + daylight * 0.13);
    const color =
      1 -
      mist * 0.31 -
      rain * (0.08 + daylight * 0.25) -
      storm * (0.19 + daylight * 0.35);
    const set = (key: string, value: number) =>
      sky.style.setProperty("--" + key, value.toFixed(4));
    set("level", brightness);
    set("saturation", color);
    set("contrast", 1 - 0.14 * mist);
    set("haze", mist * 0.2);
    set(
      "shower",
      rain * (0.06 + daylight * 0.13) + storm * (0.16 + daylight * 0.14),
    );
    set("overcast", daylight * (storm + rain * 0.84));
    set("cloud-light", 1 - 0.19 * storm);
    set("stars", night * clear * 0.89);
    set("dawn", warmth * (1 - storm * 0.63 - rain * 0.3));
    set("passage", crossing);
    set("shade", 0.48 + daylight * 0.1);
  };
}
