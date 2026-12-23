import { brand } from "../../shared/brand";
import { amber, bloom, lamp, surface, warm, type Context } from "./optics";

// Each model unit represents one centimetre on a 10 m coach.
// The origin is the midpoint of the footprint, at the tire contact plane.
const tireRadius = 60;
const axles = [-261, 302];
const windows = [
  [32, 116],
  [130, 279],
  [292, 427],
  [441, 581],
  [596, 733],
  [749, 830],
  [851, 916],
];
const red = "255 42 18";

// Paint the company plate between the two flower motifs before lighting the bus.
function paintNameplate(ctx: Context) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(502, 285, 250, 54, 9);
  ctx.fillStyle = "#064846";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#e1ad62";
  ctx.stroke();
  ctx.font = "italic bold 32px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe2aa";
  ctx.shadowColor = "#270e06";
  ctx.shadowOffsetY = 2;
  ctx.fillText(brand.name, 627, 321, 228);
  ctx.restore();
}

export function prepareCoach(image: HTMLImageElement) {
  // Two exposure passes use identical geometry, including the wheel centres.
  const day = surface(1250, 500);
  day.imageSmoothingQuality = "high";
  day.drawImage(image, 0, 0, 1250, 500);
  paintNameplate(day);
  const night = surface(1250, 500);
  night.drawImage(day.canvas, 0, 0);
  night.globalCompositeOperation = "source-atop";
  const shade = night.createLinearGradient(0, 0, 0, 500);
  shade.addColorStop(0, "rgba(11,21,49,.48)");
  shade.addColorStop(0.25, "rgba(7,13,31,.3)");
  shade.addColorStop(0.57, "rgba(58,27,13,.24)");
  shade.addColorStop(0.83, "rgba(6,13,33,.48)");
  shade.addColorStop(1, "rgba(6,10,23,.7)");
  night.fillStyle = shade;
  night.fillRect(0, 0, 1250, 500);
  night.scale(1.25, 1.25);
  for (const [left, right] of windows) {
    night.save();
    night.beginPath();
    night.roundRect(left, 106, right - left, 86, 7);
    night.clip();
    const mid = (left + right) / 2;
    bloom(night, mid, 112, (right - left) * 0.95, 125, amber, 0.67);
    bloom(night, mid, 110, (right - left) * 0.52, 14, warm, 0.96);
    night.restore();
  }
  return { day: day.canvas, night: night.canvas };
}

type Coach = ReturnType<typeof prepareCoach>;

function wheel(
  ctx: Context,
  coach: Coach,
  x: number,
  roll: number,
  exposure: number,
) {
  // Rotate the rim and tread inside the stationary arch. The outermost edge
  // stays in contact with the tarmac while the leaf springs carry the chassis.
  ctx.save();
  ctx.translate(x, -tireRadius);
  ctx.beginPath();
  ctx.arc(0, 0, tireRadius - 1.6, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate(roll);
  const offset = (x + 440) * 1.25;
  if (exposure < 1)
    ctx.drawImage(coach.day, offset, 350, 150, 150, -60, -60, 120, 120);
  if (exposure > 0) {
    ctx.globalAlpha = exposure;
    ctx.drawImage(coach.night, offset, 350, 150, 150, -60, -60, 120, 120);
  }
  ctx.restore();
}

function drawBeam(ctx: Context, power: number, fog: number) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = power;
  bloom(ctx, 745, 6, 442, 43, warm, 0.47);
  bloom(ctx, 703, 1, 232, 13, amber, 0.22);
  // Broad low beam in the suspended water droplets.
  ctx.beginPath();
  ctx.moveTo(487, -91);
  ctx.lineTo(1045, -105);
  ctx.lineTo(1045, 25);
  ctx.lineTo(709, 8);
  ctx.lineTo(487, -79);
  ctx.closePath();
  ctx.clip();
  bloom(ctx, 500, -80, 520, 128, warm, 0.24 + fog * 0.22);
  ctx.restore();
}

function drawSpray(ctx: Context, x: number, t: number, strength: number) {
  ctx.save();
  bloom(ctx, x - 78, -12, 154, 28, "208 216 222", 0.15 * strength);
  ctx.fillStyle = "#dee5ed";
  // A particle leaves the contact patch, travels rearwards and falls back.
  for (let i = 1; i <= 48; i++) {
    const life = (t * (2.3 + (i % 7) * 0.18) + i * 0.618) % 1;
    const dx = life * (55 + ((i * 17) % 161));
    const dy = life * (1 - life) * (18 + ((i * 13) % 86));
    ctx.globalAlpha = strength * (1 - life) * 0.5;
    ctx.fillRect(x - dx - 18, -dy - 2 + (i % 3) * 2, 2 + (i % 8), (i % 2) + 1);
  }
  ctx.restore();
}

export function drawCoach(
  ctx: Context,
  coach: Coach,
  time: number,
  distance: number,
  night: number,
  wet: number,
  fog: number,
  passingLight: number,
  honk: number,
) {
  const power = Math.min(1, night * 0.82 + fog * 0.25 + honk);
  if (power > 0) drawBeam(ctx, power, fog);
  const bounce = 1.2 * Math.sin(time * 8.6) + 0.6 * Math.sin(time * 19.4);
  const pitch = 0.0015 * Math.sin(time * 7.7) + 0.0008 * Math.sin(time * 14);
  ctx.save();
  ctx.translate(0, bounce);
  ctx.rotate(pitch);
  // The far wheels, axle housings and frame occlude the roadside below the body.
  ctx.fillStyle = "#111015";
  ctx.beginPath();
  ctx.roundRect(-455, -78, 904, 43, 15);
  ctx.roundRect(-196, -64, 397, 42, 8);
  ctx.fill();
  for (const x of axles) {
    ctx.beginPath();
    ctx.ellipse(x + 17, -53, 58, 49, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const exposure = Math.max(0, night * (1 - passingLight * 0.54));
  if (exposure < 1) ctx.drawImage(coach.day, -500, -400, 1000, 400);
  if (exposure > 0) {
    ctx.globalAlpha = exposure;
    ctx.drawImage(coach.night, -500, -400, 1000, 400);
    ctx.globalAlpha = 1;
  }
  if (power > 0) {
    lamp(ctx, 483, -85, 14 + honk * 8, warm, power);
    lamp(ctx, -492, -144, 11, red, power);
    lamp(ctx, -447, -139, 5, red, power);
    lamp(ctx, 433, -142, 5, amber, power);
    lamp(ctx, 400, -145, 4, amber, power);
    lamp(ctx, 430, -326, 6, amber, power);
    bloom(ctx, 0, -281, 473, 50, amber, 0.1 * night);
  }
  ctx.restore();

  for (const x of axles) {
    wheel(ctx, coach, x, distance / tireRadius, exposure);
    bloom(ctx, x, 0, 72, 7, "3 4 8", 0.92);
    if (wet > 0) drawSpray(ctx, x, time, wet);
  }
}
