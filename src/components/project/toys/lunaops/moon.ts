/** How far the ground is tipped towards us: the sine of the angle we look down at. */
const TIP = 0.32;
export const FAR_PACE = 0.22;

const hash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ 1274126177;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise from -1 to 1. */
const noise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const a = fx * fx * fx * (fx * (fx * 6 - 15) + 10), b = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const top = hash(xi, yi) * (1 - a) + hash(xi + 1, yi) * a;
  const low = hash(xi, yi + 1) * (1 - a) + hash(xi + 1, yi + 1) * a;
  return (top * (1 - b) + low * b) * 2 - 1;
};

interface Crater {
  x: number;
  z: number;
  r: number;
  deep: number;
}
export interface Moon {
  /** Behind the rover, and in front of it. */
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** Hills far away, drawn at a slower pace. */
  hills: HTMLCanvasElement;
  wide: number;
  /** How far the pictures reach above the line that the rover drives on at height 0. */
  above: number;
  high: number;
  hillsHigh: number;
  hillsLine: number;
  sharp: number;
  /** Height of the ground on the line the rover drives on. Up is positive. */
  at: (x: number) => number;
}

interface Land {
  wide: number;
  /** Screen pixels of ground behind the line at height 0, and in front of it. */
  far: number;
  below: number;
  above: number;
  k: number;
  res: number;
  /** Swells: how long and how high each is. */
  swell: [long: number, high: number][];
  /** Craters for each 100 000 square pixels: large, middling and small. */
  pits: [number, number, number];
  rocks: number;
  crossing?: Crater;
  seed: number;
  /** Colour in shade, and what full sun adds. */
  tone: [number[], number[]];
}

/**
 * The surface is a real height field, seen from the side and a little from above. The sun is low on the left.
 * Physics and picture read the same heights, so the wheels touch what is drawn. It's made in slices, so nothing stutters.
 */
