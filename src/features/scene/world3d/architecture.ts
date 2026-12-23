import * as T from "three";
import { surface } from "../optics";
import { randomStream } from "../world";

const tiles = {
  plaster: 0,
  stone: 1,
  roof: 2,
  shutters: 3,
  glass: 4,
  occupied: 5,
  lantern: 6,
  paint: 7,
};
type Finish = keyof typeof tiles;

// Shared albedo and emission atlases keep each property in a single draw call.
// The lower row has separate dark and occupied rooms so the same shutters,
// mullions and recesses occlude the light in all weather.
export function facadeMaps() {
  const color = surface(1024, 512);
  const light = surface(1024, 512);
  light.fillStyle = "#000";
  light.fillRect(0, 0, 1024, 512);
  const random = randomStream(1972);
  for (const [name, id] of Object.entries(tiles)) {
    const x = 256 * (id % 4),
      y = 256 * Math.floor(id / 4);
    for (const ctx of [color, light]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.rect(0, 0, 256, 256);
      ctx.clip();
    }
    color.fillStyle = "#fff";
    color.fillRect(0, 0, 256, 256);
    if (name === "plaster" || name === "stone") {
      if (name === "stone") {
        color.fillStyle = "#a99c8e";
        color.fillRect(0, 0, 256, 256);
        for (let row = 0; row < 18; row++) {
          for (let i = -1; i < 6; i++) {
            const tone = 213 + Math.floor(random() * 43);
            color.fillStyle = `rgb(${tone},${tone - 3},${tone - 7})`;
            color.fillRect((i + 0.5 * (row % 2)) * 43, row * 14.3, 42, 13.5);
          }
        }
      }
      const stain = color.createLinearGradient(0, 0, 0, 256);
      stain.addColorStop(0, "#3d2f2d7e");
      stain.addColorStop(0.13, "#79664e1c");
      stain.addColorStop(0.55, "#a997760e");
      stain.addColorStop(0.87, "#736b542d");
      stain.addColorStop(1, "#443829a0");
      color.fillStyle = stain;
      color.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 220; i++) {
        color.fillStyle = i % 4 ? "#62523d0c" : "#ffe8bb14";
        color.fillRect(
          random() * 256,
          i % 2 ? 0 : 256,
          random() * 9,
          i % 2 ? random() * 90 : -random() * 77,
        );
      }
      for (let i = 0; i < 6500; i++) {
        color.fillStyle = i % 2 ? "#fff6e825" : "#53463220";
        color.fillRect(
          random() * 256,
          random() * 256,
          1 + random() * 2,
          1 + random(),
        );
      }
    } else if (name === "roof" || name === "shutters") {
      const roof = name === "roof";
      const pitch = roof ? 16 : 22;
      for (let i = 0; i < 256; i += pitch) {
        const shade = color.createLinearGradient(0, i, 0, i + pitch);
        shade.addColorStop(0, "#6d584a");
        shade.addColorStop(0.27, "#ded5c8");
        shade.addColorStop(0.88, "#fff5eb");
        shade.addColorStop(1, "#80705c");
        color.fillStyle = shade;
        color.fillRect(0, i, 256, pitch);
      }
      if (roof) {
        for (let u = 0; u < 256; u += 10) {
          color.fillStyle = "#46230f59";
          color.fillRect(u, 0, 3, 256);
          color.fillStyle = "#fff1d848";
          color.fillRect(u + 3, 0, 2, 256);
        }
      }
    } else if (name === "occupied" || name === "glass") {
      const sky = color.createLinearGradient(0, 0, 40, 256);
      sky.addColorStop(0, "#1f2325");
      sky.addColorStop(0.28, "#5a707a");
      sky.addColorStop(0.72, "#293b42");
      sky.addColorStop(1, "#16171b");
      color.fillStyle = sky;
      color.fillRect(0, 0, 256, 256);
      if (name === "occupied") {
        const lamp = light.createRadialGradient(110, 90, 10, 110, 90, 193);
        lamp.addColorStop(0, "#fff6c6");
        lamp.addColorStop(0.58, "#ffbf74");
        lamp.addColorStop(1, "#bc6633");
        light.fillStyle = lamp;
        light.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 256; i += 15) {
          light.fillStyle = i > 72 && i < 151 ? "#7442221a" : "#442d225e";
          light.fillRect(i, 0, 10, 256);
        }
        light.fillStyle = "#30170989";
        light.fillRect(0, 211, 256, 45);
        light.fillRect(136, 75, 91, 181);
      }
    } else if (name === "lantern") {
      light.fillStyle = "#ffe9a9";
      light.fillRect(0, 0, 256, 256);
    }
    color.restore();
    light.restore();
  }
  function texture(ctx: CanvasRenderingContext2D) {
    const map = new T.CanvasTexture(ctx.canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 2;
    return map;
  }
  return { map: texture(color), emissiveMap: texture(light) };
}

