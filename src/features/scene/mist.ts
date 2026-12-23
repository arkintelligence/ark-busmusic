// A periodic density field gives both fog layers a continuous leftward drift.
// Generate the small texture once, then composite it at different distances.
const tileWidth = 384;
const tileHeight = 96;
let densityField: ImageData | undefined;

function smooth(value: number) {
  return value * value * (3 - 2 * value);
}

function noise(columns: number, rows: number) {
  const grid = Float32Array.from(
    { length: columns * (rows + 1) },
    () => Math.random() - 0.5,
  );
  return (u: number, v: number) => {
    const x = u * columns;
    const y = v * rows;
    const left = Math.floor(x);
    const top = Math.floor(y);
    const right = (left + 1) % columns;
    const mix = smooth(x - left);
    const row = (n: number) =>
      grid[n * columns + left] * (1 - mix) + grid[n * columns + right] * mix;
    return row(top) + (row(top + 1) - row(top)) * smooth(y - top);
  };
}

function fogDensity(context: CanvasRenderingContext2D) {
  if (densityField) return densityField;
  const pixels = context.createImageData(tileWidth, tileHeight);
  const octaves = [1, 2, 4, 8, 16].map((size) => noise(6 * size, 3 * size));
  for (let y = 0; y < tileHeight; y++) {
    const v = y / tileHeight;
    const veil = Math.sin(Math.PI * v) ** 2;
    for (let x = 0; x < tileWidth; x++) {
      let density = 0.42;
      for (let i = 0; i < octaves.length; i++)
        density += octaves[i](x / tileWidth, v) * (0.8 / 2 ** i);
      pixels.data[(y * tileWidth + x) * 4 + 3] = 255 * veil * density;
    }
  }
  densityField = pixels;
  return pixels;
}

export function createMist(
  context: CanvasRenderingContext2D,
  width: number,
  surface: number,
) {
  // Slide one continuous sampling window across three copies of a tile.
  // This allows subpixel motion without seams or whole-pixel stepping.
  const texture = document.createElement("canvas");
  texture.width = tileWidth * 3;
  texture.height = tileHeight;
  const tint = texture.getContext("2d");
  if (!tint) return () => {};
  const pixels = fogDensity(tint);
  for (let i = 0; i < 3; i++) tint.putImageData(pixels, i * tileWidth, 0);
  tint.globalCompositeOperation = "source-in";
  let lastTint = -1;
  const depth = Math.min(surface * 0.66, 340);
  const bank = (y: number, height: number, offset: number, opacity: number) => {
    const span = Math.max(height * 4, width * 0.72);
    const ratio = tileWidth / span;
    context.globalAlpha = opacity;
    context.drawImage(
      texture,
      (offset % span) * ratio,
      0,
      width * ratio,
      tileHeight,
      0,
      y - height / 2,
      width,
      height,
    );
  };
  return (time: number, strength: number, night: number) => {
    // Re-light exactly the same veil instead of generating new fog at dusk.
    const tone = Math.round(70 * night);
    if (tone !== lastTint) {
      lastTint = tone;
      const g = Math.round(241 - 45 * night);
      const b = Math.round(226 - 11 * night);
      tint.fillStyle = `rgb(${244 - tone} ${g} ${b})`;
      tint.fillRect(0, 0, texture.width, tileHeight);
    }
    const opacity = strength * (1 - 0.22 * night);
    bank(surface - depth * 0.48, depth * 1.35, time * 17, opacity * 0.48);
    bank(
      surface - depth * (0.19 + Math.sin(time * 0.26) * 0.023),
      depth * 0.48,
      time * 54 + 164,
      opacity * 0.3,
    );
    bank(surface + 5, depth * 0.2, time * 97 + 416, opacity * 0.22);
    context.globalAlpha = 1;
  };
}
