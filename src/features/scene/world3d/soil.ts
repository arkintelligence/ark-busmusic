import * as T from "three";
import { surface } from "../optics";
import { randomStream } from "../world";
import type { Exposure } from "../exposure";

// Gravel close to the camera, broad changes in soil and rows of tea on
// the hillsides. All layers use the station coordinates of the ground mesh.
function gravel() {
  const c = surface(512, 512),
    random = randomStream(1749);
  c.fillStyle = "#bab5af";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 48000; i++) {
    c.fillStyle = i % 3 ? "#49372544" : "#fff7ea8c";
    const size = 0.5 + random() ** 4 * 6;
    c.fillRect(512 * random(), 512 * random(), size, 0.5 + size * 0.65);
  }
  const map = new T.CanvasTexture(c.canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function soilVariation() {
  const random = randomStream(178);
  const dim = 256;
  const data = new Float32Array(dim * dim);
  for (let cells = 4; cells <= dim; cells *= 2) {
    const grid = Float32Array.from(
      { length: cells * cells },
      () => random() - 0.5,
    );
    const gain = 1.12 / Math.sqrt(cells);
    for (let i = 0; i < dim; i++) {
      const y = (i * cells) / dim,
        row = Math.floor(y),
        b = y - row;
      const row1 = row * cells,
        row2 = ((row + 1) % cells) * cells;
      for (let j = 0; j < dim; j++) {
        const x = (j * cells) / dim,
          col = Math.floor(x),
          next = (col + 1) % cells,
          a = x - col;
        const p = grid[row1 + col] * (1 - a) + grid[row1 + next] * a;
        const q = grid[row2 + col] * (1 - a) + grid[row2 + next] * a;
        data[i * dim + j] += gain * (p * (1 - b) + q * b);
      }
    }
  }
  const tex = new T.DataTexture(
    Uint8Array.from(data, (v) => T.MathUtils.clamp(128 + v * 250, 0, 255)),
    dim,
    dim,
    T.RedFormat,
  );
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function makeSoil() {
  const ground = new T.MeshLambertMaterial({ map: gravel() });
  const variation = soilVariation();
  const climate = { value: new T.Vector3() };
  ground.onBeforeCompile = (shader) => {
    shader.uniforms.climate = climate;
    shader.uniforms.soilMap = { value: variation };
    shader.fragmentShader =
      "uniform vec3 climate; uniform sampler2D soilMap;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec2 p=vMapUv;
      float farSide=smoothstep(2.,5.,-p.y);
      float soil=texture2D(soilMap,p*vec2(.25,.45)).r;
      float fleck=texture2D(soilMap,p*vec2(1.,1.8)).r;
      float shade=.54+.58*soil+.35*fleck;
      float shoulder=smoothstep(.7,.81,abs(p.y)+.016*fleck);
      diffuseColor.rgb*=shade*mix(.56,1.,shoulder);
      float curve=2.1*sin(p.x*1.570796+p.y*.32)+1.2*sin(p.y*3.1);
      float terraces=sin(23.*p.y+curve+2.*soil);
      vec3 leaf=mix(vec3(.29,.58,.36),vec3(.85,1.22,.38),smoothstep(-.92,.45,terraces));
      diffuseColor.rgb*=mix(vec3(1.),leaf,farSide*climate.x);
      float ridge=texture2D(soilMap,vec2(p.x,p.y*5.)*.5+vec2(.07*soil,.45*soil+.065*fleck)).r;
      vec3 shale=mix(vec3(.29,.26,.27),vec3(1.64,1.48,1.39),smoothstep(.2,.82,ridge));
      diffuseColor.rgb*=mix(vec3(1.),shale,climate.y*farSide);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.2,.84,.55)*(.76+.43*ridge),climate.z*farSide);
    `,
      );
  };
  const dust = new T.Color(0xffdb9c),
    grass = new T.Color(0x819642);
  function update(wet: number, mix: Exposure) {
    const { goa, munnar, ladakh, jaisalmer } = mix.places;
    climate.value.set(munnar, ladakh, jaisalmer);
    ground.color
      .setHex(0xaaa49d)
      .lerp(dust, jaisalmer + goa * 0.51)
      .lerp(grass, munnar + goa * 0.45)
      .multiplyScalar(1 - wet * 0.28);
  }
  return { ground, update, dispose: () => variation.dispose() };
}
