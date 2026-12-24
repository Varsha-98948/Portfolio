/** Stacks bricks into a neat wall on a grid, so the same blocks can make a tower or a tidy pile. */
export interface Brick {
  id: string;
  w: number;
  h: number;
}
export interface Wall {
  w: number;
  h: number;
  /** The left and bottom of every brick, counted up from the ground. */
  at: Record<string, { x: number; y: number }>;
  /** How high the wall is in every column. */
  tops: number[];
}

/** Random, but the same every time, so a project always builds the same tower. */
export function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Always fills the lowest gap, with a brick that fits it exactly when there is one. */
function tryWall(bricks: Brick[], w: number, random: () => number) {
  const tops = Array<number>(w).fill(0);
  const left = bricks.map((b) => ({ b, key: b.w * b.h * (0.35 + random()) })).sort((a, b) => b.key - a.key).map((x) => x.b);
  const at: Wall["at"] = {};
  let holes = 0;
  while (left.length) {
    const low = Math.min(...tops);
    const from = tops.indexOf(low);
    let to = from;
    while (to < w && tops[to] === low) to++;
    const room = to - from;
    let pick = left.findIndex((b) => b.w === room);
    if (pick < 0 || random() < 0.25) {
      const any = left.findIndex((b) => b.w <= room);
      if (any >= 0) pick = any;
    }
    if (pick < 0) {
      // Nothing fits here, so the gap is lost and filled up to its lower neighbour.
      const next = Math.min(from ? tops[from - 1] : Infinity, to < w ? tops[to] : Infinity);
      if (next === Infinity) return null;
      holes += (next - low) * room;
      tops.fill(next, from, to);
      continue;
    }
    const [b] = left.splice(pick, 1);
    at[b.id] = { x: from, y: low };
    tops.fill(low + b.h, from, from + b.w);
  }
  return { at, tops, holes };
}

/** Finding a neat wall takes a moment, so each one is found once. */
const known = new Map<string, Wall>();

/** The neatest wall between two widths. `ideal` is how high it would like to be. */
export function buildWall(bricks: Brick[], narrow: number, wide: number, ideal: number, tries = 90): Wall {
  const key = [narrow, wide, ideal, ...bricks.map((b) => `${b.id}${b.w}x${b.h}`)].join();
  const before = known.get(key);
  if (before) return before;
  const random = seeded(bricks.length * 97 + wide);
  const area = bricks.reduce((sum, b) => sum + b.w * b.h, 0);
  const least = Math.max(narrow, ...bricks.map((b) => b.w));
  let best: Wall | null = null;
  let low = Infinity;
  // It can't get neater than a full rectangle of the right height.
  for (let w = least; w <= Math.max(least, wide) && low > 0; w++)
    for (let i = 0; i < tries; i++) {
      const wall = tryWall(bricks, w, random);
      if (!wall) continue;
      const h = Math.max(...wall.tops);
      const steps = wall.tops.reduce((n, top, x) => n + (x ? Math.abs(top - wall.tops[x - 1]) : 0), 0);
      const cost = wall.holes * 12 + (w * h - area - wall.holes) + steps * 1.5 + Math.max(0, h - ideal) * w * 1.6;
      if (cost < low) {
        low = cost;
        best = { w, h, at: wall.at, tops: wall.tops };
      }
    }
  known.set(key, best!);
  return best!;
}
