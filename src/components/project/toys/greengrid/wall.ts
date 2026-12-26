import { FLIGHT_EVENT, type Flight } from "../../../../lib/aion/flight";
import { makeStage, picture, pull, spring, type Spring, type Stage } from "../stage";
import { REPO, REPO_UNIT, TILES, TILE_UNIT, type Cut } from "./cuts";

const SPRITES = "/assets/images/web/toys";
type Theme = "light" | "dark";
export const wallArt = (t: Theme) => Promise.all([picture(`${SPRITES}/greengrid-tiles-${t}.webp`), picture(`${SPRITES}/greengrid-repo-${t}.webp`)]);

const ROWS = 7;
const DAYS = 52 * ROWS;
/** From this many days on, a run is worth mentioning. */
export const RUN = 7;
/** Well-known practice problems. */
const PROBLEMS = ["Two Sum", "Valid Parentheses", "Climbing Stairs", "Merge Intervals", "Number of Islands", "Binary Search", "Coin Change", "Reverse Linked List", "Word Ladder", "Maximum Subarray"];
/** The box is looked at from a little above. */
const [RISE, DEEP] = [Math.cos((24 * Math.PI) / 180), Math.sin((24 * Math.PI) / 180)];

interface Tile {
  solved: boolean;
  /** 0 is the empty side, 1 the green one. */
  flip: number;
  wait: number;
  /** Which of the four greens, and which one it is changing from. */
  tone: number;
  was: number;
  blend: number;
  hold: number;
  pop: Spring;
  glow: number;
}
interface Card {
  kind: number;
  z: Spring;
  y: number;
  v: number;
  /** In the air, from the tile to the box. */
  fly: { x: number; y: number; t: number; wait: number; spin: number } | null;
}
export interface Run {
  /** The problem that was solved, and how many days in a row that makes. */
  what: string;
  days: number;
  x: number;
  y: number;
  id: number;
}
interface Parts {
  canvas: HTMLCanvasElement;
  still: boolean;
  dark: boolean;
  onCount: (commits: number) => void;
  onRun: (run: Run) => void;
  onFull: (full: boolean) => void;
}
export interface Wall {
  /** The day under a point of the window, counted back from today, or -1. */
  at: (x: number, y: number) => number;
  solve: (day: number) => void;
  hover: (day: number) => void;
  /** Where a day hangs, and how many of the weeks are wholly in view. */
  place: (day: number) => { x: number; y: number; size: number };
  weeks: () => number;
  solved: (day: number) => boolean;
  again: () => void;
  setDark: (dark: boolean) => void;
  stop: () => void;
}

/** The same scatter every time, with today still empty after six good days. */
function habit() {
  let seed = 41;
  const roll = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let on = false;
  return Array.from({ length: DAYS }, (_, i) => {
    on = roll() < (on ? 0.72 : 0.3);
    if (i === 0 || i === 7 || i === 8) return false;
    return i < 7 || on;
  });
}

