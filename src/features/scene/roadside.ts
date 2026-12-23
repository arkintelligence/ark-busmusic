import { amber, bloom, lamp, surface, warm, type Context } from "./optics";
import { daylightAlpha, moonlit, vergeStrip } from "./vergeTexture";
import { mountainPass } from "./vergeLadakh";
import { randomStream, type Place } from "./world";

type PlaceWeights = Record<Place, number>;

function steel(
  ctx: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  vertical = false,
) {
  const shade = vertical
    ? ctx.createLinearGradient(x, y, x + w, y)
    : ctx.createLinearGradient(x, y, x, y + h);
  shade.addColorStop(0, "#605951");
  shade.addColorStop(0.22, "#e8dcc9");
  shade.addColorStop(0.46, "#a09b92");
  shade.addColorStop(0.75, "#464949");
  shade.addColorStop(1, "#252629");
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h);
}

function riverside(ctx: Context, width: number, spacing: number) {
  // The handrail runs behind the salt-stained stonework.
  steel(ctx, 0, -82, width, 6);
  steel(ctx, 0, -52, width, 4);
  const random = randomStream(1984);
  for (let x = 67; x < width; x += spacing) {
    ctx.save();
    ctx.translate(x, -19);
    ctx.rotate((random() - 0.5) * 0.042);
    ctx.fillStyle = "#281e17a8";
    ctx.fillRect(-41, -4, 63, 4);
    ctx.fillStyle = "#f4e8c8";
    ctx.fillRect(-16, -75, 32, 74);
    ctx.fillStyle = "#ae3d2e";
    ctx.fillRect(-16, -62, 32, 21);
    ctx.fillRect(-16, -19, 32, 18);
    ctx.fillStyle = "#38261e68";
    ctx.fillRect(-16, -75, 11, 74);
    ctx.fillRect(-16, -74, 32, 6);
    ctx.fillStyle = "#c8b79c";
    ctx.fillRect(-20, -79, 40, 6);
    ctx.fillStyle = "#fff6dc";
    ctx.fillRect(-20, -80, 40, 2);
    for (let i = 0; i < 52; i++) {
      ctx.fillStyle = i % 2 ? "#f9e9b954" : "#5b311c57";
      ctx.fillRect(random() * 28 - 16, -1 - random() * 69, 4, -random() * 9);
    }
    ctx.restore();
  }
}

const runs = {
  bombay: { spacing: 212, count: 10 },
  munnar: { spacing: 212, count: 10 },
  jaisalmer: { spacing: 470, count: 5 },
  goa: { spacing: 274, count: 9 },
  ladakh: { spacing: 420, count: 7 },
};

