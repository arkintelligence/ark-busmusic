import * as T from "three";
import { surface } from "../optics";
import { randomStream } from "../world";

// A 24 m repeat tile. Albedo, aggregate height and the low spots that
// hold standing water are registered to the same tyre tracks.
export const roadWidth = 12.7;
export const tileLength = 24;

function asphaltMaps() {
  const width = 1536,
    height = 816;
  const random = randomStream(469);
  const paint = surface(width, height),
    relief = surface(width, height);
  const dry = paint.createImageData(width, height),
    wet = relief.createImageData(width, height);
  const tau = Math.PI * 2;
  const undulation = new Float32Array(width);
  for (let i = 0; i < width; i++)
    undulation[i] =
      Math.sin(((tau * i) / width) * 3) +
      0.39 * Math.cos(((tau * i) / width) * 11);
  for (let y = 0; y < height; y++) {
    const z = (y / height - 0.5) * roadWidth;
    const tire = Math.exp(
      -(((Math.abs(z - Math.round(z / 3.8) * 3.8) - 0.93) / 0.31) ** 2),
    );
    const kerb = T.MathUtils.smoothstep(Math.abs(z), 5.45, 6.35);
    const stripe = 3 * random() + 2 * Math.sin(z * 18) + 2 * Math.cos(z * 33);
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      const base = undulation[x];
      const pool =
        base * 0.47 +
        Math.sin(z * 3.4 + base) * 0.6 +
        Math.cos(z * 6.2 - base * 1.6) * 0.29;
      const stone = (random() + random() - 1) * 57;
      const tone = 75 + stripe + stone - tire * 13 - pool * 8;
      dry.data[index] = tone + kerb * 29;
      dry.data[index + 1] = tone + kerb * 18;
      dry.data[index + 2] = tone + (1 - kerb) * 4;
      dry.data[index + 3] = 255;
      wet.data[index] = 128 + stone * 1.9 + pool * 9;
      wet.data[index + 1] = 115 + pool * 81 + stone * 1.7 + tire * 21;
      wet.data[index + 2] = 113 + stone;
      wet.data[index + 3] = 255;
    }
  }
  paint.putImageData(dry, 0, 0);
  relief.putImageData(wet, 0, 0);
  for (let i = 0; i < 42; i++) {
    let x = random() * width,
      y = random() * height;
    paint.beginPath();
    paint.moveTo(x, y);
    for (let j = 0; j < 14; j++) {
      x += random() * 8;
      y += (random() - 0.48) * 11;
      paint.lineTo(x, y);
    }
    paint.lineWidth = 0.6 + random() * 2.3;
    paint.strokeStyle = i % 3 ? "#19161abe" : "#15131365";
    paint.stroke();
    if (i % 8 === 0) {
      paint.lineTo(x - 22, y + 22);
      paint.lineTo(x - 50, y + 15);
      paint.fillStyle = "#16141854";
      paint.fill();
    }
  }
  for (const z of [-6.02, -1.88, 1.8, 2, 6.02]) {
    const y = (z / roadWidth + 0.5) * height;
    const center = z === 1.8 || z === 2;
    const dashed = z === -1.88;
    const line = center ? 6 : 9;
    paint.fillStyle = center ? "#deb96dd6" : "#f0e5cbd9";
    for (let x = 0; x < width; x += width / 3)
      paint.fillRect(x, y - line / 2, dashed ? width / 8 : width / 3, line);
    for (let i = 0; i < 1100; i++) {
      paint.fillStyle = i % 3 ? "#3b352e66" : "#4c4c4eae";
      paint.fillRect(
        random() * width,
        y + (random() - 0.5) * (line + 3),
        1 + random() * 6,
        0.5 + random() * 2,
      );
    }
  }
  function tile(canvas: HTMLCanvasElement, color = false) {
    const map = new T.CanvasTexture(canvas);
    map.flipY = false;
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = 8;
    if (color) map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  return { map: tile(paint.canvas, true), bumpMap: tile(relief.canvas) };
}

// Render a second view through the plane of the carriageway when it is wet.
// Distort the sample in road UV space so puddles stay fixed to the asphalt.
export function makeBitumen() {
  const maps = asphaltMaps();
  const material = new T.MeshStandardMaterial({
    ...maps,
    roughness: 0.86,
    bumpScale: 0.014,
  });
  const reflection = new T.WebGLRenderTarget(1, 1);
  const uniforms = {
    reflectionMap: { value: reflection.texture },
    surfaceSize: { value: new T.Vector2(1, 1) },
    rainFilm: { value: 0 },
    seconds: { value: 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader =
      `
      uniform sampler2D reflectionMap;
      uniform vec2 surfaceSize;
      uniform float rainFilm;
      uniform float seconds;
      ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        if (rainFilm > 0.001) {
          vec2 sampleUV = gl_FragCoord.xy / surfaceSize;
          sampleUV.y = 1.0 - sampleUV.y;
          vec2 stone = texture2D(bumpMap, vMapUv).rg;
          float standing = smoothstep(0.2, 0.82, stone.g);
          float rings = sin(vMapUv.y * 630.0 + sin(vMapUv.x * 154.0 + seconds * 4.0) + seconds * 8.0);
          sampleUV += vec2(0.007,0.048) * (stone.rg - vec2(0.5)) + vec2(0.0, rings * 0.004);
          vec3 image = texture2D(reflectionMap, sampleUV).rgb;
          float grazing = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0);
          float amount = rainFilm * (0.23 + 0.53 * standing) * (0.32 + 0.68 * grazing);
          outgoingLight = mix(outgoingLight * (1.0 - 0.5 * rainFilm), image, amount);
        }
        #include <opaque_fragment>
      `,
      );
  };
  const mirror = new T.PerspectiveCamera();
  const direction = new T.Vector3();
  function resize(w: number, h: number) {
    uniforms.surfaceSize.value.set(w, h);
    reflection.setSize(Math.ceil(w * 0.47), Math.ceil(h * 0.47));
  }
  function reflect(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    ground: T.Object3D,
    wet: number,
    time: number,
  ) {
    material.roughness = 0.87 - 0.4 * wet;
    uniforms.rainFilm.value = wet;
    uniforms.seconds.value = time;
    if (wet <= 0.001) return;
    mirror.copy(camera, false);
    mirror.position.y = -camera.position.y;
    camera.getWorldDirection(direction);
    direction.y = -direction.y;
    mirror.lookAt(direction.add(mirror.position));
    mirror.projectionMatrix.elements[9] *= -1;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    ground.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(reflection);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    ground.visible = true;
  }
  return { material, resize, reflect, dispose: () => reflection.dispose() };
}
