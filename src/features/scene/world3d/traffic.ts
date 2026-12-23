import * as T from "three";
import type { Exposure } from "../exposure";
import { wrap } from "../world";
import { lane } from "./path";
import { makeFalloff } from "./parts";
import { makeVehicle, type Vehicle } from "./vehicles";

export function makeTraffic() {
  const group = new T.Group();
  group.name = "Traffic";
  const falloff = makeFalloff();
  function car(kind: Vehicle, start: number, opposing = false, paint?: number) {
    const model = makeVehicle(kind, falloff, paint);
    group.add(model.group);
    return { model, start, opposing };
  }
  // Keep the closest lane quiet for most of the shot. Its two short
  // oncoming cars cross the coach at alternating intervals of 10 and 12 s.
  const traffic = [
    car("taxi", 8.5),
    car("auto", 39),
    car("hatch", 81, false, 0x477692),
    car("sedan", 117),
    car("hatch", 143, true, 0xb63124),
    car("hatch", 391, true, 0xd7c59f),
  ];

  function update(
    time: number,
    distance: number,
    night: number,
    wet: number,
    mix: Exposure,
  ) {
    const power = Math.min(1, night * 1.52 + wet * 0.24 + mix.mist * 0.55);
    for (const { model, start, opposing } of traffic) {
      // Independent, bounded speed variations keep vehicles in order even
      // after hours of playback. Fade near the horizon before recycling.
      const sign = opposing ? -1 : 1;
      const period = opposing ? 551 : 145;
      const speed = opposing ? 15.2 : 5.13;
      const phase = time * (0.32 + (start % 5) * 0.056);
      const travel =
        speed * time + 1.42 * (Math.sin(phase + start) - Math.sin(start));
      const delta =
        wrap(start + travel * sign - distance + period / 2, period) -
        period / 2;
      const visibility = 1 - T.MathUtils.smoothstep(Math.abs(delta), 39, 57);
      model.group.visible = visibility > 0.003;
      if (!model.group.visible) continue;
      const station = distance + delta;
      const offset =
        (opposing ? 3.85 : -3.75) + 0.083 * Math.sin(phase + start * 0.45);
      const { x, y, z, yaw } = lane(station, offset, distance);
      model.group.position.set(x, y, z);
      model.group.rotation.y = yaw + (opposing ? Math.PI : 0);
      const { front, rear } = model.axles;
      const steer =
        lane(station + sign * front, offset, distance).yaw -
        lane(station + sign * rear, offset, distance).yaw;
      model.update(travel, steer, power, wet, visibility);
    }
  }
  return { group, update };
}
