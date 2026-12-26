import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/** Everything here is drawn by code, so the shelf downloads one photo and nothing else. */

type Rgb = [number, number, number];

const hash = (x: number, y: number, seed: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed + 7, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise that repeats after `across` and `down` steps, so a texture has no seam. */
const noise = (across: number, down: number, seed: number) => {
  const grid = new Float32Array(across * down);
  for (let i = 0; i < grid.length; i++) grid[i] = hash(i % across, Math.floor(i / across), seed);
  return (u: number, v: number) => {
    const x = u * across, y = v * down;
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
    const x0 = xi % across, x1 = (xi + 1) % across, y0 = (yi % down) * across, y1 = ((yi + 1) % down) * across;
    return (grid[y0 + x0] * (1 - a) + grid[y0 + x1] * a) * (1 - b) + (grid[y1 + x0] * (1 - a) + grid[y1 + x1] * a) * b;
  };
};

const board = (w: number, h: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true })! };
};
const texture = (canvas: HTMLCanvasElement, colour: boolean, repeat?: [number, number]): Texture => {
  const t = new CanvasTexture(canvas);
  t.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
};
/** One value from 0 to 1 for every pixel. */
const field = (w: number, h: number, at: (u: number, v: number) => number) => {
  const { canvas, ctx } = board(w, h);
  const data = ctx.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const v = Math.max(0, Math.min(255, at(x / w, y / h) * 255));
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      data.data[i + 3] = 255;
    }
  ctx.putImageData(data, 0, 0);
  return canvas;
};

/** Walnut: its colour, and the same grain again as height. */
export function wood(dark: Rgb, light: Rgb, repeat: [number, number], seed = 1) {
  const w = 1024, h = 256;
  const slow = noise(4, 3, seed), quick = noise(9, 6, seed + 1), fibres = noise(26, 150, seed + 2), pores = noise(90, 128, seed + 3), patches = noise(3, 2, seed + 4);
  const { canvas, ctx } = board(w, h);
  const high = board(w, h);
  const colour = ctx.createImageData(w, h);
  const height = high.ctx.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const u = x / w, v = y / h;
      const bend = slow(u, v) * 2.6 + quick(u, v) * 0.7;
      const ring = (v * 9 + bend) % 1;
      const late = ring < 0.8 ? ring / 0.8 : (1 - ring) / 0.2;
      const fibre = fibres(u, v);
      const pore = pores(u, v) > 0.86 ? 0.3 : 0;
      const patch = patches(u, v);
      const lit = Math.max(0, Math.min(1, 0.62 - late * 0.42 + (fibre - 0.5) * 0.42 + (patch - 0.5) * 0.4 - pore));
      for (let c = 0; c < 3; c++) colour.data[i + c] = dark[c] + (light[c] - dark[c]) * lit;
      height.data[i] = height.data[i + 1] = height.data[i + 2] = 255 * (0.35 + lit * 0.5);
      colour.data[i + 3] = height.data[i + 3] = 255;
    }
  ctx.putImageData(colour, 0, 0);
  high.ctx.putImageData(height, 0, 0);
  return { map: texture(canvas, true, repeat), height: texture(high.canvas, false, repeat) };
}

/** Threads over and under each other. */
export const cloth = (repeat: [number, number]) => {
  const fluff = noise(60, 60, 9);
  return texture(
    field(256, 256, (u, v) => {
      const a = Math.sin(u * Math.PI * 88), b = Math.sin(v * Math.PI * 88);
      return 0.25 + Math.abs(a * b > 0 ? a : b) * 0.5 + (fluff(u, v) - 0.5) * 0.3;
    }),
    false,
    repeat
  );
};

/** Metal that has been handled: cloudy patches with fine scratches along it. Read as roughness. */
export const worn = (repeat: [number, number]) => {
  const large = noise(6, 6, 21), small = noise(18, 18, 22), lines = noise(5, 128, 23);
  return texture(field(256, 256, (u, v) => 0.34 + 0.66 * (large(u, v) * 0.36 + small(u, v) * 0.24 + lines(u, v) * 0.4)), false, repeat);
};

/** Foil that was folded by hand. Read as height. */
export const crumple = () =>
  texture(
    field(128, 128, (u, v) => {
      let best = 9, next = 9;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const cx = Math.floor(u * 9) + i, cy = Math.floor(v * 9) + j;
          const px = cx + hash((cx + 9) % 9, (cy + 9) % 9, 31), py = cy + hash((cx + 9) % 9, (cy + 9) % 9, 32);
          const d = Math.hypot(u * 9 - px, v * 9 - py);
          if (d < best) [best, next] = [d, best];
          else if (d < next) next = d;
        }
      return Math.min(1, (next - best) * 1.2);
    }),
    false,
    [1, 1]
  );

