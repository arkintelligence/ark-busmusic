import * as T from "three";
import type { Exposure } from "../exposure";

// The skyline sits at optical infinity. Only the sky and distant silhouettes
// use the journey photographs. The visible road, banks and shore are meshes.
function landscape(image: HTMLImageElement) {
  const texture = new T.Texture(image);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.MirroredRepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export function makeSky(root: HTMLElement, scene: T.Scene) {
  const pictures = Array.from(
    root.querySelectorAll<HTMLImageElement>(".scenery-plates img"),
    landscape,
  );
  const clouds = landscape(
    root.querySelector<HTMLImageElement>(".cloud-source")!,
  );
  const fog = new T.FogExp2(0x8da3bf, 0.005);
  scene.fog = fog;
  const uniforms = {
    images: { value: pictures },
    weights: { value: [] as number[] },
    cloudLayer: { value: clouds },
    distanceKm: { value: 0 },
    clock: { value: 0 },
    night: { value: 0 },
    haze: { value: 0 },
    sunrise: { value: 0 },
    sunset: { value: 0 },
    overcast: { value: 0 },
    fogTint: { value: fog.color },
  };
  // Constant sampler indices work on mobile WebGL2 drivers. Skip inactive
  // textures so a settled location needs just one image and the cloud layer.
  const horizon = [
    0.307, 0.243, 0.34, 0.34, 0.31, 0.31, 0.194, 0.194, 0.29, 0.29,
  ];
  const samples = pictures
    .map(
      (_, i) => `
    if(weights[${i}]>0.0001) {
      vec2 uv = vec2(u, altitude + ${horizon[i]});
      vec3 view = textureLod(images[${i}],uv,0.).rgb;
      if(u<.09) view=mix(textureLod(images[${i}],uv+vec2(.91,0.),0.).rgb,view,smoothstep(0.,.09,u));
      color += weights[${i}]*view;
    }`,
    )
    .join("\n");
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position,1.);
      }
    `,
    fragmentShader: `
      varying vec3 ray;
      uniform sampler2D images[${pictures.length}], cloudLayer;
      uniform float weights[${pictures.length}], distanceKm, clock, night, sunrise, sunset, haze, overcast;
      uniform vec3 fogTint;
      void main(){
        vec3 r = normalize(ray);
        float azimuth = atan(r.x,-r.z);
        float u = fract(.92 + azimuth*.954 + distanceKm*.32)*.91;
        float coast = weights[6]+weights[7];
        float plateau = weights[8]+weights[9];
        float altitude = asin(r.y)*(1.62+.31*coast+.23*plateau);
        #ifdef COAST
          vec2 wave = ray.xz + cameraPosition.xz + vec2(distanceKm * 1000.,0.);
          float ripple = sin(wave.y*7.1 + sin(wave.x*1.725+clock) + clock*2.);
          ripple += .57 * sin(wave.y*16.2 - wave.x*.63 - clock*3.2);
          float surf = 1.-smoothstep(75.,190.,length(ray));
          altitude += .008*ripple*surf;
          u += .0014*surf*ripple;
        #endif
        vec3 color=vec3(0.);
        ${samples}
        float horizon = 1.-smoothstep(.0,.47,abs(altitude));
        vec3 highSky = mix(vec3(.082,.25,.51),vec3(.002,.003,.016),night);
        color = mix(color, highSky, smoothstep(.47,.78,altitude));
        vec4 cloud=texture2D(cloudLayer,vec2(.51+azimuth*.62+clock*.006, altitude*1.55-.035));
        float cloudAlpha=cloud.a*smoothstep(.03,.24,altitude)*(1.-smoothstep(.57,.81,altitude));
        color=mix(color,cloud.rgb*(1.-.92*night)*(.88-.47*overcast),cloudAlpha*(.23+overcast*.55));
        float twilight=sunrise+sunset;
        vec3 warm=mix(vec3(1.,.49,.28),vec3(.96,.25,.125),sunset);
        color *= mix(vec3(1.),vec3(.99,.61,.58),twilight);
        color += warm*horizon*horizon*twilight*.27;
        color = mix(color, vec3(.036,.042,.14),twilight*.53*smoothstep(.08,.45,altitude));
        float sun = distance(r,normalize(vec3(-.076+.11*sin(clock*.014),.225-.131*twilight+.035*cos(clock*.018),-1.)));
        float moon = distance(r,normalize(vec3(-1.05+.19*sin(clock*.018),.243+.049*cos(clock*.014),-1.)));
        float clear = (1.-overcast*.93)*smoothstep(.04,.18,altitude);
        clear *= 1.-(coast+plateau)*(1.-smoothstep(.29,.49,altitude));
        color+=clear*(1.-night)*vec3(1.,.77,.42)*(1.16*(1.-smoothstep(.017,.019,sun))+.38*exp(-11.*sun));
        color+=clear*night*vec3(.65,.77,1.)*(1.-smoothstep(.014,.0155,moon)+.089*exp(-27.*moon));
        color=mix(color,vec3(dot(color,vec3(.2126,.7152,.0722)))*vec3(.61,.75,.94),overcast*.78);
        color=mix(color,fogTint,haze*(.23+.41*horizon));
        #ifdef COAST
          color *= 1. + ripple * surf * .125;
          color += pow(max(ripple,0.)*.64,6.)*surf*mix(vec3(.14,.154,.125),vec3(.028,.017,.008),night);
        #endif
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(420, 32, 18), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 9;
  scene.add(mesh);
  const blue = new T.Color(0x1c243f),
    orange = new T.Color(0xefaf83);
  function update(time: number, distance: number, mix: Exposure) {
    const cloud = mix.storm + mix.rain * 0.62 + mix.mist * 0.55;
    const haze = mix.storm * 0.69 + mix.rain * 0.33 + mix.mist;
    const twilight = mix.dawn + mix.dusk;
    const night = Math.max(0, mix.night - 0.32 * mix.dawn - 0.44 * mix.dusk);
    fog.color
      .setHex(0xb6c8d7)
      .lerp(orange, twilight * 0.84)
      .lerp(blue, night)
      .multiplyScalar(1 - 0.58 * cloud);
    fog.density = 0.004 + 0.009 * haze + 0.0023 * mix.mist;
    uniforms.weights.value = mix.views;
    uniforms.clock.value = time;
    uniforms.distanceKm.value = distance / 1000;
    uniforms.night.value = night;
    uniforms.sunrise.value = mix.dawn;
    uniforms.sunset.value = mix.dusk;
    uniforms.haze.value = haze;
    uniforms.overcast.value = cloud;
  }
  // Continue the exact same projected sky into the bay. At the far
  // edge the wave distortion goes to zero, so the horizon has no seam.
  function makeWater() {
    const waves = new T.ShaderMaterial({
      uniforms,
      defines: { COAST: 1 },
      fragmentShader: material.fragmentShader,
      vertexShader: `
        varying vec3 ray;
        uniform float clock, distanceKm;
        void main(){
          vec3 p = (modelMatrix*vec4(position,1.)).xyz;
          float x=p.x+distanceKm*1000.;
          p.y+=.09*sin(x*.32+p.z*.8+clock*1.9)+.052*sin(x*.36-p.z*1.21-clock*1.4);
          ray=p-cameraPosition;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }
      `,
    });
    const water = new T.Mesh(
      new T.PlaneGeometry(540, 235, 125, 72).rotateX(-Math.PI / 2),
      waves,
    );
    water.position.set(0, -0.88, -130);
    return water;
  }
  return {
    makeWater,
    update,
    dispose() {
      for (const picture of pictures) picture.dispose();
      clouds.dispose();
    },
  };
}
