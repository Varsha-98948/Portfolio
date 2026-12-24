import { SELECTED_PROJECTS } from "../../data/portfolio";

/** What each channel shows, painted once at the size of the tube. */
export const WIDE = 640;
export const TALL = 520;

const images = "/assets/images/web";
const load = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};
type Ctx = CanvasRenderingContext2D;

const disc = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
};

/** Aion, with the shapes of AionFace. */
function aion(c: Ctx, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r / 48, r / 48);
  c.lineCap = "round";
  c.lineWidth = 4;
  c.strokeStyle = "#8f90cf";
  c.beginPath();
  c.moveTo(0, -36);
  c.quadraticCurveTo(0, -54, 8, -65);
  c.stroke();
  c.fillStyle = "#8fa3ee";
  c.beginPath();
  c.moveTo(8, -65);
  c.quadraticCurveTo(16, -76, 18, -65);
  c.quadraticCurveTo(14, -57, 8, -61);
  c.fill();
  const body = c.createRadialGradient(-14, -20, 4, -8, -8, 62);
  body.addColorStop(0, "#fff");
  body.addColorStop(0.5, "#f1f1fb");
  body.addColorStop(1, "#a8a8e0");
  disc(c, 0, 0, 48, 48, body);
  for (const side of [-18, 18]) {
    disc(c, side, -6, 10, 13, "#17172e");
    disc(c, side - 3, -10, 4, 4, "#fff");
  }
  c.lineWidth = 3;
  c.strokeStyle = "#4a4a5e";
  c.beginPath();
  c.moveTo(-7, 17);
  c.quadraticCurveTo(0, 23, 7, 17);
  c.stroke();
  c.restore();
}

const BARS = ["#f4f1ea", "#e2a32f", "#8fc6de", "#3f9a6b", "#c9708a", "#94203f", "#3b1222"];

/** The old test card, with Aion where the girl and the clown used to be. */
function card(c: Ctx) {
  c.fillStyle = "#8d8792";
  c.fillRect(0, 0, WIDE, TALL);
  c.strokeStyle = "#e9e4ea";
  c.lineWidth = 3;
  for (let x = 0; x <= WIDE; x += 53.3) c.strokeRect(x, -4, 0, TALL + 8);
  for (let y = 20; y <= TALL; y += 53.3) c.strokeRect(-4, y, WIDE + 8, 0);
  const r = 206, cx = WIDE / 2, cy = TALL / 2;
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = "#a9cde2";
  c.fillRect(0, 0, WIDE, TALL);
  BARS.forEach((colour, i) => {
    c.fillStyle = colour;
    c.fillRect(cx - r + (i * r * 2) / 7, cy - r, (r * 2) / 7 + 1, 78);
    c.fillStyle = `hsl(330 6% ${8 + i * 14}%)`;
    c.fillRect(cx - r + (i * r * 2) / 7, cy + r - 74, (r * 2) / 7 + 1, 80);
  });
  c.restore();
  c.lineWidth = 7;
  c.strokeStyle = "#f4f1ea";
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.stroke();
  aion(c, cx, cy + 24, 92);
}

function bars(c: Ctx) {
  const step = WIDE / 7;
  BARS.forEach((colour, i) => {
    c.fillStyle = colour;
    c.fillRect(i * step, 0, step + 1, TALL * 0.7);
  });
  [6, 5, 4, 3, 2, 1, 0].forEach((k, i) => {
    c.fillStyle = i % 2 ? "#15070d" : BARS[k];
    c.fillRect(i * step, TALL * 0.7, step + 1, TALL * 0.08);
  });
  for (let i = 0; i < 9; i++) {
    c.fillStyle = `hsl(338 ${i ? 8 : 30}% ${4 + i * 11}%)`;
    c.fillRect((i * WIDE) / 9, TALL * 0.78, WIDE / 9 + 1, TALL * 0.22);
  }
}

const wall = (c: Ctx, x: number) => {
  const light = c.createRadialGradient(x, 90, 20, x, 160, 560);
  light.addColorStop(0, "#fbf3e4");
  light.addColorStop(0.5, "#d9cdbd");
  light.addColorStop(1, "#8f8073");
  c.fillStyle = light;
  c.fillRect(0, 0, WIDE, TALL);
};

async function home(c: Ctx) {
  const me = await load(`${images}/profile/varsha-cutout.webp`);
  wall(c, 220);
  const h = 690, w = (h * me.width) / me.height;
  c.shadowColor = "rgba(50, 20, 18, 0.5)";
  c.shadowBlur = 40;
  c.shadowOffsetX = 34;
  c.shadowOffsetY = 10;
  c.drawImage(me, WIDE * 0.63 - w / 2, 36, w, h);
}

async function work(c: Ctx) {
  // The lowest band is left to the name of the channel.
  const some = SELECTED_PROJECTS.slice(0, 3), tall = TALL * 0.235;
  c.fillStyle = "#94203f";
  c.fillRect(0, 0, WIDE, TALL);
  await Promise.all(some.map((p) => document.fonts.load(`60px "wm-${p.slug}"`, p.name).catch(() => [])));
  some.forEach((p, i) => {
    c.fillStyle = p.colors.field;
    c.fillRect(0, i * tall, WIDE, tall + 1);
    c.fillStyle = p.colors.ink;
    c.font = `${84 * p.letter}px "wm-${p.slug}", Rakkas, serif`;
    c.textAlign = "right";
    c.textBaseline = "middle";
    c.fillText(p.name, WIDE - 70, (i + 0.54) * tall);
  });
}

async function about(c: Ctx) {
  const shelf = await load(`${images}/shelf/tall-light-1x.webp`);
  wall(c, 250);
  const w = 860, h = (w * shelf.height) / shelf.width;
  c.drawImage(shelf, -34, TALL - h * 1.02, w, h);
}

async function contact(c: Ctx) {
  const [desk] = await Promise.all([load(`${images}/profile/desk.webp`), document.fonts.load("40px Rakkas", "Hello")]);
  c.fillStyle = "#e9c792";
  c.fillRect(0, 0, WIDE, TALL);
  c.globalCompositeOperation = "soft-light";
  c.drawImage(desk, 0, 0, WIDE * 1.4, WIDE * 1.05);
  c.globalCompositeOperation = "source-over";
  c.translate(WIDE * 0.62, TALL * 0.44);
  c.rotate(-0.09);
  c.shadowColor = "rgba(60, 25, 10, 0.55)";
  c.shadowBlur = 34;
  c.shadowOffsetY = 18;
  c.fillStyle = "#8a1f3c";
  c.fillRect(-196, -196, 392, 392);
  c.shadowBlur = 10;
  c.shadowOffsetY = 4;
  c.fillStyle = "#fffcf4";
  c.fillRect(-176, -176, 352, 352);
  c.shadowColor = "transparent";
  c.fillStyle = "#a9cde2";
  c.fillRect(86, -154, 68, 80);
  aion(c, 120, -108, 24);
  c.fillStyle = "#2a0f1a";
  c.font = "46px Rakkas, serif";
  c.fillText("Hello,", -148, -108);
  c.fillStyle = "rgba(42, 15, 26, 0.24)";
  for (let y = -36; y < 150; y += 36) c.fillRect(-148, y, 296, 3);
}

const PAINT = [card, bars, home, work, about, contact];

export async function paint(channel: number) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDE;
  canvas.height = TALL;
  await PAINT[channel](canvas.getContext("2d")!);
  return canvas;
}
