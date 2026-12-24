/** A cable or cord: points on a line that keep their distance, pulled down by gravity (Verlet). */
export interface Rope {
  x: Float64Array;
  y: Float64Array;
  /** Where each point was one step ago. The difference is its speed. */
  ox: Float64Array;
  oy: Float64Array;
  /** How easily each point is moved: 1 for cable, less for something heavy, 0 for a point that is held. */
  ease: Float64Array;
  /** The length of each link. */
  link: Float64Array;
  calm: number;
}

const GRAVITY = 2600;
/** The fixed step. Frames of any length are cut into these. */
export const STEP = 1 / 120;

/** Hangs from a to b, or straight down from a when there is no b. */
export function makeRope(points: number, length: number, a: { x: number; y: number }, b?: { x: number; y: number }): Rope {
  const rope: Rope = {
    x: new Float64Array(points),
    y: new Float64Array(points),
    ox: new Float64Array(points),
    oy: new Float64Array(points),
    ease: new Float64Array(points).fill(1),
    link: new Float64Array(points - 1).fill(length / (points - 1)),
    calm: 0,
  };
  const sag = b ? Math.sqrt(Math.max(0, length ** 2 - Math.hypot(b.x - a.x, b.y - a.y) ** 2)) * 0.5 : 0;
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    rope.x[i] = rope.ox[i] = b ? a.x + (b.x - a.x) * t : a.x;
    rope.y[i] = rope.oy[i] = b ? a.y + (b.y - a.y) * t + sag * 4 * t * (1 - t) : a.y + length * t;
  }
  rope.ease[0] = 0;
  if (b) rope.ease[points - 1] = 0;
  return rope;
}

/** One step. False once the rope has come to rest. */
export function stepRope(rope: Rope, drag = 0.989, rounds = 16): boolean {
  const { x, y, ox, oy, ease, link } = rope;
  const n = x.length;
  let most = 0;
  for (let i = 0; i < n; i++) {
    if (!ease[i]) {
      ox[i] = x[i];
      oy[i] = y[i];
      continue;
    }
    const vx = (x[i] - ox[i]) * drag;
    const vy = (y[i] - oy[i]) * drag;
    ox[i] = x[i];
    oy[i] = y[i];
    x[i] += vx;
    y[i] += vy + GRAVITY * STEP * STEP;
  }
  for (let k = 0; k < rounds; k++)
    for (let i = 0; i < n - 1; i++) {
      const total = ease[i] + ease[i + 1];
      if (!total) continue;
      const dx = x[i + 1] - x[i];
      const dy = y[i + 1] - y[i];
      const far = Math.hypot(dx, dy) || 0.001;
      const off = (far - link[i]) / far / total;
      x[i] += dx * off * ease[i];
      y[i] += dy * off * ease[i];
      x[i + 1] -= dx * off * ease[i + 1];
      y[i + 1] -= dy * off * ease[i + 1];
    }
  for (let i = 0; i < n; i++) if (ease[i]) most = Math.max(most, Math.abs(x[i] - ox[i]) + Math.abs(y[i] - oy[i]));
  rope.calm = most < 0.03 ? rope.calm + 1 : 0;
  return rope.calm < 40;
}

/** Adds speed, in pixels a second, to the points near a spot. True when it reached any. */
export function pushRope(rope: Rope, at: { x: number; y: number }, reach: number, vx: number, vy: number): boolean {
  let hit = false;
  for (let i = 0; i < rope.x.length; i++) {
    if (!rope.ease[i]) continue;
    const near = 1 - Math.hypot(rope.x[i] - at.x, rope.y[i] - at.y) / reach;
    if (near <= 0) continue;
    rope.ox[i] -= vx * near * STEP;
    rope.oy[i] -= vy * near * STEP;
    hit = true;
  }
  if (hit) rope.calm = 0;
  return hit;
}

/** The rope as an SVG path, rounded between the points. */
export function ropePath({ x, y }: Rope, count = x.length): string {
  let d = `M${x[0].toFixed(1)} ${y[0].toFixed(1)}`;
  for (let i = 1; i < count - 1; i++) {
    const end = i === count - 2;
    const mx = end ? x[i + 1] : (x[i] + x[i + 1]) / 2;
    const my = end ? y[i + 1] : (y[i] + y[i + 1]) / 2;
    d += `Q${x[i].toFixed(1)} ${y[i].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return count === 2 ? `${d}L${x[1].toFixed(1)} ${y[1].toFixed(1)}` : d;
}
