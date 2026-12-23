// Use arc length as the shared odometer. Pre-integrate the
// longitudinal component of the unit tangent over one continuous loop.
const period = 640;
const frequency = (2 * Math.PI) / period;
const subdivisions = 4;

function slope(s: number) {
  const a = frequency * s;
  return (
    0.205 * Math.sin(4 * a) +
    0.127 * Math.sin(7 * a + 0.5) +
    0.068 * Math.sin(3 * a - 1.35)
  );
}
function lateral(s: number) {
  const a = frequency * s;
  return (
    -(
      (0.205 / 4) * Math.cos(4 * a) +
      (0.127 / 7) * Math.cos(7 * a + 0.5) +
      (0.068 / 3) * Math.cos(3 * a - 1.35)
    ) / frequency
  );
}
const stations = new Float64Array(period * subdivisions + 1);
for (let i = 1; i < stations.length; i++) {
  const dz = slope((i - 0.5) / subdivisions);
  stations[i] = stations[i - 1] + Math.sqrt(1 - dz * dz) / subdivisions;
}
function longitudinal(s: number) {
  const lap = Math.floor(s / period);
  const t = (s - lap * period) * subdivisions;
  const i = Math.min(stations.length - 2, Math.floor(t));
  return (
    lap * stations[stations.length - 1] +
    stations[i] +
    (stations[i + 1] - stations[i]) * (t - i)
  );
}

// +X is forward, +Z is across the road towards the tracking camera.
// Shift the origin with the bus to keep GPU coordinates precise on long trips.
export function lane(
  stationMetres: number,
  offsetMetres: number,
  originMetres: number,
) {
  const dz = slope(stationMetres);
  const dx = Math.sqrt(1 - dz * dz);
  return {
    x:
      longitudinal(stationMetres) -
      longitudinal(originMetres) -
      dz * offsetMetres,
    y: 0,
    z: lateral(stationMetres) - lateral(originMetres) + dx * offsetMetres,
    yaw: -Math.asin(dz),
  };
}

// The rear axle cuts slightly inside each bend. Aim the body along its
// tangent, then derive the front wheel angles from the actual turn radius.
function rearAxle(s: number, origin: number) {
  const change = lane(s + 0.5, 0, origin).yaw - lane(s - 0.5, 0, origin).yaw;
  return lane(s, -13 * change, origin);
}
export function coachPose(distance: number) {
  const s = distance - 2.88;
  const rear = rearAxle(s, distance);
  const prev = rearAxle(s - 0.5, distance);
  const next = rearAxle(s + 0.5, distance);
  const dx = next.x - prev.x,
    dz = next.z - prev.z;
  const speed = Math.hypot(dx, dz);
  const curvature =
    ((dz * (next.x + prev.x - 2 * rear.x) -
      dx * (next.z + prev.z - 2 * rear.z)) *
      4) /
    speed ** 3;
  return {
    x: rear.x + (2.88 * dx) / speed,
    z: rear.z + (2.88 * dz) / speed,
    yaw: -Math.atan2(dz, dx),
    curvature,
  };
}
