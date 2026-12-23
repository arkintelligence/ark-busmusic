import * as T from "three";
import type { Exposure } from "../exposure";
import { wrap } from "../world";
import { batch, makeFalloff } from "./parts";
import { lane } from "./path";

// A two-metre section aligned to +X. Sweep the Z/Y profile across the
// section, including the folded returns on the back of the steel beam.
function extrusion(points: number[][], length: number) {
  const section = new T.Shape(points.map(([z, y]) => new T.Vector2(-z, y)));
  return new T.ExtrudeGeometry(section, { depth: length, bevelEnabled: false })
    .translate(0, 0, -length / 2)
    .rotateY(Math.PI / 2);
}

function kerb() {
  const blocks = batch();
  for (const side of [-1, 1]) {
    const section = extrusion(
      [
        [-0.145, -0.061],
        [0.15, -0.061],
        [0.15, 0.139],
        [0.118, 0.178],
        [-0.145, 0.178],
      ],
      0.998,
    );
    blocks.add(
      section.translate(side / 2, 0, 0),
      side > 0 ? 0x272421 : 0xd9a130,
    );
  }
  return blocks.geometry();
}

function steelBeam() {
  const beam = batch();
  const folds = [
    [-0.04, 0.412],
    [0.058, 0.47],
    [0.065, 0.514],
    [-0.022, 0.573],
    [0.065, 0.633],
    [0.058, 0.677],
    [-0.04, 0.735],
  ];
  const back = folds.map(([z, y]) => [z - 0.017, y]).reverse();
  beam.add(extrusion([...folds, ...back], 2.016), 0xa49f90);
  beam.box(0x716e65, [0, 0.344, -0.121], [0.104, 0.736, 0.097]);
  beam.box(0x524e48, [0, 0.556, -0.069], [0.139, 0.192, 0.078]);
  return beam.geometry();
}

function concrete() {
  const block = batch();
  block.add(
    extrusion(
      [
        [-0.295, 0],
        [0.095, 0],
        [0.095, 0.228],
        [0.009, 0.396],
        [-0.015, 0.663],
        [-0.047, 0.698],
        [-0.218, 0.698],
        [-0.264, 0.421],
      ],
      1.983,
    ),
    0xb6aa96,
  );
  block.box(0x6a6358, [0, 0.703, -0.14], [1.959, 0.023, 0.165]);
  return block.geometry();
}

function barrier(group: T.Group) {
  const transform = new T.Matrix4();
  const painted = new T.MeshStandardMaterial({ vertexColors: true });
  const steel = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.34,
  });
  const reflect = new T.MeshBasicMaterial({ color: 0xff9518 });
  // The trailing road stays in the shot much longer than the road ahead
  // when the camera looks down the outside of a bend.
  const behind = 55;
  const count = behind + 19;
  function row(geometry: T.BufferGeometry, material: T.Material) {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.castShadow = mesh.receiveShadow = material !== reflect;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  }
  const curb = row(kerb(), painted);
  const concreteWall = row(concrete(), painted);
  const rail = row(steelBeam(), steel);
  const markers = row(
    new T.BoxGeometry(0.135, 0.071, 0.056).translate(0, 0.62, 0.068),
    reflect,
  );
  const batches = [curb, concreteWall, rail, markers];

  return (distance: number, night: number, wet: number) => {
    painted.roughness = 0.84 - wet * 0.39;
    steel.roughness = 0.54 - wet * 0.26;
    reflect.color.setHex(0xff9718).multiplyScalar(0.81 + 0.59 * night);
    for (const batch of batches) batch.count = 0;
    const start = Math.floor(distance / 2) - behind;
    let a = lane(start * 2, -6.45, distance);
    for (let i = start; i < start + count; i++) {
      const b = lane((i + 1) * 2, -6.45, distance);
      // Adjacent sections share endpoints even on the outside of a bend,
      // where a two-metre arc on the centreline covers more than two metres.
      const dx = (b.x - a.x) * 0.5,
        dz = (b.z - a.z) * 0.5;
      const length = Math.hypot(dx, dz);
      transform.set(
        dx,
        0,
        -dz / length,
        a.x + dx,
        0,
        1,
        0,
        0,
        dz,
        0,
        dx / length,
        a.z + dz,
        0,
        0,
        0,
        1,
      );
      curb.setMatrixAt(curb.count++, transform);
      const section = wrap(i, 80);
      const edge =
        section < 37 || section > 65
          ? rail
          : section < 54
            ? concreteWall
            : null;
      if (edge) {
        edge.setMatrixAt(edge.count++, transform);
        if (i % 3 === 0) markers.setMatrixAt(markers.count++, transform);
      }
      a = b;
    }
    for (const batch of batches) batch.instanceMatrix.needsUpdate = true;
  };
}

