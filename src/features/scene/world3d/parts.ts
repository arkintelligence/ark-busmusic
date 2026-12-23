import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];

// Bake the paint colours and rigid trim into one draw for each finish.
export function batch() {
  const parts: T.BufferGeometry[] = [];
  function add(geo: T.BufferGeometry, tint: number) {
    const geometry = geo.index ? geo.toNonIndexed() : geo;
    const count = geometry.getAttribute("position").count;
    const colors = new Float32Array(count * 3);
    const color = new T.Color(tint);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  function box(tint: number, at: Point, size: Point, radius = 0) {
    const part = radius
      ? new RoundedBoxGeometry(...size, 1, radius)
      : new T.BoxGeometry(...size);
    add(part.translate(...at), tint);
  }
  function rod(tint: number, start: Point, end: Point, radius: number) {
    const a = new T.Vector3(...start);
    const b = new T.Vector3(...end);
    const length = a.distanceTo(b);
    const rotation = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.sub(a).normalize(),
    );
    const middle = a.addScaledVector(b, length / 2);
    add(
      new T.CylinderGeometry(radius, radius, length, 8)
        .applyQuaternion(rotation)
        .translate(middle.x, middle.y, middle.z),
      tint,
    );
  }
  return { add, box, rod, geometry: () => mergeGeometries(parts) };
}

export type Batch = ReturnType<typeof batch>;

// A single soft falloff serves the underbody occlusion and the lamp scatter.
export function makeFalloff() {
  const pixels = new Uint8Array(64 * 64 * 4).fill(255);
  for (let j = 0; j < 64; j++) {
    for (let i = 0; i < 64; i++) {
      const d = Math.hypot(i - 31.5, j - 31.5) / 31.5;
      pixels[(j * 64 + i) * 4 + 3] = Math.round(
        255 * Math.max(0, 1 - d * d) ** 2,
      );
    }
  }
  const tex = new T.DataTexture(pixels, 64, 64);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
