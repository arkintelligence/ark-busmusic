import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { brand } from "../../../shared/brand.ts";
import { surface } from "../optics.ts";

const rake = -Math.atan2(0.405, 1.18);
const chrome = 0xe0d9c9;
const rubber = 0x181719;

// Each face has a radius independent of its thickness, as on a pressed panel.
function panel(width: number, height: number, depth: number, radius: number) {
  const a = width / 2,
    b = height / 2;
  const outline = new THREE.Shape();
  outline.moveTo(-a + radius, -b);
  outline.lineTo(a - radius, -b);
  outline.quadraticCurveTo(a, -b, a, -b + radius);
  outline.lineTo(a, b - radius);
  outline.quadraticCurveTo(a, b, a - radius, b);
  outline.lineTo(-a + radius, b);
  outline.quadraticCurveTo(-a, b, -a, b - radius);
  outline.lineTo(-a, -b + radius);
  outline.quadraticCurveTo(-a, -b, -a + radius, -b);
  return new THREE.ExtrudeGeometry(outline, {
    depth,
    curveSegments: 4,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
  }).translate(0, 0, -depth / 2);
}

// One physical bumper curls back around both corners. The thin rubber strip
// follows the same sweep, including the end returns along the side panels.
function bumper(height: number, trim: boolean) {
  const w = trim ? 1.274 : 1.252;
  const footprint = new THREE.Shape();
  footprint.moveTo(-w, 0.25);
  footprint.lineTo(-w, 0);
  footprint.quadraticCurveTo(-w, -0.17, -1.06, -0.17);
  footprint.lineTo(1.06, -0.17);
  footprint.quadraticCurveTo(w, -0.17, w, 0);
  footprint.lineTo(w, 0.25);
  footprint.lineTo(1.197, 0.25);
  footprint.lineTo(1.197, 0.005);
  footprint.lineTo(-1.197, 0.005);
  footprint.lineTo(-1.197, 0.25);
  footprint.closePath();
  const bevel = trim ? 0.005 : 0.02;
  return new THREE.ExtrudeGeometry(footprint, {
    depth: height,
    curveSegments: 7,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, -height / 2, 0);
}

function texture(ctx: CanvasRenderingContext2D) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A backlit destination roll above, an unlit painted number plate below.
function signs() {
  const ctx = surface(1024, 256);
  for (const [i, text] of [
    brand.name.toUpperCase(),
    "GJ 03 T 1994",
  ].entries()) {
    const top = i * 128;
    ctx.fillStyle = i ? "#ffb517" : "#140f0a";
    ctx.fillRect(0, top, 1024, 128);
    ctx.strokeStyle = i ? "#231810" : "#cb8536";
    ctx.lineWidth = 5;
    ctx.strokeRect(8, top + 8, 1008, 112);
    ctx.textAlign = "center";
    ctx.fillStyle = i ? "#171313" : "#ffca65";
    ctx.font = "bold 104px Arial, sans-serif";
    ctx.fillText(text, 512, top + 101, 960);
  }
  return texture(ctx);
}

function sign(width: number, height: number, upper: boolean) {
  const face = new THREE.PlaneGeometry(width, height);
  const uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setY(i, (uv.getY(i) + Number(upper)) / 2);
  return face;
}

function screenPanel(geometry: THREE.BufferGeometry, x: number, lift: number) {
  return geometry
    .translate(x, 0.622, lift)
    .rotateX(rake)
    .translate(0, 1.88, 5.45);
}

// Dark interior detail under the live sky reflections. Both leaves of glass
// share a single continuous dashboard, with the steering wheel on the right
// of the vehicle (left when looking at its front).
function cabinLight() {
  const ctx = surface(512, 256);
  const light = ctx.createLinearGradient(0, 0, 0, 256);
  light.addColorStop(0, "#181716");
  light.addColorStop(0.22, "#3a3833");
  light.addColorStop(0.65, "#45535a");
  light.addColorStop(1, "#151312");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 512, 256);
  for (const x of [34, 159, 293, 418]) {
    ctx.fillStyle = "#211b1ada";
    ctx.beginPath();
    ctx.roundRect(x, 138, 72, 109, 18);
    ctx.fill();
    ctx.fillStyle = "#7b6354";
    ctx.fillRect(x + 8, 137, 56, 4);
  }
  ctx.strokeStyle = "#151313";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(127, 214, 63, 31, -0.08, 0, 2 * Math.PI);
  ctx.moveTo(66, 218);
  ctx.lineTo(129, 229);
  ctx.lineTo(188, 209);
  ctx.stroke();
  ctx.fillStyle = "#100f0f";
  ctx.fillRect(0, 223, 512, 33);
  ctx.fillStyle = "#974b36";
  ctx.fillRect(0, 0, 512, 13);
  return texture(ctx);
}

