import type { Exposure } from "./exposure";
import type { Context } from "./optics";
import { randomStream } from "./world";

// The upper faces catch the sun. The broken bottom edge hides the bases of
// the marker blocks, so the stones look embedded in the scree.
export function mountainPass(ctx: Context, width: number, spacing: number) {
  const roll = randomStream(1988);
  const rock = (x: number, y: number, w: number, h: number) => {
    const peak = w * (0.28 + roll() * 0.3);
    ctx.fillStyle = "#463b35a3";
    ctx.fillRect(x - w * 0.32, y - 2, w * 1.23, 4);
    ctx.fillStyle = ["#a18672", "#93867d", "#cbad8c", "#846f5c"][
      Math.floor(roll() * 4)
    ];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.09, y - h * 0.55);
    ctx.lineTo(x + peak, y - h);
    ctx.lineTo(x + w * 0.75, y - h * 0.9);
    ctx.lineTo(x + w, y - h * 0.32);
    ctx.lineTo(x + w * 0.92, y);
    ctx.fill();
    ctx.fillStyle = "#402c296b";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.09, y - h * 0.55);
    ctx.lineTo(x + peak, y - h);
    ctx.lineTo(x + w * 0.38, y - h * 0.44);
    ctx.lineTo(x + w * 0.51, y);
    ctx.fill();
    ctx.fillStyle = "#fff4da87";
    ctx.fillRect(x + peak, y - h, 0.23 * w, 1.6);
  };
  for (let x = 0; x < width; x += 21) {
    const size = 21 + roll() * 29;
    rock(x, -24, size, size * (0.22 + roll() * 0.43));
  }
  for (let x = 138; x < width; x += spacing) {
    ctx.save();
    ctx.translate(x, -23);
    ctx.rotate((roll() - 0.5) * 0.08);
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(-27, -49);
    ctx.lineTo(-19, -55);
    ctx.lineTo(24, -55);
    ctx.lineTo(37, 0);
    ctx.clip();
    ctx.fillStyle = "#ede3cb";
    ctx.fillRect(-36, -55, 73, 55);
    ctx.fillStyle = "#393640";
    ctx.fillRect(-36, -39, 73, 17);
    ctx.fillStyle = "#29232788";
    ctx.fillRect(-36, -55, 24, 55);
    ctx.fillStyle = "#f6b04d";
    ctx.fillRect(3, -34, 12, 6);
    ctx.restore();
  }
  for (let x = 0; x < width; x += 4) {
    const size = 3 + roll() ** 3 * 24;
    rock(x, -17 - roll() * 7, size, size * 0.46);
  }
}

const fabric = ["#23569f", "#fff7db", "#c03623", "#2d8553", "#efb432"];

// A slack line spans the two poles. Sample the same curve for the upper
// corners, so the cloth stays attached even in a side wind.
export function prayerFlags(
  ctx: Context,
  view: Exposure,
  time: number,
  distance: number,
  left: number,
  right: number,
  shade: number,
) {
  const span = 660;
  const gap = 4650;
  const travel = distance * 0.41 - 620;
  const wind = 0.48 + view.rain * 0.26 + view.storm * 0.52;
  const opacity = view.places.ladakh * (1 - 0.48 * view.mist);
  const first = Math.ceil((left + travel - span - 60) / gap);
  for (let i = first; i * gap - travel < right + 60; i++) {
    const sag = 41 + 5 * Math.sin(time * 3 + i);
    const slope = Math.sin(i * 13.1) * 54;
    const line = (t: number) => -257 + slope * t + 4 * sag * t * (1 - t);
    ctx.save();
    ctx.translate(i * gap - travel, -17);
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = "#362e2a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, line(0));
    ctx.quadraticCurveTo(span / 2, line(0.5) + sag, span, line(1));
    ctx.stroke();
    for (const edge of [0, 1]) {
      const x = edge * span;
      ctx.fillStyle = "#493529";
      ctx.fillRect(x - 5, line(edge) - 18, 10, 18 - line(edge));
      ctx.fillStyle = "rgba(203,170,130," + (0.78 - 0.64 * shade) + ")";
      ctx.fillRect(x + 1, line(edge) - 18, 3, 18 - line(edge));
    }
    for (let n = 0; n < 15; n++) {
      const t = (n + 0.08) / 15;
      const phase = time * 6.7 + n * 0.91 + i;
      const drift = -wind * (28 + 19 * Math.sin(phase));
      const drop = Math.sqrt(55 ** 2 - drift ** 2);
      const wave = 7 * Math.cos(phase * 1.4);
      ctx.save();
      ctx.translate(t * span, line(t));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(37, line(t + 37 / span) - line(t));
      ctx.lineTo(37 + drift, drop + wave);
      ctx.quadraticCurveTo(17 + drift, drop - 5, drift, drop - wave);
      ctx.closePath();
      ctx.fillStyle = fabric[n % fabric.length];
      ctx.fill();
      ctx.fillStyle = `rgb(11 21 48 / ${shade * 0.76 + 0.1 + wave * 0.013})`;
      ctx.fill();
      ctx.clip();
      ctx.transform(1, 0, drift / drop, 1, 0, 0);
      ctx.fillStyle = "#381d2240";
      ctx.fillRect(4, 4, 4, drop);
      for (let y = 8; y < drop - 7; y += 6) ctx.fillRect(6, y, 24, 2);
      ctx.fillStyle = "#fff1cf40";
      ctx.fillRect(26, 1, 5, drop);
      ctx.restore();
    }
    ctx.restore();
  }
}