// Surface detail lives in world space, baked once per run of rail. Vertical
// joints, bolts, chipped paint and mineral streaks pass at the post speed.
function buildBarrier(place: Place) {
  const { spacing, count } = runs[place];
  const width = spacing * count;
  const ctx = surface(width, 100);
  const random = randomStream(1847);
  ctx.translate(0, 116);
  if (place === "bombay") {
    // Salt-stained parapet with a weathered black and ochre kerb.
    const face = ctx.createLinearGradient(0, -62, 0, -16);
    face.addColorStop(0, "#423b32");
    face.addColorStop(0.29, "#a2917b");
    face.addColorStop(0.68, "#786c60");
    face.addColorStop(1, "#423733");
    ctx.fillStyle = face;
    ctx.fillRect(0, -62, width, 46);
    ctx.fillStyle = "#cec2a7";
    ctx.fillRect(0, -63, width, 4);
    ctx.fillStyle = "#282828";
    ctx.fillRect(0, -35, width, 19);
    for (let x = 0; x < width; x += spacing) {
      ctx.fillStyle = "#c29439";
      ctx.fillRect(x, -35, 106, 17);
      ctx.fillStyle = "#322921a6";
      ctx.fillRect(x, -63, 2, 45);
      ctx.fillRect(x + 141, -48, 11, 6);
      ctx.fillStyle = "#24160d42";
      ctx.fillRect(x + 139, -42, 14, 4 + random() * 12);
      steel(ctx, x + 44, -93, 8, 32, true);
    }
    steel(ctx, 0, -94, width, 7);
    steel(ctx, 0, -78, width, 4);
  } else if (place === "munnar") {
    for (let x = 0; x < width; x += spacing) {
      steel(ctx, x + 40, -76, 14, 59, true);
      ctx.fillStyle = "#151c23aa";
      ctx.fillRect(x + 40, -66, 14, 21);
      ctx.fillStyle = "#62412877";
      ctx.fillRect(x + 40, -33 + random() * 10, 14, 17);
    }
    // A folded W-section, with overlaps every two uprights.
    steel(ctx, 0, -86, width, 14);
    steel(ctx, 0, -72, width, 13);
    for (let x = 47; x < width; x += spacing) {
      ctx.fillStyle = "#49392e";
      ctx.fillRect(x - 2, -77, 5, 4);
      ctx.fillStyle = "#dad2bd";
      ctx.fillRect(x - 2, -78, 4, 2);
      if (x % (2 * spacing) !== 47) continue;
      ctx.fillStyle = "#392411a6";
      ctx.fillRect(x + 16, -86, 2, 26);
      ctx.fillStyle = "#54321294";
      ctx.fillRect(x - 2, -74, 4, random() * 15);
      steel(ctx, x - 6, -97, 12, 13, true);
      ctx.fillStyle = "#d6691e";
      ctx.fillRect(x - 5, -95, 9, 7);
    }
  } else if (place === "goa") {
    riverside(ctx, width, spacing);
  } else if (place === "ladakh") {
    mountainPass(ctx, width, spacing);
  } else {
    // Cast concrete markers with rounded, irregular tops, buried in the verge.
    for (let x = 48; x < width; x += spacing) {
      ctx.save();
      ctx.translate(x, -24);
      ctx.rotate((random() - 0.5) * 0.09);
      ctx.beginPath();
      ctx.roundRect(-9, -64, 18, 68, 4);
      ctx.clip();
      ctx.fillStyle = "#e5d6b4";
      ctx.fill();
      ctx.fillStyle = "#292424";
      ctx.fillRect(-9, -48, 18, 19);
      ctx.fillStyle = "#de7031";
      ctx.fillRect(-7, -60, 13, 8);
      ctx.fillStyle = "#3c2c1e78";
      ctx.fillRect(4, -64, 5, 70);
      ctx.fillStyle = "#5a360f59";
      ctx.fillRect(-9, -12, 18, 14);
      ctx.restore();
      ctx.fillStyle = "#39230e90";
      ctx.fillRect(x - 22, -26, 33, 4);
    }
  }
  ctx.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 4400; i++) {
    ctx.fillStyle = i % 3 ? "#2f140a52" : "#feebc643";
    ctx.fillRect(
      random() * width,
      -97 + random() * 81,
      1 + random() * 7,
      0.6 + random() * 2.5,
    );
  }
  return vergeStrip(ctx);
}

function buildLamp() {
  const ctx = surface(224, 560);
  ctx.translate(34, 556);
  steel(ctx, -5, -428, 11, 425, true);
  steel(ctx, -10, -98, 21, 97, true);
  for (const y of [-98, -80, -32]) steel(ctx, -12, y, 25, 5);
  ctx.beginPath();
  ctx.moveTo(0, -427);
  ctx.bezierCurveTo(0, -497, 32, -509, 113, -509);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#3b3833";
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#a29987";
  ctx.stroke();
  steel(ctx, -8, -426, 16, 12, true);
  ctx.translate(134, -504);
  ctx.rotate(-0.064);
  ctx.beginPath();
  ctx.ellipse(0, 3, 35, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#b09a76";
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-42, -14, 84, 21, [16, 12, 4, 4]);
  ctx.clip();
  steel(ctx, -42, -14, 84, 21);
  return { day: ctx.canvas, night: moonlit(ctx.canvas) };
}

