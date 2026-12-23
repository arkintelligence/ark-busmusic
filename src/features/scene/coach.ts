import type { Exposure } from "./exposure";
import { coachFinish, nameplate, paintFinish } from "./coachFinish";
import { amber, bloom, lamp, surface, warm, type Context } from "./optics";

// Tracking camera, centimetres. The axle centres register with the native
// 1983 × 793 photograph. The tread is slightly compressed at road contact.
const axles = [-260, 302] as const;
const radius = 60.8;
const loadedRadius = 59.5;
const fullTurn = 2 * Math.PI;
const red = "255 42 18";

// Integrate a short shutter exposure into each rotating wheel once. The rim
// bolts remain distinct, while the tread has more tangential blur.
function rollingWheel(image: HTMLImageElement, x: number) {
  const wheel = surface(240, 240);
  wheel.translate(120, 120);
  wheel.globalCompositeOperation = "lighter";
  wheel.globalAlpha = 1 / 7;
  for (let sample = -3; sample <= 3; sample++) {
    wheel.save();
    wheel.rotate(sample * 0.021);
    wheel.drawImage(image, x - 120, 555, 240, 238, -120, -120, 240, 240);
    wheel.restore();
  }
  return wheel.canvas;
}

export function prepareCoach(image: HTMLImageElement, root?: HTMLElement) {
  const day = surface(1600, 640);
  day.scale(1.6, 1.6);
  day.imageSmoothingQuality = "high";
  day.drawImage(image, 0, 0, 1000, 400);
  nameplate(day);
  // Retain the complete day exposure for the road reflection. On the moving
  // body only, punch out both wheels to avoid a second set following the springs.
  const chassis = new Path2D();
  chassis.rect(0, 0, 1000, 400);
  for (const x of axles) {
    chassis.moveTo(x + 564, 340);
    chassis.arc(x + 500, 340, 64, 0, fullTurn);
  }
  return {
    day: day.canvas,
    finish: coachFinish(day.canvas, root),
    wheels: [rollingWheel(image, 476), rollingWheel(image, 1591)],
    chassis,
  };
}

function wheel(
  ctx: Context,
  face: HTMLCanvasElement,
  x: number,
  distance: number,
  exposure: number,
  wet: number,
  passingLight: number,
) {
  const compression = 0.35 * Math.sin((distance + x) / 38);
  ctx.save();
  ctx.translate(x, -loadedRadius + compression);
  ctx.beginPath();
  ctx.rect(-62, -62, 124, 62 + loadedRadius - compression);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, fullTurn);
  ctx.clip();
  ctx.fillStyle = "#100f11";
  ctx.fillRect(-62, -62, 124, 124);
  ctx.save();
  ctx.rotate(distance / loadedRadius);
  ctx.drawImage(face, -radius, -radius, 2 * radius, 2 * radius);
  ctx.restore();

  // The recess, highlight on the steel lip and road bounce stay in world
  // space. Rotating highlights with the tire would make the hub precess.
  const shade = ctx.createLinearGradient(0, -radius, 0, radius);
  shade.addColorStop(0, "#07050bf5");
  shade.addColorStop(0.24, "#0c0c144d");
  shade.addColorStop(0.52, "#1a162200");
  shade.addColorStop(0.84, "#303b510c");
  shade.addColorStop(1, "#080710ec");
  ctx.fillStyle = shade;
  ctx.fillRect(-62, -62, 124, 124);
  ctx.globalAlpha = exposure * 0.64;
  ctx.fillStyle = "#030617";
  ctx.fillRect(-62, -62, 124, 124);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "lighter";
  bloom(ctx, 0, 39, 59, 20, "128 163 192", wet * 0.23);
  bloom(ctx, 23, -22, 27, 14, warm, 0.24 + passingLight * 0.55);
  ctx.restore();
}

function drawBeam(ctx: Context, power: number, fog: number) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = power;
  bloom(ctx, 745, 6, 442, 43, warm, 0.47);
  bloom(ctx, 703, 1, 232, 13, amber, 0.22);
  ctx.beginPath();
  ctx.moveTo(487, -91);
  ctx.lineTo(1045, -105);
  ctx.lineTo(1045, 25);
  ctx.lineTo(487, -79);
  ctx.closePath();
  ctx.clip();
  bloom(ctx, 500, -80, 520, 128, warm, 0.24 + fog * 0.22);
  ctx.restore();
}

