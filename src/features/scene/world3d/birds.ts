import * as T from "three";
import type { Exposure } from "../exposure";
import { randomStream, wrap } from "../world";

// Two loose flights pass at different points along the route. A single
// dynamic buffer carries all bodies, tails and articulated wings.
export function makeBirds() {
  const random = randomStream(425);
  const flock = Array.from({ length: 7 }, (_, i) => ({
    second: i >= 4,
    spacing: (i % 4) * 4.3 + random(),
    lift: 10.7 + random() * 2.55,
    depth: random() * 7 - 3.5,
    size: 0.78 + random() * 0.22,
    phase: random() * Math.PI * 2,
  }));
  const geometry = new T.BufferGeometry();
  const vertices = 17;
  const position = new T.BufferAttribute(
    new Float32Array(flock.length * vertices * 3),
    3,
  );
  position.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", position);
  const faces: number[] = [];
  for (let i = 0; i < flock.length; i++) {
    const base = i * vertices;
    const body = [
      0, 1, 3, 0, 4, 1, 0, 3, 2, 0, 2, 4, 1, 5, 3, 1, 4, 6, 2, 3, 5, 2, 6, 4, 2,
      5, 6,
    ];
    for (const index of body) faces.push(base + index);
    // Shoulder, elbow and tip, with the same topology on both sides.
    for (const root of [base + 7, base + 12]) {
      for (const index of [0, 1, 2, 1, 3, 2, 2, 3, 4]) faces.push(root + index);
    }
  }
  geometry.setIndex(faces);
  const material = new T.MeshLambertMaterial({
    color: 0x382f2b,
    side: T.DoubleSide,
    flatShading: true,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
  });
  const birds = new T.Mesh(geometry, material);
  birds.frustumCulled = false;
  birds.renderOrder = -3;
  const group = new T.Group();
  group.add(birds);

  const pose = new T.Matrix4(),
    point = new T.Vector3(),
    rotation = new T.Euler();
  let cursor = 0;
  function vertex(x: number, y: number, z: number) {
    point.set(x, y, z).applyMatrix4(pose);
    position.setXYZ(cursor++, point.x, point.y, point.z);
  }

  function update(
    time: number,
    distance: number,
    night: number,
    wet: number,
    mix: Exposure,
  ) {
    const daylight = 1 - T.MathUtils.smoothstep(night, 0.15, 0.83);
    material.opacity =
      0.91 *
      daylight *
      (1 - 0.62 * mix.mist) *
      Math.max(0, 1 - 0.82 * wet - 0.35 * mix.storm);
    group.visible = material.opacity > 0.01;
    if (!group.visible) return;
    cursor = 0;
    for (const bird of flock) {
      // The heading follows the tangent of the flight path. The birds
      // roll into the bend, then straighten at the point of fastest travel.
      const progress = distance + 4.6 * time;
      const x =
        240 - wrap(progress + (bird.second ? 17 : 251), 480) + bird.spacing;
      const turn = 0.58 * time + (bird.second ? 2.4 : 0) - bird.spacing * 0.042;
      const z = -65 + bird.depth + 9.2 * Math.sin(turn);
      const y =
        bird.lift +
        1.04 * Math.sin(turn + 0.51) +
        0.25 * Math.cos(time + bird.phase);
      const yaw = Math.atan2(-4.6, 5.336 * Math.cos(turn));
      rotation.set(0.06 * Math.cos(turn), yaw, 0.31 * Math.sin(turn), "YXZ");
      pose
        .makeRotationFromEuler(rotation)
        .scale(point.setScalar(bird.size))
        .setPosition(x, y, z);
      vertex(0, 0.025, 0.24);
      vertex(0, -0.066, 0.03);
      vertex(0, 0.055, 0.02);
      vertex(-0.066, 0, 0.025);
      vertex(0.066, 0, 0.025);
      vertex(-0.098, 0.007, -0.28);
      vertex(0.098, 0.007, -0.28);

      // Alternate active wingbeats and longer glides. Delay the wrist
      // behind the shoulder and keep the lengths of both segments fixed.
      const beat = time * 13.2 + bird.phase;
      const effort = T.MathUtils.smoothstep(
        Math.sin(time * 1.58 + bird.phase),
        0.1,
        0.88,
      );
      const upper = 0.32 + 0.59 * effort * Math.sin(beat);
      const outer = -0.15 + 0.79 * effort * Math.sin(beat - 0.83);
      const elbow = 0.034 + 0.31 * Math.cos(upper),
        height = 0.31 * Math.sin(upper);
      for (const side of [-1, 1]) {
        vertex(side * 0.034, 0, 0.09);
        vertex(side * 0.034, 0, -0.13);
        vertex(side * elbow, height, 0.103);
        vertex(side * elbow, height - 0.018, -0.062);
        vertex(
          side * (elbow + 0.34 * Math.cos(outer)),
          height + 0.34 * Math.sin(outer),
          -0.085,
        );
      }
    }
    position.needsUpdate = true;
  }
  return { group, update };
}
