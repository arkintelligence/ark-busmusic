import type { Route, Track } from "../../catalog";
import { brand } from "../../shared/brand.ts";
import type { Journey } from "../journey/journey";
import { journeyLabels } from "../journey/labels.ts";

type Ticket = {
  track: Track;
  route: Pick<Route, "playlistLabel" | "locale">;
  journey: Journey;
};

type Context = CanvasRenderingContext2D;
const WIDTH = 1080;
const HEIGHT = 1920;
const LEFT = 138;
const RIGHT = WIDTH - LEFT;
const PRINT_WIDTH = RIGHT - LEFT;
const INK = "#20130b";
const MUTED = "#6f6256";
const services = {
  dawn: { name: "DAWN SERVICE", departure: "06:15", sky: "#6d475c" },
  day: { name: "DAY SERVICE", departure: "09:15", sky: "#643721" },
  dusk: { name: "DUSK SERVICE", departure: "18:15", sky: "#83391e" },
  night: { name: "NIGHT SERVICE", departure: "23:15", sky: "#132337" },
};

async function loadArtwork(ticket: Ticket, family: string) {
  const { track, route, journey } = ticket;
  const labels = journeyLabels(route.locale);
  const sample = [
    brand.name,
    track.title,
    track.rawTitle,
    track.artist,
    route.playlistLabel,
    labels[journey.place],
    labels[journey.weather],
  ].join(" ");
  const logo = new Image();
  logo.src = brand.logo;
  await Promise.all([
    logo.decode(),
    document.fonts.load("400 20px Geist"),
    document.fonts.load(`800 72px ${family}`, sample),
    document.fonts.load(`400 28px ${family}`, sample),
  ]);
  return logo;
}

function drawPaper(ctx: Context, extraHeight: number, light: Journey["light"]) {
  const backdrop = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  backdrop.addColorStop(0, services[light].sky);
  backdrop.addColorStop(1, "#0a0402");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // All print coordinates are relative to the top of the centered paper.
  const paperHeight = 1528 + extraHeight;
  ctx.translate(0, (HEIGHT - paperHeight) / 2);
  const paper = new Path2D();
  paper.roundRect(66, 0, WIDTH - 132, paperHeight, 44);
  for (const edge of [66, WIDTH - 66]) {
    paper.moveTo(edge + 32, 612);
    paper.arc(edge, 612, 32, 0, Math.PI * 2);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(66, 0, WIDTH - 132, paperHeight);
  ctx.clip();
  ctx.fillStyle = "#f4e9d7";
  ctx.fill(paper, "evenodd");

  // Echo the three hand-painted stripes of the coach at both paper edges.
  ctx.clip(paper, "evenodd");
  for (const edge of [0, paperHeight]) {
    const direction = edge === 0 ? 1 : -1;
    ctx.fillStyle = "#0c615d";
    ctx.fillRect(0, edge, WIDTH, direction * 22);
    ctx.fillStyle = "#de8b27";
    ctx.fillRect(0, edge + direction * 22, WIDTH, direction * 7);
    ctx.fillStyle = "#b33a23";
    ctx.fillRect(0, edge + direction * 29, WIDTH, direction * 8);
  }
  ctx.strokeStyle = "#c1b5a5";
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 15]);
  ctx.beginPath();
  ctx.moveTo(113, 612);
  ctx.lineTo(WIDTH - 113, 612);
  ctx.stroke();
  ctx.restore();
}