export function createWall({ canvas, still, dark, onCount, onRun, onFull }: Parts): Wall {
  const root = canvas.closest<HTMLElement>(".days")!;
  let art: Record<Theme, HTMLImageElement[] | null> = { light: null, dark: null };
  let gone = false;
  let tiles: Tile[] = [];
  let cards: Card[] = [];
  let commits = 0;
  let runs = 0;
  let cols = 20;
  let size = 56;
  let edge = 0;
  let top = 6;
  let box = { x: 0, y: 0, k: 0.5 };
  let over = -1;
  const shake = spring(0);

  const runAt = (day: number) => {
    let from = day, to = day;
    while (from > 0 && tiles[from - 1].solved) from--;
    while (to < DAYS - 1 && tiles[to + 1].solved) to++;
    return { from, to, days: to - from + 1 };
  };
  const toneOf = (days: number) => (days < 3 ? 1 : days < RUN ? 2 : 3);
  const middle = (day: number) => {
    const week = Math.floor(day / ROWS);
    return { x: edge - (week + 0.5) * size, y: top + (ROWS - 1 - (day % ROWS) + 0.5) * size };
  };
  const shown = () => Math.min(DAYS, cols * ROWS);

  const begin = () => {
    tiles = habit().map((solved) => ({ solved, flip: solved ? 1 : 0, wait: 0, tone: 0, was: 0, blend: 1, hold: 0, pop: spring(1), glow: 0 }));
    tiles.forEach((t, i) => t.solved && (t.tone = t.was = toneOf(runAt(i).days)));
    commits = tiles.filter((t) => t.solved).length;
    cards = Array.from({ length: 11 }, (_, i) => ({ kind: (i * 2) % 3, z: spring(0), y: 0, v: 0, fly: null }));
    line();
    cards.forEach((c) => (c.z.at = c.z.to));
    onCount(commits);
    onFull(false);
  };
  /** The cards share the length of the box, the newest in front. */
  const line = () => {
    const step = Math.min(0.1, 1.12 / cards.length);
    cards.forEach((c, i) => (c.z.to = -0.56 + i * step));
  };

  const solve = (day: number) => {
    const t = tiles[day];
    if (!t || day >= shown()) return;
    if (t.solved) {
      if (still) return;
      t.pop.v = 3.4;
      stage.wake();
      return;
    }
    t.solved = true;
    t.flip = still ? 1 : 0.001;
    commits++;
    onCount(commits);
    const { from, to, days } = runAt(day);
    const tone = toneOf(days);
    for (let i = from; i <= to; i++) {
      const q = tiles[i];
      // The light runs out from the new tile to both ends.
      q.hold = still ? 0 : 0.36 + Math.abs(i - day) * 0.03;
      q.was = i === day ? tone : q.tone;
      q.tone = tone;
      q.blend = still || i === day ? 1 : 0;
      q.glow = still ? 0 : days >= RUN ? 1 : 0;
    }
    const m = middle(day);
    onRun({ what: PROBLEMS[runs % PROBLEMS.length], days, x: m.x, y: m.y - size * 0.5, id: ++runs });
    cards.push({ kind: commits % 3, z: spring(0.62), y: 0, v: 0, fly: still ? null : { x: m.x, y: m.y, t: 0, wait: 0.2, spin: Math.random() < 0.5 ? -1 : 1 } });
    if (cards.length > 34) cards.shift();
    line();
    if (still) cards.forEach((c) => (c.z.at = c.z.to));
    if (tiles.slice(0, shown()).every((q) => q.solved)) onFull(true);
    stage.wake();
  };

  const lay = ({ w, h }: Stage) => {
    const wide = w >= 700;
    const pad = parseFloat(getComputedStyle(root).paddingLeft) || 20;
    const foot = h - 62;
    let bw: number;
    if (wide) {
      bw = Math.min(390, Math.max(200, w * 0.225));
      size = Math.min(74, (foot - 4) / ROWS);
      top = Math.max(2, (foot - size * ROWS) / 2);
      edge = w - pad - bw - Math.max(78, Math.min(92, w * 0.06));
      box = { x: w - pad - bw / 2, y: top + size * ROWS - 30, k: bw / 2.5 };
    } else {
      size = Math.max(44, Math.min(52, w / 8));
      top = 2;
      edge = w - pad + 4;
      bw = Math.min(210, Math.max(196, w * 0.52));
      box = { x: w / 2, y: foot - 20, k: bw / 2.5 };
    }
    cols = Math.min(52, Math.ceil(edge / size));
    const set = (n: string, v: number) => root.style.setProperty(n, `${v.toFixed(1)}px`);
    set("--bx", box.x);
    set("--by", box.y);
    set("--bw", bw);
    set("--tile", size);
    set("--ex", edge);
    set("--ey", top);
  };

  const put = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, [sx, sy, sw, sh, fx, fy]: Cut, x: number, y: number, k: number) => ctx.drawImage(img, sx, sy, sw, sh, x - fx * k, y - fy * k, sw * k, sh * k);

  const frame = (s: Stage, dt: number) => {
    const { ctx, w, h } = s;
    ctx.clearRect(0, 0, w, h);
    const theme = dark ? "dark" : "light";
    const pictures = art[theme] ?? art.light ?? art.dark;
    if (!pictures) return false;
    let busy = false;

    const turning: number[] = [];
    const cuts = TILES[theme];
    const one = (i: number) => {
      const t = tiles[i];
      const m = middle(i);
      const n = Math.round(t.flip * 8);
      const k = (size / TILE_UNIT) * t.pop.at;
      // The pictures are placed by the middle of the tile as it stands off the wall.
      if (t.blend < 1) put(ctx, pictures[0], cuts[t.was][n], m.x, m.y, k);
      if (t.blend > 0) {
        ctx.globalAlpha = t.blend;
        put(ctx, pictures[0], cuts[t.tone][n], m.x, m.y, k);
        ctx.globalAlpha = 1;
      }
      if (t.glow > 0 && t.hold <= 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.sin(t.glow * Math.PI) * 0.34;
        ctx.fillStyle = "#fff2a0";
        ctx.beginPath();
        ctx.roundRect(m.x - size * 0.44, m.y - size * 0.44, size * 0.88, size * 0.88, size * 0.07);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
    };
    for (let week = cols - 1; week >= 0; week--) {
      for (let r = ROWS - 1; r >= 0; r--) {
        const i = week * ROWS + r;
        const t = tiles[i];
        if (!t) continue;
        t.pop.to = i === over && !t.solved ? 1.07 : 1;
        if (still) t.pop.at = t.pop.to;
        else if (pull(t.pop, dt, 420, 17)) busy = true;
        if (t.hold > 0) {
          t.hold -= dt;
          busy = true;
        } else if (t.blend < 1 || t.glow > 0) {
          t.blend = Math.min(1, t.blend + dt * 5);
          t.glow = Math.max(0, t.glow - dt * 1.7);
          busy = true;
        }
        if (t.solved && t.flip < 1) {
          busy = true;
          t.flip = Math.min(1, t.flip + dt * 2.7);
          if (t.flip === 1) {
            // It lands with a knock that its neighbours feel.
            t.pop.v = -2.4;
            for (const [n, near] of [[i + 1, r < ROWS - 1], [i - 1, r > 0], [i + ROWS, true], [i - ROWS, i >= ROWS]] as const) if (near && tiles[n]) tiles[n].pop.v -= 0.7;
          }
          turning.push(i);
        } else if (t.pop.at > 1.01) turning.push(i);
        else one(i);
      }
    }
    turning.forEach(one);

    if (still) shake.at = 0;
    else if (pull(shake, dt, 420, 16)) busy = true;
    const { x, k } = box;
    const y = box.y + shake.at;
    const q = k / REPO_UNIT;
    const cut = REPO[theme];
    put(ctx, pictures[1], cut.back, x, y - DEEP * 0.75 * k, q);
    for (const c of cards) {
      if (!still && pull(c.z, dt, 190, 24)) busy = true;
      if (c.fly) {
        busy = true;
        const f = c.fly;
        if (f.wait > 0) {
          f.wait -= dt;
          continue;
        }
        f.t += dt * 1.5;
        if (f.t < 1) continue;
        // Over the box. From here it falls in.
        c.fly = null;
        c.y = 1.25;
        c.v = -1.5;
        c.z.at = 0.62;
      }
      if (c.y > 0 || c.v) {
        busy = true;
        c.v -= 17 * dt;
        c.y += c.v * dt;
        if (c.y <= 0) {
          c.y = 0;
          if (c.v < -2.4) shake.v = Math.min(120, shake.v + 60);
          c.v = c.v < -1.4 ? -c.v * 0.22 : 0;
        }
      }
      put(ctx, pictures[1], cut.cards[c.kind], x, y - DEEP * 0.75 * k + c.z.at * DEEP * k - (0.1 + c.y) * RISE * k, q);
    }
    put(ctx, pictures[1], cut.front, x, y - DEEP * 0.75 * k, q);
    for (const c of cards) {
      const f = c.fly;
      if (!f || f.wait > 0) continue;
      const t = f.t;
      const e = t * t * (3 - 2 * t);
      const tx = x, ty = y - DEEP * 0.75 * k + 0.62 * DEEP * k - 1.35 * RISE * k;
      const grow = q * (0.22 + 0.78 * e);
      const px = f.x + (tx - f.x) * e;
      const py = f.y + (ty - f.y) * e - Math.sin(t * Math.PI) * Math.min(110, h * 0.2);
      ctx.save();
      ctx.translate(px, Math.max(34, py));
      ctx.rotate(Math.sin(t * Math.PI) * 0.5 * f.spin);
      const card = cut.cards[c.kind];
      // Held by its middle in the air, by its foot in the box.
      put(ctx, pictures[1], card, 0, card[3] * 0.5 * grow * (1 - e), grow);
      ctx.restore();
    }
    return busy;
  };

  begin();
  const stage = makeStage(canvas, { size: lay, frame });
  const fetchArt = async (t: Theme) => {
    art[t] = await wallArt(t);
    if (!gone) stage.wake();
  };
  void fetchArt(dark ? "dark" : "light");
  // Today's square turns over by itself, so the idea is there before anyone plays.
  let opening = window.setTimeout(() => solve(0), still ? 0 : 1100);

  let last = 0;
  const at = (cx: number, cy: number) => {
    const b = canvas.getBoundingClientRect();
    const week = Math.floor((edge - (cx - b.left)) / size);
    const row = Math.floor((cy - b.top - top) / size);
    return week < 0 || week >= cols || row < 0 || row >= ROWS ? -1 : week * ROWS + (ROWS - 1 - row);
  };
  const onFly = (e: Event) => {
    if (still || !stage.seen()) return;
    const f = (e as CustomEvent<Flight>).detail;
    const now = performance.now();
    const day = at(f.x, f.y);
    if (day < 0 || tiles[day].solved || now - last < 70) return;
    last = now;
    solve(day);
  };
  window.addEventListener(FLIGHT_EVENT, onFly);

  return {
    at,
    solve,
    hover(day) {
      if (over === day) return;
      over = day;
      stage.wake();
    },
    place: (day) => ({ ...middle(day), size }),
    weeks: () => Math.min(52, Math.floor(edge / size)),
    solved: (day) => tiles[day]?.solved ?? false,
    again() {
      begin();
      stage.wake();
    },
    setDark(next) {
      if (dark === next) return;
      dark = next;
      if (art[dark ? "dark" : "light"]) stage.wake();
      else void fetchArt(dark ? "dark" : "light");
    },
    stop() {
      gone = true;
      window.clearTimeout(opening);
      opening = 0;
      window.removeEventListener(FLIGHT_EVENT, onFly);
      stage.stop();
    },
  };
}