async function land({ wide, far, below, above, k, res, swell, pits, rocks: stones, crossing, seed, tone }: Land, cuts: number, alive: () => boolean) {
  const nx = Math.ceil(wide * res) + 1;
  // More rows than pixels, or the rims come out jagged.
  const dense = res * 1.7;
  const rows = Math.ceil((far + below) * dense);
  const line = Math.round(far * dense);
  const step = 1 / res;
  const depth = 1 / dense / TIP;

  const craters: Crater[] = [];
  const area = (wide * (far + below)) / (k * k) / 100000;
  const put = (n: number, small: number, large: number, s: number) => {
    for (let i = 0; i < n; i++) {
      const r = (small + (large - small) * hash(i, s) ** 2.4) * k;
      craters.push({ x: hash(i, s + 1) * wide, z: (-far + hash(i, s + 2) * (far + below)) / TIP, r, deep: r * (0.18 + hash(i, s + 3) * 0.12) });
    }
  };
  put(Math.round(area * pits[0]), 60, 150, seed + 11);
  put(Math.round(area * pits[1]), 14, 46, seed + 23);
  put(Math.round(area * pits[2]), 4, 12, seed + 37);
  if (crossing) craters.push(crossing);
  const rocks = Array.from({ length: Math.round(area * stones) }, (_, i) => ({ x: hash(i, 61) * wide, z: (-far + hash(i, 62) * (far + below)) / TIP, r: (2.4 + hash(i, 63) ** 5 * 17) * k })).filter((r) => Math.abs(r.z) > 34 * k + r.r);

  let since = performance.now();
  const breathe = async () => {
    if (performance.now() - since < 9) return true;
    await new Promise((r) => setTimeout(r, 0));
    since = performance.now();
    return alive();
  };

  const height = new Float32Array(nx * rows);
  // The slow swells are sampled coarsely and joined up.
  const every = 6;
  const cw = Math.ceil(nx / every) + 2;
  const ch = Math.ceil(rows / every) + 2;
  const coarse = new Float32Array(cw * ch);
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      const u = (i * every * step) / k, v = ((j * every - line) * depth) / k;
      coarse[j * cw + i] = swell.reduce((sum, [long, high], n) => sum + noise(u / long + n * 9 + seed, v / long / 1.6 + n * 5) * high * k, 0);
    }
    if (!(await breathe())) return null;
  }
  for (let j = 0; j < rows; j++) {
    const cj = Math.floor(j / every), fj = j / every - cj;
    for (let i = 0; i < nx; i++) {
      const ci = Math.floor(i / every), fi = i / every - ci, c = cj * cw + ci;
      height[j * nx + i] = (coarse[c] * (1 - fi) + coarse[c + 1] * fi) * (1 - fj) + (coarse[c + cw] * (1 - fi) + coarse[c + cw + 1] * fi) * fj;
    }
    if (!(await breathe())) return null;
  }
  // Joined up with straight lines, so smooth the corners away.
  const run = new Float32Array(Math.max(nx, rows));
  const soften = (from: number, by: number, n: number) => {
    const half = every >> 1;
    let sum = 0;
    for (let i = 0; i < n; i++) run[i] = height[from + i * by];
    const pick = (i: number) => run[Math.min(n - 1, Math.max(0, i))];
    for (let i = -half; i <= half; i++) sum += pick(i);
    for (let i = 0; i < n; i++) {
      height[from + i * by] = sum / (half * 2 + 1);
      sum += pick(i + half + 1) - pick(i - half);
    }
  };
  for (let j = 0; j < rows; j++) soften(j * nx, 1, nx);
  if (!(await breathe())) return null;
  for (let i = 0; i < nx; i++) {
    soften(i, nx, rows);
    if (i % 200 === 0 && !(await breathe())) return null;
  }
  const stamp = (x: number, z: number, reach: number, add: (q: number, now: number) => number) => {
    const i0 = Math.max(0, Math.floor((x - reach) / step)), i1 = Math.min(nx - 1, Math.ceil((x + reach) / step));
    const j0 = Math.max(0, Math.floor((z - reach) / depth) + line), j1 = Math.min(rows - 1, Math.ceil((z + reach) / depth) + line);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const q = Math.hypot(i * step - x, (j - line) * depth - z);
        if (q < reach) height[j * nx + i] = add(q, height[j * nx + i]);
      }
  };
  for (const c of craters) {
    // No crater is a perfect circle.
    const bend = hash(Math.round(c.x), 5) * 6;
    stamp(c.x, c.z, c.r * 2.1, (d, h) => {
      const q = (d / c.r) * (1 + 0.05 * Math.sin(d / c.r * 3 + bend));
      const rim = c.deep * 0.4;
      return h + (q < 1 ? -c.deep + (c.deep + rim) * q ** 2.6 : rim * Math.max(0, 1 - (q - 1) / 1.1) ** 2.4);
    });
    if (!(await breathe())) return null;
  }
  for (const r of rocks) stamp(r.x, r.z, r.r, (d, h) => h + Math.sqrt(1 - (d / r.r) ** 2) * r.r * 0.85);

  // Light. The shadows are found by walking away from the sun along each row.
  const light = new Float32Array(nx * rows);
  const drop = 0.36 * step;
  for (let j = 0; j < rows; j++) {
    let shade = -1e9;
    const up = Math.max(0, j - 2) * nx, down = Math.min(rows - 1, j + 2) * nx, row = j * nx;
    for (let i = 0; i < nx; i++) {
      const h = height[row + i];
      shade = Math.max(shade - drop, h);
      const sx = (height[row + Math.min(nx - 1, i + 1)] - height[row + Math.max(0, i - 1)]) / (2 * step);
      const sz = (height[down + i] - height[up + i]) / (4 * depth);
      const long = 1 / Math.sqrt(1 + sx * sx + sz * sz);
      // The sun, then the little that comes back off the ground.
      const sun = Math.max(0, (sx * 0.8 + 0.36 + sz * -0.16) * long) * Math.max(0, 1 - Math.max(0, shade - h - 0.4 * k) / (3.4 * k));
      light[row + i] = 0.035 + sun * 1.12 + 0.05 * long;
    }
    if (!(await breathe())) return null;
  }

  const high = Math.ceil(above + far + below);
  const paint = async (from: number, to: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = nx;
    canvas.height = Math.ceil(high * res);
    const ctx = canvas.getContext("2d")!;
    const data = ctx.createImageData(nx, canvas.height);
    const px = data.data;
    const zero = above * res;
    for (let i = 0; i < nx; i++) {
      let top = canvas.height;
      for (let j = to; j >= from; j--) {
        const y = zero + ((j - line) * res) / dense - height[j * nx + i] * res * 0.95;
        if (y >= top) continue;
        const above1 = Math.max(0, j - 1) * nx + i, below1 = Math.min(rows - 1, j + 1) * nx + i;
        const soft = (light[j * nx + i] * 2 + light[above1] + light[below1]) / 4;
        const first = Math.max(0, Math.floor(y));
        for (let q = first; q < top; q++) {
          const l = Math.min(1, soft * (0.84 + hash(i, q) * 0.3));
          const p = (q * nx + i) * 4;
          for (let c = 0; c < 3; c++) px[p + c] = tone[0][c] + tone[1][c] * l;
          // The ridge itself covers only a part of its pixel.
          px[p + 3] = q < y ? Math.max(px[p + 3], 255 * (1 - y + q)) : 255;
        }
        top = Math.ceil(y);
      }
      if (i % 64 === 0 && !(await breathe())) return null;
    }
    ctx.putImageData(data, 0, 0);
    return canvas;
  };
  const back = await paint(0, cuts ? Math.min(rows - 1, line + 4) : rows - 1);
  const front = back && cuts ? await paint(line + 1, rows - 1) : back;
  if (!back || !front) return null;
  return { back, front, high, drive: height.slice(line * nx, (line + 1) * nx), nx };
}