/** The woven steel of a microphone: wires with dark between them. */
export function mesh() {
  const { canvas, ctx } = board(256, 256);
  ctx.fillStyle = "#17120f";
  ctx.fillRect(0, 0, 256, 256);
  const step = 256 / 13;
  for (const flip of [false, true]) {
    ctx.save();
    if (flip) ctx.transform(0, 1, 1, 0, 0, 0);
    for (let i = 0; i < 13; i++) {
      const at = (i + 0.5) * step;
      const shine = ctx.createLinearGradient(0, at - step * 0.27, 0, at + step * 0.27);
      shine.addColorStop(0, "#6d675f");
      shine.addColorStop(0.45, "#f6f1e8");
      shine.addColorStop(1, "#5a544d");
      ctx.fillStyle = shine;
      ctx.fillRect(0, at - step * 0.27, 256, step * 0.54);
    }
    ctx.restore();
  }
  return texture(canvas, true, [1, 1]);
}

/** Paper seen from the side, sheet on sheet. */
export const sheets = () => {
  const { canvas, ctx } = board(64, 128);
  for (let y = 0; y < 128; y++) {
    const l = 74 + hash(y, 1, 4) * 16;
    ctx.fillStyle = `hsl(${36 + hash(y, 2, 4) * 6} 42% ${l}%)`;
    ctx.fillRect(0, y, 64, 1);
  }
  return texture(canvas, true, [1, 1]);
};

/** The spine of a book that has been opened a lot. */
export function spine(title: string, cover: string, ink: string, wide: number, tall: number) {
  const w = 1024, h = Math.round((w * tall) / wide);
  const { canvas, ctx } = board(w, h);
  ctx.fillStyle = cover;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ink;
  for (const x of [0.07, 0.93])
    for (const [off, width] of [[-13, 5], [0, 13], [18, 5]]) ctx.fillRect(w * x + off * (x < 0.5 ? 1 : -1) - width / 2, 0, width, h);
  ctx.font = `${h * 0.74}px Rakkas, Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText(title);
  ctx.fillText(title, w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  // Rubbed through at the edges and here and there on the lettering.
  ctx.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 900; i++) {
    const edge = hash(i, 5, title.length);
    const y = edge < 0.7 ? (edge < 0.35 ? hash(i, 6, 3) ** 3 : 1 - hash(i, 6, 3) ** 3) * h : hash(i, 7, 3) * h;
    ctx.globalAlpha = 0.05 + hash(i, 8, 3) * 0.16;
    ctx.fillStyle = hash(i, 9, 3) > 0.5 ? "#fff2dc" : cover;
    ctx.fillRect(hash(i, 10, title.length) * w, y, 3 + hash(i, 11, 3) * 26, 1 + hash(i, 12, 3) * 2.4);
  }
  ctx.globalAlpha = 1;
  return texture(canvas, true);
}

/** Words on a flat piece of something. */
export function plate(lines: string[], paper: string, ink: string, w: number, h: number, size: number, frame = 0) {
  const { canvas, ctx } = board(w, h);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ctx.strokeStyle = ink;
  if (frame) {
    ctx.lineWidth = frame;
    ctx.strokeRect(frame * 2.5, frame * 2.5, w - frame * 5, h - frame * 5);
  }
  ctx.font = `${size}px Rakkas, Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 0.98 + size * 0.05));
  return texture(canvas, true);
}

/** Solar cells. */
export function cells() {
  const { canvas, ctx } = board(256, 192);
  ctx.fillStyle = "#c9d3dc";
  ctx.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const x = 5 + i * 41.4, y = 5 + j * 46;
      const blue = ctx.createLinearGradient(x, y, x + 38, y + 43);
      blue.addColorStop(0, "#22416f");
      blue.addColorStop(1, "#11213f");
      ctx.fillStyle = blue;
      ctx.beginPath();
      ctx.roundRect(x, y, 38, 43, 6);
      ctx.fill();
      ctx.fillStyle = "rgba(200, 214, 226, 0.5)";
      ctx.fillRect(x + 12, y, 1.4, 43);
      ctx.fillRect(x + 25, y, 1.4, 43);
    }
  return texture(canvas, true);
}

/** Dark in the middle and gone at the rim: what lies under a thing that stands on wood. */
export function blot() {
  const { canvas, ctx } = board(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(20, 6, 8, ${(0.85 * (1 - i / 10) ** 1.6).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return texture(canvas, true);
}

/** The bright bands a window leaves on glass. */
export function glint() {
  const { canvas, ctx } = board(256, 256);
  ctx.translate(128, 128);
  ctx.rotate(-0.42);
  for (const [x, width, much] of [[-34, 62, 0.85], [34, 18, 0.6]]) {
    const g = ctx.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.2, `rgba(255,255,255,${much})`);
    g.addColorStop(0.8, `rgba(255,255,255,${much * 0.7})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - width / 2, -200, width, 400);
  }
  return texture(canvas, true);
}
