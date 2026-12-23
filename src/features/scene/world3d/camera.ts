import * as T from "three";
import { lane } from "./path";

// Track the coach with a small look-ahead into the bend. Offset the lens
// instead of rotating it to meet the responsive player layout. This keeps
// the horizon level and lets the coach turn without drifting into the dock.
export function makeTrackingShot(
  canvas: HTMLCanvasElement,
  anchor: HTMLImageElement,
) {
  const camera = new T.PerspectiveCamera(45, 1, 0.25, 500);
  const point = new T.Vector3();
  let width = 1,
    height = 1,
    center = 0,
    baseline = 0,
    scale = 1;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const coach = anchor.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    center = coach.left - rect.left + coach.width / 2;
    baseline = coach.bottom - rect.top;
    scale = coach.width / 1000;
    camera.aspect = width / height;
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      1.8,
      Math.sqrt(2240000 / (width * height)),
    );
    return { w: Math.round(width * dpr), h: Math.round(height * dpr) };
  }
  function update(time: number, distance: number, coach: T.Group) {
    const lead = lane(distance + 7.8, 0, distance).yaw;
    const yaw =
      0.58 +
      coach.rotation.y * 0.32 +
      lead * 0.39 +
      0.218 * Math.sin(time * 0.146) +
      0.061 * Math.sin(time * 0.353);
    const radius = 27.5 + 2.7 * Math.sin(time * 0.127);
    const eye =
      4.05 +
      0.62 * Math.sin(time * 0.194 + 0.42) +
      0.18 * Math.cos(time * 0.32);
    const focal = radius * scale * 97;
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(height / (2 * focal)));
    camera.position.set(Math.sin(yaw) * radius, eye, Math.cos(yaw) * radius);
    camera.lookAt(0, 1.82, 0);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    coach.updateMatrix();
    const left = point
      .set(-5.47, 1.8, 1.24)
      .applyMatrix4(coach.matrix)
      .project(camera).x;
    const right = point
      .set(5.55, 1.8, -1.24)
      .applyMatrix4(coach.matrix)
      .project(camera).x;
    const front = point
      .set(3.34, 0, 1.06)
      .applyMatrix4(coach.matrix)
      .project(camera).y;
    const rear = point
      .set(-2.88, 0, 1.06)
      .applyMatrix4(coach.matrix)
      .project(camera).y;
    const drift =
      scale * (9 * Math.sin(time * 0.46) + 3 * Math.sin(time * 1.11));
    const lens = camera.projectionMatrix;
    lens.elements[8] =
      (left + right) * 0.5 - ((2 * (center + drift)) / width - 1);
    lens.elements[9] = (front + rear) * 0.5 - (1 - (2 * baseline) / height);
    camera.projectionMatrixInverse.copy(lens).invert();
  }
  function project(p: T.Vector3, parent: T.Object3D) {
    p.applyMatrix4(parent.matrixWorld).project(camera);
    p.x = (((p.x + 1) * width) / 2 - center) / scale;
    p.y = (((1 - p.y) * height) / 2 - baseline) / scale;
  }
  return { camera, resize, update, project };
}