function post() {
  const parts = batch();
  const zinc = 0x958c7c;
  parts.add(
    new T.CylinderGeometry(0.131, 0.161, 0.72, 10).translate(0, 0.326, 0),
    0x494438,
  );
  for (const y of [0.209, 0.501]) {
    parts.add(
      new T.CylinderGeometry(0.154, 0.161, 0.139, 10).translate(0, y, 0),
      0xe3a532,
    );
  }
  parts.add(
    new T.CylinderGeometry(0.053, 0.107, 4.782, 10).translate(0, 3.036, 0),
    zinc,
  );
  parts.box(0x5c584b, [0, 1.104, 0.082], [0.125, 0.354, 0.058], 0.022);
  parts.add(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        new T.Vector3(0, 5.392, 0),
        new T.Vector3(0, 5.92, 0.116),
        new T.Vector3(0, 6.213, 0.477),
        new T.Vector3(0, 6.323, 1.592),
      ]),
      10,
      0.053,
      8,
    ),
    zinc,
  );
  parts.box(0x554d43, [0, 6.307, 1.781], [0.356, 0.16, 0.786], 0.076);
  parts.box(zinc, [0, 6.356, 1.781], [0.312, 0.115, 0.739], 0.054);
  return parts.geometry();
}

function presence(index: number, mix: Exposure) {
  return mix.places.bombay + (index % 2 === 0 ? mix.places.goa : 0);
}

// The halo, glass bowl and the renderer's pool of light share one dimmer.
export function fixtureLight(index: number, night: number, mix: Exposure) {
  return (
    presence(index, mix) *
    T.MathUtils.smoothstep(night + 0.17 * mix.mist, 0.16, 0.54)
  );
}

function sodiumLamps(group: T.Group) {
  const shaft = post();
  const lens = new T.SphereGeometry(1, 12, 8)
    .scale(0.146, 0.084, 0.327)
    .translate(0, 6.212, 1.8);
  const halo = new T.PlaneGeometry(2.42, 2.11).translate(0, 6.2, 2.036);
  const map = makeFalloff();
  // One set for the even stations shared by the coast and city, one for
  // the more closely spaced city lights. Both fade with their landscape.
  const rows = [0, 1].map((parity) => {
    const pole = new T.InstancedMesh(
      shaft,
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.27,
        transparent: true,
      }),
      3,
    );
    const bowl = new T.InstancedMesh(
      lens,
      new T.MeshBasicMaterial({ transparent: true }),
      3,
    );
    const bloom = new T.InstancedMesh(
      halo,
      new T.MeshBasicMaterial({
        color: 0xffab4a,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        map,
      }),
      3,
    );
    pole.receiveShadow = true;
    const meshes = [pole, bowl, bloom];
    for (const mesh of meshes) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);
    }
    return { parity, pole, bowl, bloom, meshes };
  });
  const pose = new T.Matrix4();
  return (distance: number, night: number, wet: number, mix: Exposure) => {
    for (const { parity, pole, bowl, bloom, meshes } of rows) {
      const amount = presence(parity, mix);
      const power = fixtureLight(parity, night, mix);
      pole.visible = bowl.visible = amount > 0.003;
      bloom.visible = power > 0.004;
      if (!pole.visible) continue;
      pole.castShadow = amount > 0.49;
      pole.material.opacity = bowl.material.opacity = amount;
      pole.material.roughness = 0.53 - 0.21 * wet;
      bowl.material.color.setRGB(
        0.59 + power * 1.8,
        0.51 + power * 0.65,
        0.39 + power * 0.05,
      );
      bloom.material.opacity = power * (0.28 + 0.11 * mix.mist);
      const centre = Math.floor((distance - 14 - 32 * parity) / 64);
      for (let j = 0; j < 3; j++) {
        const index = 2 * (centre + j - 1) + parity;
        const p = lane(index * 32 + 14, -6.9, distance);
        pose.makeRotationY(p.yaw).setPosition(p.x, p.y, p.z);
        for (const mesh of meshes) mesh.setMatrixAt(j, pose);
      }
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

export function makeFixtures() {
  const group = new T.Group();
  group.name = "Roadside fixtures";
  const edge = barrier(group),
    lights = sodiumLamps(group);
  function update(
    _time: number,
    distance: number,
    night: number,
    wet: number,
    mix: Exposure,
  ) {
    edge(distance, night, wet);
    lights(distance, night, wet, mix);
  }
  return { group, update };
}