function buildVerge() {
  return {
    lamp: buildLamp(),
    bombay: buildBarrier("bombay"),
    munnar: buildBarrier("munnar"),
    jaisalmer: buildBarrier("jaisalmer"),
    goa: buildBarrier("goa"),
    ladakh: buildBarrier("ladakh"),
  };
}
let materials: ReturnType<typeof buildVerge> | undefined;

function streetlight(
  ctx: Context,
  fixture: ReturnType<typeof buildLamp>,
  x: number,
  dusk: number,
  amount: number,
  wet: number,
) {
  ctx.save();
  ctx.translate(x, -524);
  if (dusk < 1) {
    ctx.globalAlpha = daylightAlpha(amount, dusk);
    ctx.drawImage(fixture.day, -168, -61);
  }
  if (dusk > 0) {
    ctx.globalAlpha = dusk * amount;
    ctx.drawImage(fixture.night, -168, -61);
    const glow = amount * dusk * dusk * (3 - 2 * dusk);
    ctx.globalAlpha = glow;
    ctx.globalCompositeOperation = "lighter";
    bloom(ctx, 0, 30, 193, 195, amber, 0.36 + wet * 0.18);
    bloom(ctx, 0, 135, 89, 226, amber, 0.04 + wet * 0.15);
    lamp(ctx, 0, 0, 21, warm, 1);
    ctx.fillStyle = "#ffda93";
    ctx.beginPath();
    ctx.ellipse(0, 0, 29, 6, -0.064, 0, Math.PI * 2);
    ctx.fill();
    bloom(ctx, 0, 523, 381, 65, amber, 0.25);
    bloom(ctx, 0, 572, 76, 205, amber, wet * 0.48);
    bloom(ctx, 0, 568, 18, 143, warm, wet * 0.39);
  }
  ctx.restore();
}

const lampSpacing = 2680;
const vergeSpeed = 0.79;

export function nearestLamp(distance: number) {
  return lampSpacing / 2 - ((distance * vergeSpeed + 280) % lampSpacing);
}

export function paintVerge(
  ctx: Context,
  weights: PlaceWeights,
  left: number,
  right: number,
  distance: number,
  night: number,
  wet: number,
) {
  const scene = (materials ??= buildVerge());
  const dusk = Math.max(0, Math.min(1, night));
  const travel = distance * vergeSpeed;
  // Never leave a hairline between the road and the roots during a dissolve.
  ctx.save();
  ctx.fillStyle = "#2e251e";
  ctx.fillRect(left, -21, right - left, 5);
  ctx.globalAlpha = dusk;
  ctx.fillStyle = "#120e16";
  ctx.fillRect(left, -21, right - left, 5);
  ctx.restore();
  let exposure = 0;
  if (weights.bombay > 0) {
    const nearest = nearestLamp(distance);
    const intensity = dusk * dusk * (3 - 2 * dusk);
    exposure = weights.bombay * intensity * Math.exp(-((nearest / 500) ** 2));
    const radius = 398;
    const start =
      nearest +
      Math.ceil((left - nearest - radius) / lampSpacing) * lampSpacing;
    for (let x = start; x < right + radius; x += lampSpacing)
      streetlight(ctx, scene.lamp, x, dusk, weights.bombay, wet);
  }
  scene.bombay(ctx, left, right, travel, weights.bombay, dusk);
  scene.munnar(ctx, left, right, travel, weights.munnar, dusk);
  scene.jaisalmer(ctx, left, right, travel, weights.jaisalmer, dusk);
  scene.goa(ctx, left, right, travel, weights.goa, dusk);
  scene.ladakh(ctx, left, right, travel, weights.ladakh, dusk);
  return exposure;
}