const cube = new T.BoxGeometry();
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 16);
const cupola = new T.SphereGeometry(0.5, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2);
const gable = new T.ShapeGeometry(
  new T.Shape([
    new T.Vector2(0, 0),
    new T.Vector2(1, 0),
    new T.Vector2(0.5, 1),
  ]),
).translate(-0.5, 0, 0);

// Bake local masonry, woodwork and glass into one indexed model. Only the
// finished building moves during a drive. Dimensions are specified in metres.
export class Architecture {
  private positions: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private uvs: number[] = [];
  private indices: number[] = [];
  private vertex = new T.Vector3();
  private normal = new T.Vector3();
  private color = new T.Color();
  private rotation = new T.Euler();
  private orientation = new T.Quaternion();
  private side = 0;

  onSide(side: number, callback: () => void) {
    this.side = side;
    callback();
    this.side = 0;
  }

  private add(
    geometry: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    finish: Finish,
    pitch = 0,
    roll = 0,
  ) {
    const { position, normal, uv } = geometry.attributes;
    const offset = this.positions.length / 3;
    const tile = tiles[finish];
    const extent = finish === "paint" || finish === "lantern" ? 0 : 0.88;
    const col = tile % 4,
      row = Math.floor(tile / 4);
    const c = this.color.setHex(tint);
    const q = this.orientation.setFromEuler(
      this.rotation.set(pitch, (this.side * Math.PI) / 2, roll, "YXZ"),
    );
    for (let i = 0; i < position.count; i++) {
      const v = this.vertex
        .set(position.getX(i) * w, position.getY(i) * h, position.getZ(i) * d)
        .applyQuaternion(q);
      const n = this.normal.fromBufferAttribute(normal, i).applyQuaternion(q);
      this.positions.push(
        v.x + (this.side ? this.side * z : x),
        v.y + y,
        v.z + (this.side ? -this.side * x : z),
      );
      this.normals.push(n.x, n.y, n.z);
      const occlusion = n.y < -0.5 ? 0.48 : 1;
      this.colors.push(c.r * occlusion, c.g * occlusion, c.b * occlusion);
      // Inset each island so filtered windows never light up the trim.
      this.uvs.push(
        (col + 0.5 + extent * (uv.getX(i) - 0.5)) / 4,
        1 - (row + 0.5 - extent * (uv.getY(i) - 0.5)) / 2,
      );
    }
    for (const index of geometry.index!.array)
      this.indices.push(offset + index);
  }

  block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    finish: Finish = "paint",
    pitch = 0,
    roll = 0,
  ) {
    this.add(cube, x, y, z, w, h, d, color, finish, pitch, roll);
  }
  column(
    x: number,
    y: number,
    z: number,
    diameter: number,
    h: number,
    color: number,
  ) {
    this.add(drum, x, y, z, diameter, h, diameter, color, "paint");
  }
  dome(x: number, y: number, z: number, diameter: number, color: number) {
    this.add(cupola, x, y, z, diameter, diameter, diameter, color, "paint");
  }
  pediment(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: number,
  ) {
    this.add(gable, x, y, z, w, h, 1, color, "plaster");
  }

  build() {
    const geometry = new T.BufferGeometry();
    geometry.setIndex(this.indices);
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(this.positions, 3),
    );
    geometry.setAttribute(
      "normal",
      new T.Float32BufferAttribute(this.normals, 3),
    );
    geometry.setAttribute(
      "color",
      new T.Float32BufferAttribute(this.colors, 3),
    );
    geometry.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    geometry.computeBoundingSphere();
    return geometry;
  }
}