export async function makeMoon(wide: number, view: number, below: number, k: number, res: number, alive: () => boolean): Promise<Moon | null> {
  const above = 210 * k;
  const near = await land({
    wide, far: 78 * k, below, above, k, res, seed: 0, swell: [[420, 62], [170, 19], [62, 4.2]], pits: [1.1, 6, 38], rocks: 11,
    crossing: { x: wide * 0.43, z: 20 * k, r: 118 * k, deep: 32 * k }, tone: [[12, 14, 22], [237, 233, 226]],
  }, 1, alive);
  if (!near) return null;
  // Far away the ground moves by at a quarter of the pace, so it needn't be as long.
  const hills = await land({
    wide: view + (wide - view) * FAR_PACE + 4, far: 60 * k, below: 60 * k, above: 130 * k, k, res: Math.min(1, res), seed: 40, swell: [[250, 74], [90, 20], [34, 5]], pits: [0.8, 5, 12], rocks: 0,
    tone: [[17, 22, 35], [112, 114, 122]],
  }, 0, alive);
  if (!hills) return null;
  return {
    back: near.back, front: near.front, high: near.high, hills: hills.back, hillsHigh: hills.high, hillsLine: 130 * k, wide, above, sharp: res,
    at: (x) => {
      const q = Math.min(near.nx - 2, Math.max(0, x * res));
      const i = Math.floor(q);
      return (near.drive[i] * (1 - q + i) + near.drive[i + 1] * (q - i)) * 0.95;
    },
  };
}

/** The Earth, small and lit from the left like everything else. */
export function makeEarth(r: number, sharp: number) {
  const size = Math.ceil(r * 2 * sharp);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const data = ctx.createImageData(size, size);
  for (let y = 0, p = 0; y < size; y++)
    for (let x = 0; x < size; x++, p += 4) {
      const u = (x + 0.5) / size * 2 - 1, v = (y + 0.5) / size * 2 - 1;
      const d = u * u + v * v;
      if (d > 1) continue;
      const w = Math.sqrt(1 - d);
      const lon = Math.atan2(u, w) * 1.5, lat = v * 1.6;
      const land = noise(lon * 1.7 + 4, lat * 1.9 + 2) + noise(lon * 5, lat * 5) * 0.4 > 0.28;
      const swirl = noise(lon * 2.1 + Math.sin(lat * 4) * 0.8, lat * 5.2 + 7) + noise(lon * 7, lat * 11) * 0.5;
      const cloud = Math.max(0, Math.min(1, swirl * 1.7 - 0.1 + Math.max(0, Math.abs(v) - 0.72) * 4));
      const sun = Math.max(0, u * -0.72 + v * -0.18 + w * 0.62);
      const base = land ? [104, 116, 74] : [28, 74, 138];
      for (let c = 0; c < 3; c++) data.data[p + c] = (base[c] * (1 - cloud) + 246 * cloud) * (0.03 + sun * 1.15) + (1 - w) * [26, 60, 110][c] * sun;
      data.data[p + 3] = 255 * Math.min(1, ((1 - Math.sqrt(d)) * size) / 2.2);
    }
  ctx.putImageData(data, 0, 0);
  return canvas;
}
export const seededNoise = hash;