function label(
  ctx: Context,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign = "left",
) {
  ctx.save();
  ctx.fillStyle = MUTED;
  ctx.font = "400 19px Geist, sans-serif";
  ctx.letterSpacing = "4.5px";
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function layoutTitle(ctx: Context, title: string, family: string) {
  ctx.font = `800 72px ${family}`;
  const lines = [title];
  // Short titles can shrink a little. Balance longer ones over two lines.
  if (ctx.measureText(title).width > PRINT_WIDTH * 1.35) {
    const breaks = [...title.matchAll(/\s+/g)].map((match) => match.index);
    const middle = title.length / 2;
    const split = breaks.sort(
      (a, b) => Math.abs(a - middle) - Math.abs(b - middle),
    )[0];
    if (split)
      lines.splice(0, 1, title.slice(0, split), title.slice(split).trimStart());
  }
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const size = Math.max(30, Math.floor(72 * Math.min(1, PRINT_WIDTH / widest)));
  const leading = Math.round(size * 1.18);
  return { lines, size, leading, extraHeight: (lines.length - 1) * leading };
}

function drawHeader(
  ctx: Context,
  logo: HTMLImageElement,
  family: string,
  { route, journey }: Ticket,
) {
  const labels = journeyLabels(route.locale);
  ctx.drawImage(logo, LEFT - 12, 92, 104, 104);
  ctx.fillStyle = INK;
  ctx.font = "800 42px Geist, sans-serif";
  ctx.fillText(brand.name, 238, 138, 456);
  ctx.fillStyle = MUTED;
  ctx.font = "400 26px Geist, sans-serif";
  ctx.fillText(`Instagram ${brand.handle}`, 238, 180, 456);
  label(ctx, services[journey.light].name, RIGHT, 145, "right");
  label(ctx, "BOARDING", LEFT, 275);
  label(ctx, "WEATHER", RIGHT, 275, "right");
  label(ctx, "PLAYLIST", LEFT, 444);
  ctx.fillStyle = INK;
  ctx.font = `800 46px ${family}`;
  ctx.fillText(labels[journey.place], LEFT, 340, 550);
  ctx.textAlign = "right";
  ctx.fillText(labels[journey.weather], RIGHT, 340, 225);
  ctx.textAlign = "left";
  ctx.fillText(route.playlistLabel, LEFT, 509, PRINT_WIDTH);
}

function drawStamp(ctx: Context, family: string) {
  ctx.save();
  ctx.translate(RIGHT - 68, 1129);
  ctx.rotate(-0.2);
  ctx.strokeStyle = ctx.fillStyle = "#a03825";
  ctx.globalAlpha = 0.87;
  for (const radius of [66, 57]) {
    ctx.lineWidth = radius === 66 ? 5 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.font = `800 21px ${family}`;
  ctx.fillText("TRIP", 0, -23);
  ctx.fillText("PASS", 0, 42, 76);
  ctx.font = `800 49px ${family}`;
  ctx.fillText("’90s", 0, 18, 98);
  ctx.restore();
}

function drawStub(
  ctx: Context,
  id: string,
  family: string,
  light: Journey["light"],
) {
  // A repeat print for the same song always has the same seat and decorative bars.
  const serial = Array.from(id).reduce(
    (n, c) => (n * 29 + c.charCodeAt(0)) >>> 0,
    1,
  );
  const seat = serial % 60;
  const column = "ABCD"[seat % 4];
  const fields = [
    { x: LEFT, caption: "SEAT", value: `${1 + Math.floor(seat / 4)}${column}` },
    {
      x: 460,
      caption: "SIDE",
      value: column === "A" || column === "D" ? "Window" : "Aisle",
    },
    { x: 819, caption: "DEPARTS", value: services[light].departure },
  ];
  ctx.fillStyle = INK;
  ctx.font = `800 46px ${family}`;
  for (const { x, caption, value } of fields) {
    label(ctx, caption, x, 922);
    ctx.fillText(value, x, 987);
  }

  let pattern = serial;
  for (let x = LEFT; x < LEFT + 630;) {
    pattern = (Math.imul(pattern, 1664525) + 1013904223) >>> 0;
    const width = 5 + 3 * ((pattern >>> 12) % 3);
    const height = 116 - 13 * Math.max(0, (pattern >>> 29) - 3);
    ctx.fillRect(x, 1187 - height, width, height);
    x += width + 5;
  }
  drawStamp(ctx, family);
  ctx.font = `800 41px ${family}`;
  ctx.fillText(brand.domain, LEFT, 1292);
  label(ctx, "PASSENGER COPY", RIGHT, 1288, "right");
  ctx.fillStyle = MUTED;
  ctx.font = "400 28px Geist, sans-serif";
  brand.address.forEach((line, i) =>
    ctx.fillText(line, LEFT, 1344 + i * 38, PRINT_WIDTH),
  );
}

export async function renderTicket(ticket: Ticket): Promise<Blob> {
  const family =
    ticket.route.locale === "bn"
      ? '"Anek Bangla", "Anek Devanagari", sans-serif'
      : '"Anek Devanagari", "Anek Bangla", sans-serif';
  const logo = await loadArtwork(ticket, family);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Ticket canvas is unavailable");

  const { track } = ticket;
  const title = layoutTitle(ctx, track.title.trim() || track.rawTitle, family);
  const artist = track.artist.trim();
  const extraHeight = title.extraHeight + (artist ? 68 : 0);
  drawPaper(ctx, extraHeight, ticket.journey.light);
  drawHeader(ctx, logo, family, ticket);
  label(ctx, "NOW PLAYING", LEFT, 714);
  ctx.font = `800 ${title.size}px ${family}`;
  title.lines.forEach((line, i) =>
    ctx.fillText(line, LEFT, 798 + i * title.leading, PRINT_WIDTH),
  );
  if (artist) {
    ctx.fillStyle = "#6c5a4b";
    ctx.font = `400 38px ${family}`;
    ctx.fillText(artist, LEFT, 862 + title.extraHeight, PRINT_WIDTH);
  }
  ctx.translate(0, extraHeight);
  drawStub(ctx, track.id, family, ticket.journey.light);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode the ticket as PNG"));
    }, "image/png");
  });
}