export function drawSpray(
  ctx: Context,
  x: number,
  time: number,
  wet: number,
  dust: number,
) {
  if (wet <= 0 && dust <= 0) return;
  ctx.save();
  if (dust > 0) {
    // The leeward dust plume lifts further from the contact patch.
    for (let i = 0; i < 4; i++) {
      const age = (time * 0.97 + i * 0.25) % 1;
      bloom(
        ctx,
        x - 46 - age * 420,
        -7 - age * age * 51,
        72 + 126 * age,
        16 + age * 77,
        "235 184 117",
        dust * age * (1 - age) * 0.47,
      );
    }
  }
  if (wet > 0) {
    bloom(ctx, x - 94, -7, 156, 28, "208 216 222", 0.18 * wet);
    ctx.fillStyle = "#dee5ed";
    // Free fall for a droplet thrown backward at the contact patch, in cm.
    for (let i = 1; i <= 36; i++) {
      const lifetime = 0.17 + (i % 9) * 0.028;
      const age = (time / lifetime + i * 0.618) % 1;
      const t = age * lifetime;
      const dx = (328 + ((i * 173) % 370)) * t;
      const dy = 490 * t * (lifetime - t);
      ctx.globalAlpha = wet * (1 - age) * 0.53;
      ctx.fillRect(x - dx - 18, -dy - 2 + (i % 4), 2 + (i % 7), 1.5);
    }
  }
  ctx.restore();
}

export function suspension(position: number) {
  // Effective sprung response to undulations of different wavelengths.
  // Both axles sample the same profile separated by the actual wheelbase.
  return (
    1.34 * Math.sin(position / 147) +
    0.69 * Math.sin(position / 93) +
    0.26 * Math.sin(position / 44)
  );
}

export function drawCoach(
  ctx: Context,
  coach: ReturnType<typeof prepareCoach>,
  time: number,
  distance: number,
  night: number,
  wet: number,
  fog: number,
  passingLight: number,
  honk: number,
  mix?: Exposure,
) {
  const power = Math.min(1, night * 0.89 + fog * 0.25 + honk);
  const darkness = Math.max(0, night * (1 - passingLight * 0.46));
  if (power > 0) drawBeam(ctx, power, fog);
  const rear = suspension(distance + axles[0]);
  const front = suspension(distance + axles[1]);
  const pitch = Math.atan2(front - rear, axles[1] - axles[0]);
  ctx.save();
  ctx.translate(0, rear - pitch * axles[0] - loadedRadius);
  ctx.rotate(pitch);
  ctx.translate(0, loadedRadius);
  ctx.fillStyle = "#0a090c";
  ctx.beginPath();
  ctx.roundRect(-454, -78, 904, 43, 15);
  ctx.roundRect(-196, -64, 397, 42, 8);
  for (const x of axles) {
    // The tire wells occlude the scenery even at full suspension travel.
    ctx.moveTo(x - 65, -60);
    ctx.arc(x, -60, 65, Math.PI, fullTurn);
    ctx.ellipse(x, -60, 65, 51, 0, 0, Math.PI);
  }
  ctx.fill();

  ctx.save();
  ctx.translate(-500, -400);
  ctx.clip(coach.chassis, "evenodd");
  if (darkness < 1) ctx.drawImage(coach.day, 0, 0, 1000, 400);
  if (darkness > 0) {
    ctx.globalAlpha = darkness;
    ctx.drawImage(coach.finish.night, 0, 0, 1000, 400);
    ctx.globalAlpha = 1;
  }
  paintFinish(ctx, coach.finish, distance, darkness, wet, passingLight, mix);
  ctx.restore();
  if (power > 0) {
    lamp(ctx, 484, -85, 14 + honk * 8, warm, power);
    lamp(ctx, -491, -144, 11, red, power);
    lamp(ctx, -451, -139, 5, amber, power);
    lamp(ctx, -451, -111, 6, amber, power);
    lamp(ctx, 450, -142, 7, amber, power);
    lamp(ctx, 400, -145, 5, amber, power);
    lamp(ctx, 433, -325, 7, amber, power);
    bloom(ctx, 0, -281, 473, 50, amber, 0.08 * night);
  }
  ctx.restore();

  const dust = (mix?.places.jaisalmer ?? 0) * (1 - wet) * (1 - fog);
  for (const [i, x] of axles.entries()) {
    wheel(ctx, coach.wheels[i], x, distance, darkness, wet, passingLight);
    drawSpray(ctx, x, time + i * 0.32, wet, dust * (i ? 0.36 : 1));
  }
}