function windshield(center: number) {
  const pane = panel(1.053, 1.086, 0.01, 0.093);
  const { position, uv } = pane.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(
      i,
      0.5 + (center + position.getX(i)) / 2.23,
      0.5 + position.getY(i) / 1.1,
    );
  }
  return screenPanel(pane, center, 0.044);
}

// A blade pivots in its own windscreen plane. The offset from the rubber
// edge to the raised metal arm gives the blade a contact shadow.
function makeWiper() {
  const arm = new THREE.BoxGeometry(0.019, 0.52, 0.018).translate(
    0,
    0.26,
    0.02,
  );
  const blade = new THREE.BoxGeometry(0.034, 0.55, 0.02).translate(0, 0.56, 0);
  const motor = new THREE.CylinderGeometry(0.031, 0.031, 0.05, 12).rotateX(
    Math.PI / 2,
  );
  const wiper = new THREE.Mesh(
    mergeGeometries([arm, blade, motor]),
    new THREE.MeshStandardMaterial({
      color: 0x17171a,
      metalness: 0.28,
      roughness: 0.52,
    }),
  );
  wiper.name = "Wiper arm and blade";
  wiper.castShadow = true;
  return wiper;
}

export function makeNose() {
  // Assemble head-on in XY so longitudinal offsets are measured along Z.
  // Rotate the finished assembly to follow the bus's positive X axis.
  const group = new THREE.Group();
  group.name = "Front coachwork";
  group.rotation.y = Math.PI / 2;
  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.69,
    roughness: 0.31,
  });
  const painted = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.67,
  });
  const lens = new THREE.MeshStandardMaterial({
    color: 0xa49984,
    metalness: 0.52,
    roughness: 0.24,
    emissive: 0xffdfa3,
  });
  const marker = new THREE.MeshStandardMaterial({
    color: 0xf87c15,
    emissive: 0xff6b09,
    roughness: 0.28,
  });
  const interior = cabinLight();
  const glass = new THREE.MeshStandardMaterial({
    map: interior,
    roughness: 0.19,
    metalness: 0.42,
    emissive: 0xffbe8e,
    emissiveMap: interior,
    envMapIntensity: 0.44,
  });
  const roll = signs();
  const signboard = new THREE.MeshStandardMaterial({
    map: roll,
    emissiveMap: roll,
    emissive: 0xffc674,
  });
  const plate = new THREE.MeshStandardMaterial({ map: roll, roughness: 0.5 });

  // Merge inflexible parts by finish. The articulated blades stay separate.
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function fit(
    material: THREE.Material,
    color: number,
    geometry: THREE.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.translate(x, y, z);
    if (material.vertexColors) {
      const tint = new THREE.Color(color);
      const rgb = new Float32Array(part.attributes.position.count * 3);
      for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
      part.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
    }
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material)!.push(part);
  }

  fit(metal, chrome, bumper(0.177, false), 0, 0.565, 5.43);
  fit(painted, rubber, bumper(0.038, true), 0, 0.583, 5.465);
  fit(painted, rubber, panel(0.63, 0.176, 0.03, 0.019), 0, 0.575, 5.65);
  fit(plate, 0, sign(0.605, 0.153, false), 0, 0.575, 5.67);

  // Dark radiator fins sit behind the brighter lips of the grille.
  fit(metal, chrome, panel(1.13, 0.75, 0.052, 0.105), 0, 1.136, 5.464);
  fit(painted, 0x101011, panel(1.062, 0.682, 0.029, 0.082), 0, 1.136, 5.486);
  for (let i = -7; i <= 7; i++) {
    fit(
      metal,
      0x514e4c,
      new THREE.BoxGeometry(0.014, 0.605, 0.018),
      i * 0.068,
      1.136,
      5.502,
    );
  }
  for (let i = -4; i <= 4; i++) {
    const slat = new THREE.BoxGeometry(1.015 - 0.003 * i * i, 0.022, 0.046);
    fit(metal, chrome, slat.rotateX(0.22), 0, 1.136 + i * 0.072, 5.526);
  }
  fit(metal, chrome, panel(2.39, 0.055, 0.042, 0.015), 0, 1.792, 5.46);
  fit(
    painted,
    0xc03523,
    new THREE.BoxGeometry(2.36, 0.03, 0.015),
    0,
    1.744,
    5.461,
  );
  fit(
    metal,
    0xe4aa53,
    new THREE.BoxGeometry(2.36, 0.017, 0.015),
    0,
    1.719,
    5.461,
  );

  fit(metal, chrome, panel(1.805, 0.266, 0.113, 0.058), 0, 3.198, 5.076);
  fit(painted, rubber, panel(1.768, 0.241, 0.04, 0.033), 0, 3.198, 5.126);
  fit(signboard, 0, sign(1.716, 0.206, true), 0, 3.198, 5.151);
  const blades = [makeWiper()];
  blades.push(blades[0].clone());
  for (const side of [-1, 1]) {
    const center = side * 0.584;
    // Two successive raised frames leave a slim chrome lip outside the seal.
    fit(
      metal,
      chrome,
      screenPanel(panel(1.148, 1.179, 0.025, 0.132), center, 0.014),
    );
    fit(
      painted,
      rubber,
      screenPanel(panel(1.117, 1.147, 0.023, 0.114), center, 0.032),
    );
    fit(glass, 0, windshield(center));
    const pivot = new THREE.Group();
    pivot.rotation.x = rake;
    pivot.position.set(0, 1.88, 5.45);
    const blade = blades[side < 0 ? 0 : 1];
    blade.position.set(center - 0.317, 0.133, 0.064);
    pivot.add(blade);
    group.add(pivot);

    const x = side * 0.91;
    fit(painted, rubber, panel(0.485, 0.396, 0.042, 0.088), x, 0.933, 5.457);
    fit(
      metal,
      chrome,
      new THREE.TorusGeometry(0.155, 0.024, 8, 32),
      x,
      0.916,
      5.498,
    );
    fit(
      lens,
      0,
      new THREE.SphereGeometry(0.138, 24, 16).scale(1, 1, 0.26),
      x,
      0.916,
      5.491,
    );
    for (const y of [1.284, 3.194]) {
      const top = y > 3;
      const z = top ? 5.065 : 5.467;
      const offset = side * (top ? 1.048 : 1.01);
      fit(metal, chrome, panel(0.242, 0.135, 0.057, 0.044), offset, y, z);
      fit(marker, 0, panel(0.197, 0.095, 0.042, 0.032), offset, y, z + 0.041);
    }
    for (const p of [0.49, 1.04]) {
      fit(
        metal,
        0x867970,
        new THREE.CylinderGeometry(0.019, 0.019, 0.024, 6).rotateX(Math.PI / 2),
        side * p,
        0.52,
        5.626,
      );
    }
    // Bent stalks mount above the quarter lights and clear both garlands.
    const stalk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.19, 2.896, 5.078),
      new THREE.Vector3(side * 1.399, 2.933, 5.206),
      new THREE.Vector3(side * 1.48, 2.925, 5.31),
      new THREE.Vector3(side * 1.502, 2.74, 5.323),
    ]);
    fit(metal, 0x625a51, new THREE.TubeGeometry(stalk, 14, 0.022, 8));
    fit(
      painted,
      0x252324,
      new RoundedBoxGeometry(0.194, 0.427, 0.115, 2, 0.05).rotateY(
        -side * 0.23,
      ),
      side * 1.502,
      2.587,
      5.323,
    );
    fit(
      metal,
      0x827e75,
      new RoundedBoxGeometry(0.179, 0.406, 0.018, 1, 0.008).rotateY(
        -side * 0.23,
      ),
      side * 1.518,
      2.587,
      5.266,
    );

    // Short strands of marigolds run down each A pillar.
    for (let i = 0; i < 29; i++) {
      const t = i / 28;
      const y = 3.062 - 1.688 * t;
      const z = 5.45 - (0.405 * Math.max(0, y - 1.88)) / 1.18;
      const petal = new THREE.IcosahedronGeometry(
        0.04 + 0.006 * Math.sin(i * 7),
        0,
      );
      const color = i % 8 === 0 ? 0x9d2213 : i % 3 === 0 ? 0xff7800 : 0xffb820;
      fit(
        painted,
        color,
        petal.rotateZ(i),
        side * (1.184 + 0.02 * Math.sin(t * 4)),
        y,
        z + 0.032,
      );
    }
  }
  for (const [material, parts] of batches) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = material === painted || material === metal;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return {
    group,
    update(time: number, headlights: number, night: number, wet: number) {
      lens.emissiveIntensity = 0.05 + headlights * 3.1;
      marker.emissiveIntensity = 0.22 + headlights * 1.22;
      signboard.emissiveIntensity = 0.46 + night * 0.91;
      glass.emissiveIntensity = 0.04 + night * 0.62;
      glass.roughness = 0.19 - wet * 0.1;
      metal.roughness = 0.31 - wet * 0.11;
      const sweep = THREE.MathUtils.smoothstep(wet, 0.19, 0.79);
      const swing = 0.79 * (1 - Math.cos(time * 4.75));
      for (const blade of blades) blade.rotation.z = -1.478 + sweep * swing;
    },
  };
}
