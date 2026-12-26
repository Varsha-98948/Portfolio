import { FLIGHT_EVENT, type Flight } from "../../../../lib/aion/flight";
import { makeStage, picture, pull, sheet, spring, type Spring, type Stage } from "../stage";
import { TOWN, TOWN_UNIT, VANS, VAN_UNIT, type Cut } from "./cuts";
import { ROOM, STOPS, replan, way, type Colour, type Stop, type Town, type Van } from "./plan";

const SPRITES = "/assets/images/web/toys";
type Theme = "light" | "dark";
export const townArt = (t: Theme) => Promise.all([picture(`${SPRITES}/pravaaha-town-${t}.webp`), picture(`${SPRITES}/pravaaha-vans-${t}.webp`)]);

/** The board is seen from this high up, so things further down the table look shorter by this much. */
const FLAT = 0.79;
const PAINTS: Record<Colour, string> = { red: "#a8233f", gold: "#e5a02c", blue: "#6aa6cb" };
const LOOK = {
  light: { road: "#f4edda", line: "#d9cfae", kerb: "#ded6b8", grass: ["#c6d199", "#b5c386"], water: ["#8fc3d6", "#74aec6"], edge: ["#9b6b45", "#6e4527"], ink: "#1f2d07" },
  dark: { road: "#57523f", line: "#7d7558", kerb: "#3f3d2c", grass: ["#3d4a26", "#313d1e"], water: ["#27495c", "#1d3a4b"], edge: ["#5a3524", "#331c14"], ink: "#fff0d2" },
} as const;

/** How many units wide each house is, without its shadow. */
const WIDE: Record<string, number> = { a: 1.32, b: 1.08, c: 1.45, d: 1.38, e: 1.13, park: 1.4, depot: 2.1 };

export interface Line {
  node: number;
  colour: Colour | null;
  first: Colour | null;
  done: boolean;
  /** Same van, but it has to drive another way there now. */
  detour: boolean;
  why?: Stop["why"];
}
export interface News {
  lines: Line[];
  /** What the last change came to. */
  change: { moved: number; detours: number; lost: number } | null;
  /** Something has gone wrong since the morning. */
  upset: boolean;
  over: boolean;
}
interface Parts {
  canvas: HTMLCanvasElement;
  town: Town;
  phone: boolean;
  roads: (HTMLElement | null)[];
  vans: (HTMLElement | null)[];
  onNews: (news: News) => void;
  still: boolean;
  dark: boolean;
}
export interface Day {
  shut: (road: number) => boolean;
  breakVan: (van: number) => boolean;
  hint: (road: number | null) => void;
  again: () => void;
  setDark: (dark: boolean) => void;
  stop: () => void;
}

interface Wheels {
  /** Crossings still to pass. It is somewhere between the first two. */
  path: number[];
  gone: number;
  x: number;
  y: number;
  turn: number;
  wait: number;
  hop: Spring;
  smoke: number;
  /** In front of the depot they stand side by side. This is its place in the row, and how far from the middle it is now. */
  slot: number;
  apart: number;
  /** On its first road, where it leaves its place in the row. */
  leaving: boolean;
  /** 1 on the road, 0 inside the depot. */
  seen: number;
}
interface Puff { x: number; y: number; vx: number; vy: number; r: number; age: number }

export function createDay({ canvas, town, phone, roads: roadEls, vans: vanEls, onNews, still, dark }: Parts): Day {
  const kind = phone ? "phone" : "wide";
  const COLOURS: Colour[] = ["red", "gold", "blue"];
  let art: Record<Theme, HTMLImageElement[] | null> = { light: null, dark: null };
  let gone = false;
  let ground: ReturnType<typeof sheet> | null = null;
  /** Pixels to a unit, for houses and for vans. */
  let unit = 60;
  let car = 40;
  let at: { x: number; y: number }[] = [];
  let board = { x: 0, y: 0, w: 0, h: 0 };
  let props: { cut: string; x: number; y: number; k: number }[] = [];
  let hinted: number | null = null;

  let vans: Van[] = [];
  let stops: Stop[] = [];
  let wheels: Wheels[] = [];
  /** The crossings each van will pass after the ones it is driving to now. */
  let later: number[][] = [];
  let grow = 1;
  let upset = false;
  let last: News["change"] = null;
  let detours = new Set<number>();
  /** A ring round one van says that it can be pressed. It stops as soon as something has been. */
  let ring = 0;
  /** How long everyone has been back. */
  let rest = 0;
  const pins = STOPS[kind].map(() => ({ pop: spring(1), say: 0, word: "" }));
  const bars = town.roads.map(() => spring(0));
  const puffs: Puff[] = [];
  let started = false;

  /** Three lines side by side fit on a road. */
  const laneOf = (i: number) => (i - 1) * (phone ? 5 : 7);

  const morning = (again = false) => {
    town.roads.forEach((r, i) => {
      r.shut = false;
      bars[i].to = 0;
    });
    stops = STOPS[kind].map((node) => ({ node, van: null, first: null, done: false }));
    vans = COLOURS.map((colour, i) => ({ colour, room: ROOM[kind][i], broken: false, at: town.depot, todo: [], now: null }));
    wheels = vans.map((_, i) => ({ path: [town.depot], gone: 0, x: 0, y: 0, turn: 0, wait: 1.4 + i, hop: spring(0), smoke: 0, slot: 0, apart: 0, leaving: false, seen: started || again ? 0 : 1 }));
    upset = false;
    last = null;
    detours = new Set();
    ring = 0;
    rest = 0;
    pins.forEach((p) => (p.say = 0));
    replan(town, vans, stops);
    lineUp();
    if (still) {
      // Mid-morning: every van has done one delivery and stands at the door.
      vans.forEach((v, i) => {
        const first = v.todo[0];
        if (first === undefined) return;
        stops[first].done = true;
        v.at = stops[first].node;
        wheels[i].path = [v.at];
      });
      replan(town, vans, stops);
    }
    draw(true);
  };

  /**
   * Whoever drives left stands on the left, and whoever drives right on the right. The one on the outside leaves
   * first, so no van ever has to pass through another.
   */
  const lineUp = () => {
    const way1 = vans.map((v) => {
      const to = v.todo.length ? way(town, town.depot, stops[v.todo[0]].node) : null;
      return to && at.length ? Math.sign(at[to[1]].x - at[town.depot].x) : 0;
    });
    const row = vans.map((_, i) => i).sort((a, b) => way1[a] - way1[b]);
    const left = row.filter((i) => way1[i] < 0);
    const right = row.filter((i) => way1[i] >= 0).reverse();
    row.forEach((i, place) => (wheels[i].slot = wheels[i].apart = (place - 1) * car * 1.35));
    left.forEach((i, n) => (wheels[i].wait = 1.4 + n * 1.7));
    right.forEach((i, n) => (wheels[i].wait = 2.1 + n * 1.7));
  };

  const news = () =>
    onNews({
      upset,
      change: last,
      over: upset && stops.every((s) => s.done || s.van === null),
      lines: stops.map((s, i) => ({ node: s.node, colour: s.van === null ? null : vans[s.van].colour, first: s.first === null ? null : vans[s.first].colour, done: s.done, detour: detours.has(i), why: s.why })),
    });

  /** The way to every delivery a van still has to do, one after the other. */
  const legs = (v: Van, from: number) => {
    const out: { stop: number; path: number[] }[] = [];
    for (const s of v.todo) {
      const path = way(town, from, stops[s].node);
      if (!path) continue;
      out.push({ stop: s, path });
      from = stops[s].node;
    }
    return out;
  };

  /** What comes after the delivery van i is driving to. */
  const look = (i: number) => {
    const v = vans[i], path = wheels[i].path;
    later[i] = v.broken ? [] : legs({ ...v, todo: v.todo.filter((s) => s !== v.now) }, path[path.length - 1]).flatMap((l) => l.path.slice(1));
  };

  /** Works out where each van goes next, and the lines that show it. */
  const draw = (fresh: boolean) => {
    vans.forEach((v, i) => {
      const w = wheels[i];
      const moving = w.path.length > 1;
      const target = v.now ?? null;
      const goal = target !== null ? stops[target].node : moving || v.todo.length ? null : town.depot;
      if (v.broken) return;
      if (target !== null || (moving && !v.todo.length)) {
        const on = way(town, v.at, goal ?? town.depot);
        w.path = moving ? [w.path[0], v.at, ...(on ?? [v.at]).slice(1)] : on ?? [v.at];
      } else if (moving) w.path = [w.path[0], v.at];
    });
    vans.forEach((_, i) => look(i));
    if (fresh) grow = still ? 1 : 0;
  };

  const change = (event: () => void) => {
    const roadsTo = () => new Map(vans.flatMap((v) => legs(v, v.at)).map((l) => [l.stop, l.path.join()]));
    const was = stops.map((s) => s.van);
    const before = roadsTo();
    event();
    upset = true;
    ring = -1;
    replan(town, vans, stops);
    const after = roadsTo();
    last = { moved: 0, detours: 0, lost: 0 };
    stops.forEach((s, i) => {
      if (s.done) return;
      if (s.van === was[i]) {
        // The same van may still have to go round.
        if (s.van !== null && before.get(i) !== after.get(i)) {
          detours.add(i);
          last!.detours++;
        }
        return;
      }
      detours.delete(i);
      last![s.van === null ? "lost" : "moved"]++;
      pins[i].pop.v -= 9;
      pins[i].say = 3;
      pins[i].word = s.van === null ? "Can't be served" : "Moved";
    });
    draw(true);
    news();
    stage.wake();
  };

  const step = (dt: number) => {
    let busy = false;
    vans.forEach((v, i) => {
      const w = wheels[i];
      if (pull(w.hop, dt, 300, 13)) busy = true;
      if (v.broken) {
        if (w.smoke > 0) {
          w.smoke -= dt;
          busy = true;
          if (Math.random() < dt * 16) puffs.push({ x: w.x + Math.cos(w.turn) * car * 0.4, y: w.y + Math.sin(w.turn) * car * 0.3 - car * 0.4, vx: 6 + Math.random() * 14, vy: -26 - Math.random() * 16, r: 3 + Math.random() * 3, age: 0 });
        }
        return;
      }
      if (still) return;
      if (w.wait > 0) {
        w.wait -= dt;
        busy = true;
        return;
      }
      if (w.path.length < 2) {
        // Standing at a crossing: either a door, or time for the next one.
        if (v.now !== null && stops[v.now].node === v.at) {
          stops[v.now].done = true;
          pins[v.now].pop.v += 7;
          pins[v.now].say = 0;
          v.todo = v.todo.filter((s) => s !== v.now);
          v.now = null;
          w.wait = 0.55;
          w.hop.v += 90;
          draw(false);
          news();
          busy = true;
          return;
        }
        if (v.todo.length) v.now = v.todo[0];
        const to = v.now !== null ? stops[v.now].node : town.depot;
        if (to === v.at) {
          if (v.now !== null) busy = true;
          return;
        }
        const next = way(town, v.at, to);
        if (!next) return;
        w.leaving = v.at === town.depot;
        w.path = next;
        w.gone = 0;
        look(i);
        v.at = next[1];
        busy = true;
        return;
      }
      busy = true;
      const from = at[w.path[0]], to = at[w.path[1]];
      const long = Math.hypot(to.x - from.x, (to.y - from.y) / FLAT);
      w.gone += (phone ? 46 : 62) * dt;
      if (w.gone >= long) {
        w.gone -= long;
        w.path.shift();
        w.leaving = false;
        if (w.path.length > 1) v.at = w.path[1];
        else {
          w.gone = 0;
          if (v.now === null && !v.todo.length && v.at === town.depot) news();
        }
      }
    });
    vans.forEach((v, i) => {
      const w = wheels[i];
      const from = at[w.path[0]], to = at[w.path[1] ?? w.path[0]];
      if (!from) return;
      const long = Math.hypot(to.x - from.x, (to.y - from.y) / FLAT) || 1;
      const t = Math.min(1, w.gone / long);
      if (to !== from) {
        const aim = Math.atan2((to.y - from.y) / FLAT, to.x - from.x);
        let off = ((aim - w.turn + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        if (off < -Math.PI) off += Math.PI * 2;
        w.turn += off * Math.min(1, dt * 11);
      }
      const parked = w.path.length < 2 && v.at === town.depot && !v.broken;
      // Whoever has finished drives into the depot, and comes out again when there is work.
      const inside = parked && !v.todo.length && v.now === null;
      if (w.seen !== (inside ? 0 : 1)) {
        w.seen = inside ? Math.max(0, w.seen - dt * 2.4) : Math.min(1, w.seen + dt * 3);
        busy = true;
      }
      if (parked) w.apart += ((inside ? 0 : w.slot) - w.apart) * Math.min(1, dt * 3.4);
      else w.apart = w.leaving ? w.slot * (1 - t) : 0;
      // It rides on its own line.
      w.x = from.x + (to.x - from.x) * t + w.apart + laneOf(i);
      w.y = from.y + (to.y - from.y) * t + laneOf(i) - (1 - w.seen) * car * 0.6;
      if (parked) w.turn += (0 - w.turn) * Math.min(1, dt * 6);
    });
    // As long as nobody has touched anything, the day simply starts over.
    if (!still && !upset && stops.every((s) => s.done)) {
      busy = true;
      if (wheels.every((w) => w.seen === 0) && (rest += dt) > 1.2) {
        morning();
        news();
      }
    }
    return busy;
  };

  /* ---------- the picture ---------- */
  const lay = (s: Stage) => {
    const { w, h } = s;
    const css = getComputedStyle(canvas);
    const pad = parseFloat(css.scrollMarginLeft) || 20;
    const paper = parseFloat(css.scrollMarginRight) || 0;
    const low = parseFloat(css.scrollMarginBottom) || 60;
    // The signs and vans of the top row stick out above the board.
    const head = phone ? 24 : 30;
    board = { x: pad, y: head, w: w - pad * 2 - paper, h: Math.min(h - low - head - 18, 640) };
    const mx = phone ? 26 : 44;
    const my = phone ? 24 : 34;
    at = town.nodes.map((n) => ({ x: board.x + mx + n.x * (board.w - mx * 2), y: board.y + my + n.y * (board.h - my * 2) }));
    town.roads.forEach((r) => (r.long = Math.hypot(at[r.a].x - at[r.b].x, (at[r.a].y - at[r.b].y) / FLAT)));
    const lane = phone ? 24 : 32;
    car = phone ? 25 : Math.min(38, board.w / 24);

    // One house, a pair of trees or a park to a block, as large as fits.
    const fits = (lot: { w: number; h: number }, cut: string) => Math.min(lot.w / WIDE[cut], (lot.h + 10) / (TOWN.light[cut][3] / TOWN_UNIT - 0.12));
    props = [];
    const kinds = ["a", "d", "e", "c", "park", "b"];
    let turn = 0;
    unit = Infinity;
    const lots: { x: number; y: number; w: number; h: number; cut: string }[] = [];
    for (let r = 0; r < town.rows - 1; r++)
      for (let c = 0; c < town.cols - 1; c++) {
        if (c === town.river) continue;
        const a = at[r * town.cols + c], b = at[(r + 1) * town.cols + c + 1];
        const lot = { x: (a.x + b.x) / 2, y: b.y - lane / 2 - 5, w: b.x - a.x - lane - 6, h: b.y - a.y - lane - 2 };
        const isDepot = r * town.cols + c + town.cols === town.depot;
        const cut = isDepot ? "depot" : kinds[(turn += c % 2 ? 1 : 2) % kinds.length];
        lots.push({ ...lot, cut });
        if (!isDepot) unit = Math.min(unit, fits(lot, cut));
      }
    for (const l of lots) {
      const wide = WIDE[l.cut];
      const k = Math.min(fits(l, l.cut), unit * 1.24);
      const spare = l.w - wide * k;
      const shift = l.cut === "c" ? -0.32 * k : 0;
      const many = l.cut !== "depot" && spare > unit * 0.6;
      props.push({ cut: l.cut, x: l.x + shift - (many ? spare / 2 - 2 : 0), y: l.y - (l.cut === "park" ? l.h * 0.22 : l.cut === "depot" ? k * 0.12 : k * 0.1), k });
      if (many) {
        const other = spare > unit * 1.5 ? "e" : l.w % 2 > 1 ? "tree" : "poplar";
        props.push({ cut: other, x: l.x + (wide * k) / 2 + (other === "e" ? 0.05 * k : 0), y: l.y - k * 0.12, k: other === "e" ? k * 0.94 : k });
        if (other !== "e" && spare > unit * 1.02) props.push({ cut: "tree", x: l.x + (wide * k) / 2 + 0.36 * k, y: l.y - k * 0.5, k: k * 0.85 });
      }
    }
    // Trees along the river.
    const half = (at[town.river + 1].x - at[town.river].x) / 2 - lane / 2;
    if (half > unit * 0.6)
      for (let r = 0; r < town.rows - 1; r++)
        for (const side of [-1, 1]) props.push({ cut: (r + side) % 2 ? "poplar" : "tree", x: at[town.river].x + lane / 2 + half + side * (half - unit * 0.24), y: at[(r + 1) * town.cols].y - lane - r * 9 - (side > 0 ? 14 : 0), k: unit * 0.9 });
    props.sort((a, b) => a.y - b.y);

    paintGround(s, lane);
    town.roads.forEach((r, i) => {
      const el = roadEls[i];
      if (el) el.style.transform = `translate(${((at[r.a].x + at[r.b].x) / 2 - 22).toFixed(1)}px, ${((at[r.a].y + at[r.b].y) / 2 - 22).toFixed(1)}px)`;
    });
  };

  const riverX = (y: number) => {
    const a = at[town.river].x, b = at[town.river + 1].x;
    return (a + b) / 2 + Math.sin((y - board.y) / board.h * 7) * (b - a) * (phone ? 0.06 : 0.09);
  };

  const paintGround = (s: Stage, lane: number) => {
    const look = LOOK[dark ? "dark" : "light"];
    ground = sheet(s.w, s.h, s.sharp);
    const { ctx } = ground;
    const { x, y, w, h } = board;
    const thick = phone ? 11 : 16;
    // The table board, its front edge, and its shadow on the wall.
    ctx.save();
    ctx.shadowColor = "rgba(40, 24, 12, 0.5)";
    ctx.shadowBlur = 34 * s.sharp;
    ctx.shadowOffsetY = 20 * s.sharp;
    ctx.fillStyle = look.edge[1];
    ctx.beginPath();
    ctx.roundRect(x, y + thick, w, h, 14);
    ctx.fill();
    ctx.restore();
    const edge = ctx.createLinearGradient(0, y + h - 6, 0, y + h + thick);
    edge.addColorStop(0, look.edge[0]);
    edge.addColorStop(1, look.edge[1]);
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.roundRect(x, y + thick, w, h, 14);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fillStyle = look.road;
    ctx.fill();
    ctx.clip();

    const block = (l: number, t: number, r: number, b: number, round = 7) => {
      if (r - l < 6 || b - t < 6) return;
      ctx.fillStyle = "rgba(60, 40, 20, 0.2)";
      ctx.beginPath();
      ctx.roundRect(l, t + 2.5, r - l, b - t, round);
      ctx.fill();
      ctx.fillStyle = look.kerb;
      ctx.beginPath();
      ctx.roundRect(l, t, r - l, b - t, round);
      ctx.fill();
      const g = ctx.createLinearGradient(l, t, r, b);
      g.addColorStop(0, look.grass[0]);
      g.addColorStop(1, look.grass[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(l + 4, t + 4, r - l - 8, b - t - 8, round - 2);
      ctx.fill();
    };
    // The strip around the town, then each block. Where a road was never built two blocks grow together.
    const { cols, rows } = town;
    const half = lane / 2;
    const L = x - 20, R = x + w + 20, T = y - 20, B = y + h + 20;
    const nx = (c: number) => at[c].x, ny = (r: number) => at[r * cols].y;
    block(L, T, R, ny(0) - half);
    block(L, ny(rows - 1) + half, R, B);
    block(L, T, nx(0) - half, B);
    block(nx(cols - 1) + half, T, R, B);
    const has = (a: number, b: number) => town.roads.some((q) => q.a === a && q.b === b);
    for (let r = 0; r < rows - 1; r++)
      for (let c = 0; c < cols - 1; c++) {
        const n = r * cols + c;
        block(nx(c) + half, ny(r) + half, nx(c + 1) - half, ny(r + 1) - half);
        if (c < cols - 2 && !has(n + 1, n + 1 + cols) && c + 1 > 0) block(nx(c) + half, ny(r) + half, nx(c + 2) - half, ny(r + 1) - half);
        if (r < rows - 2 && !has(n + cols, n + cols + 1)) block(nx(c) + half, ny(r) + half, nx(c + 1) - half, ny(r + 2) - half);
      }

    // The dashes down the middle of each road.
    ctx.strokeStyle = look.line;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 8]);
    for (const q of town.roads) {
      const a = at[q.a], b = at[q.b];
      const long = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / long, uy = (b.y - a.y) / long;
      ctx.beginPath();
      ctx.moveTo(a.x + ux * half * 1.2, a.y + uy * half * 1.2);
      ctx.lineTo(b.x - ux * half * 1.2, b.y - uy * half * 1.2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // The river, and a bridge wherever a road crosses it.
    const wide = phone ? 24 : 38;
    const course = () => {
      ctx.beginPath();
      for (let q = T; q <= B; q += 8) ctx.lineTo(riverX(q), q);
    };
    ctx.lineCap = "round";
    for (const [colour, much] of [[look.kerb, wide + 8], [look.water[1], wide], [look.water[0], wide - 9]] as [string, number][]) {
      course();
      ctx.strokeStyle = colour;
      ctx.lineWidth = much;
      ctx.stroke();
    }
    ctx.strokeStyle = dark ? "rgba(255, 220, 160, 0.16)" : "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.5;
    for (let q = y + 20; q < y + h - 10; q += 38) {
      ctx.beginPath();
      ctx.moveTo(riverX(q) - 6 + (q % 3) * 4, q);
      ctx.quadraticCurveTo(riverX(q) - 2 + (q % 3) * 4, q - 4, riverX(q) + 3 + (q % 3) * 4, q);
      ctx.stroke();
    }
    for (const q of town.roads) {
      if (!q.bridge) continue;
      const by = at[q.a].y, bx = riverX(by), bw = wide + 22;
      ctx.fillStyle = "rgba(30, 20, 10, 0.3)";
      ctx.fillRect(bx - bw / 2 + 4, by - half + 6, bw, lane);
      ctx.fillStyle = dark ? "#6a4a34" : "#c79a68";
      ctx.fillRect(bx - bw / 2, by - half - 1, bw, lane + 2);
      ctx.strokeStyle = "rgba(60, 30, 10, 0.32)";
      ctx.lineWidth = 1;
      for (let p = -bw / 2 + 5; p < bw / 2; p += 5.5) {
        ctx.beginPath();
        ctx.moveTo(bx + p, by - half);
        ctx.lineTo(bx + p, by + half);
        ctx.stroke();
      }
      for (const side of [-1, 1]) {
        ctx.fillStyle = dark ? "#8a6244" : "#8a5a3c";
        ctx.fillRect(bx - bw / 2 - 2, by + side * half - (side < 0 ? 5 : 2), bw + 4, 5);
      }
    }
    if (dark) {
      const g = ctx.createRadialGradient(x + w * 0.42, y + h * 0.45, 0, x + w * 0.42, y + h * 0.45, w * 0.62);
      g.addColorStop(0, "rgba(255, 200, 120, 0.16)");
      g.addColorStop(1, "rgba(10, 6, 10, 0.35)");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
    ctx.strokeStyle = dark ? "rgba(255, 220, 170, 0.22)" : "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, 13);
    ctx.stroke();
  };

  const put = (ctx: CanvasRenderingContext2D, from: HTMLImageElement, [sx, sy, sw, sh, fx, fy]: Cut, x: number, y: number, k: number) =>
    ctx.drawImage(from, sx, sy, sw, sh, x - fx * k, y - fy * k, sw * k, sh * k);

  /**
   * A painted line along the way a van will take. The roads run straight across and straight down, so moving
   * every point by the same bit keeps each colour in its own lane, round corners too.
   */
  const drawRoute = (ctx: CanvasRenderingContext2D, i: number) => {
    const v = vans[i], w = wheels[i];
    if (v.broken || !v.todo.length) return;
    const all = [{ x: w.x, y: w.y }, ...[...w.path.slice(1), ...later[i]].map((n) => ({ x: at[n].x + laneOf(i), y: at[n].y + laneOf(i) }))];
    const total = all.slice(1).reduce((n, p, k) => n + Math.hypot(p.x - all[k].x, p.y - all[k].y), 0);
    const until = total * grow;
    ctx.beginPath();
    ctx.moveTo(all[0].x, all[0].y);
    let run = 0;
    for (let k = 1; k < all.length && run < until; k++) {
      const from = all[k - 1], to = all[k];
      const long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      const t = Math.min(1, (until - run) / long);
      ctx.lineTo(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
      run += long;
    }
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.strokeStyle = dark ? "rgba(16, 8, 14, 0.55)" : "rgba(60, 40, 20, 0.3)";
    ctx.lineWidth = phone ? 4.8 : 6.4;
    ctx.stroke();
    ctx.strokeStyle = PAINTS[COLOURS[i]];
    ctx.lineWidth = phone ? 3.2 : 4.4;
    ctx.stroke();
  };

  /** A cream sign on the building every van sets out from. */
  const drawDepot = (ctx: CanvasRenderingContext2D) => {
    const p = props.find((q) => q.cut === "depot");
    if (!p) return;
    ctx.font = `${phone ? 13 : 17}px Rakkas, Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const w = ctx.measureText("Depot").width + (phone ? 12 : 18), h = phone ? 17 : 23;
    const y = p.y - p.k * 0.62;
    ctx.fillStyle = "rgba(30, 14, 8, 0.35)";
    ctx.fillRect(p.x - w / 2 + 2, y - h / 2 + 3, w, h);
    ctx.fillStyle = dark ? "#f3e3c8" : "#fffaf0";
    ctx.fillRect(p.x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = "#2a1408";
    ctx.fillText("Depot", p.x, y + (phone ? 4.5 : 6));
  };

  const drawPin = (ctx: CanvasRenderingContext2D, i: number) => {
    const s = stops[i], p = pins[i];
    const n = at[s.node];
    const r = (phone ? 10.5 : 13.5) * Math.max(0.2, p.pop.at);
    // On its own van's line, right where that comes to the door.
    const lane = s.van === null ? 0 : laneOf(s.van);
    const x = n.x + lane, top = n.y + lane;
    if (s.done && art[dark ? "dark" : "light"]) put(ctx, art[dark ? "dark" : "light"]![1], VANS[dark ? "dark" : "light"].parcel, x + r + (phone ? 6 : 9), top + r, (phone ? 28 : 38) / VAN_UNIT);
    const colour = s.van === null ? "#7c7568" : PAINTS[vans[s.van].colour];
    ctx.fillStyle = "rgba(40, 14, 10, 0.4)";
    ctx.beginPath();
    ctx.arc(x + 1, top + 2.2, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, top, r, 0, 7);
    ctx.fill();
    ctx.fillStyle = s.done ? colour : "#fffaf0";
    ctx.beginPath();
    ctx.arc(x, top, r * 0.76, 0, 7);
    ctx.fill();
    ctx.fillStyle = s.done ? (s.van !== null && vans[s.van].colour === "red" ? "#fff3df" : "#2a1408") : "#2a1408";
    ctx.font = `${r * 1.28}px Rakkas, Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(String(i + 1), x, top + r * 0.42);
    if (s.van === null && !s.done) {
      ctx.strokeStyle = "#c43a2e";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(x, top, r, 0, 7);
      ctx.moveTo(x - r * 0.7, top + r * 0.7);
      ctx.lineTo(x + r * 0.7, top - r * 0.7);
      ctx.stroke();
    }
    if (p.say > 0) {
      ctx.font = `640 ${phone ? 12.5 : 14}px Familjen, sans-serif`;
      const w = ctx.measureText(p.word).width + 16;
      // Above the sign, or beside it when there is no room above.
      const tight = top - r - 27 < 2;
      const lx = Math.min(board.x + board.w - w - 4, Math.max(board.x + 4, tight ? x + r + 6 : x - w / 2)), ly = tight ? top - 11 : top - r - 27;
      ctx.globalAlpha = Math.min(1, p.say * 3);
      ctx.fillStyle = "rgba(40, 14, 10, 0.3)";
      ctx.fillRect(lx + 2, ly + 3, w, 22);
      ctx.fillStyle = "#fffaf0";
      ctx.fillRect(lx, ly, w, 22);
      ctx.fillStyle = s.van === null ? "#a02318" : "#1f2d07";
      ctx.textAlign = "left";
      ctx.fillText(p.word, lx + 8, ly + 15.5);
      ctx.globalAlpha = 1;
    }
  };

  const frame = (s: Stage, dt: number) => {
    const { ctx } = s;
    ctx.clearRect(0, 0, s.w, s.h);
    const theme: Theme = dark ? "dark" : "light";
    if (!ground || !at.length) return false;
    ctx.drawImage(ground.canvas, 0, 0, s.w, s.h);
    let busy = started && step(dt);
    const pictures = art[theme];
    if (!pictures) return false;
    if (grow < 1) {
      grow = Math.min(1, grow + dt * 0.95);
      busy = true;
    }

    if (hinted !== null && !town.roads[hinted].shut) {
      const q = town.roads[hinted];
      ctx.strokeStyle = dark ? "rgba(255, 214, 140, 0.5)" : "rgba(168, 35, 63, 0.3)";
      ctx.lineCap = "butt";
      ctx.lineWidth = phone ? 20 : 26;
      const half = phone ? 13 : 17;
      const a = at[q.a], b = at[q.b], long = Math.hypot(b.x - a.x, b.y - a.y);
      ctx.beginPath();
      ctx.moveTo(a.x + ((b.x - a.x) / long) * half, a.y + ((b.y - a.y) / long) * half);
      ctx.lineTo(b.x - ((b.x - a.x) / long) * half, b.y - ((b.y - a.y) / long) * half);
      ctx.stroke();
    }
    vans.forEach((_, i) => drawRoute(ctx, i));

    // No house stands on a road, so what drives there is drawn after them and never lies in their shadow.
    for (const p of props) put(ctx, pictures[0], TOWN[theme][p.cut], p.x, p.y, p.k / TOWN_UNIT);
    drawDepot(ctx);
    const things: { y: number; go: () => void }[] = [];
    vans.forEach((v, i) => {
      const w = wheels[i];
      if (w.seen === 0) return;
      things.push({
        y: w.y + 4,
        go: () => {
          ctx.globalAlpha = w.seen;
          const heading = ((Math.round(w.turn / (Math.PI / 8)) % 16) + 16) % 16;
          if (dark && !v.broken) {
            const lx = w.x + Math.cos(w.turn) * car * 1.35, ly = w.y + Math.sin(w.turn) * car * 1.35 * FLAT;
            const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, car);
            g.addColorStop(0, "rgba(255, 220, 150, 0.5)");
            g.addColorStop(1, "rgba(255, 200, 120, 0)");
            ctx.fillStyle = g;
            ctx.fillRect(lx - car, ly - car, car * 2, car * 2);
          }
          put(ctx, pictures[1], VANS[theme][v.colour + heading], w.x, w.y - Math.max(0, w.hop.at), car / VAN_UNIT);
          ctx.globalAlpha = 1;
          if (v.broken) {
            ctx.fillStyle = "#ffb52e";
            ctx.strokeStyle = "#3b1a0c";
            ctx.lineWidth = 2;
            ctx.lineJoin = "round";
            const tx = w.x, ty = w.y - car * 1.12, q = phone ? 9 : 12;
            ctx.beginPath();
            ctx.moveTo(tx, ty - q);
            ctx.lineTo(tx + q, ty + q * 0.75);
            ctx.lineTo(tx - q, ty + q * 0.75);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#3b1a0c";
            ctx.fillRect(tx - 1.2, ty - q * 0.4, 2.4, q * 0.62);
            ctx.fillRect(tx - 1.2, ty + q * 0.36, 2.4, 2.2);
          }
        },
      });
    });
    town.roads.forEach((q, i) => {
      if (pull(bars[i], dt, 330, 17)) busy = true;
      if (!q.shut && bars[i].at < 0.05) return;
      const x = (at[q.a].x + at[q.b].x) / 2, y = (at[q.a].y + at[q.b].y) / 2;
      const up = q.a + 1 === q.b;
      things.push({
        y: y + (up ? 9 : 2),
        go: () => {
          ctx.globalAlpha = Math.max(0, Math.min(1, bars[i].at * 2));
          const k = ((phone ? 40 : 50) / VAN_UNIT) * (up ? 0.86 : 0.9);
          // Dropped in from above.
          put(ctx, pictures[1], VANS[theme].barrier, x, y + (up ? 7 : 3) - Math.max(0, 1 - bars[i].at) * 60 * (q.shut ? 1 : 0), k);
          ctx.globalAlpha = 1;
        },
      });
    });
    stops.forEach((_, i) => {
      if (pull(pins[i].pop, dt, 260, 12)) busy = true;
      if (pins[i].say > 0) {
        pins[i].say -= dt;
        busy = true;
      }
    });
    things.sort((a, b) => a.y - b.y).forEach((t) => t.go());
    if (ring >= 0 && !still) {
      ring += dt;
      busy = true;
      const w = wheels[1], t = (ring % 2.2) / 1.1;
      if (ring > 2 && t < 1) {
        ctx.strokeStyle = dark ? `rgba(255, 226, 170, ${1 - t})` : `rgba(31, 45, 7, ${1 - t})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w.x, w.y - car * 0.3, car * (0.7 + t * 0.7), 0, 7);
        ctx.stroke();
      }
    }
    // The numbers are what the list refers to, so nothing may cover them.
    stops.map((_, i) => i).sort((a, b) => at[stops[a].node].y - at[stops[b].node].y).forEach((i) => drawPin(ctx, i));

    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dt;
      if (p.age > 1.6) {
        puffs.splice(i, 1);
        continue;
      }
      busy = true;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = `rgba(${dark ? "150, 140, 140" : "70, 66, 62"}, ${0.42 * (1 - p.age / 1.6)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + p.age * 9, 0, 7);
      ctx.fill();
    }
    vans.forEach((_, i) => {
      const el = vanEls[i];
      if (!el) return;
      el.style.pointerEvents = wheels[i].seen < 0.5 ? "none" : "";
      el.style.transform = `translate(${(wheels[i].x - 24).toFixed(1)}px, ${(wheels[i].y - 24 - car * 0.35).toFixed(1)}px)`;
    });
    return busy;
  };

  const stage = makeStage(canvas, {
    size: (s) => {
      lay(s);
      if (!started) return;
      draw(false);
    },
    frame,
  });
  const fetchArt = async (t: Theme) => {
    art[t] = await townArt(t);
    if (!gone) stage.wake();
  };
  // Lay out once more now that the sizes are known, then start the day.
  morning();
  started = true;
  if (still) step(0.01);
  news();
  void fetchArt(dark ? "dark" : "light");

  const onFly = (e: Event) => {
    if (!stage.seen() || still) return;
    const f = (e as CustomEvent<Flight>).detail;
    const box = canvas.getBoundingClientRect();
    const x = f.x - box.left, y = f.y - box.top;
    let hit = false;
    wheels.forEach((w) => {
      if (Math.hypot(w.x - x, w.y - car * 0.3 - y) > f.r + car * 0.5 || w.hop.at > 2) return;
      w.hop.v += 170;
      hit = true;
    });
    stops.forEach((s, i) => {
      if (Math.hypot(at[s.node].x - x, at[s.node].y - y) > f.r + 14 || Math.abs(pins[i].pop.v) > 1) return;
      pins[i].pop.v -= 8;
      hit = true;
    });
    if (hit) stage.wake();
  };
  window.addEventListener(FLIGHT_EVENT, onFly);

  return {
    shut(i) {
      const r = town.roads[i];
      change(() => (r.shut = !r.shut));
      bars[i].to = r.shut ? 1 : 0;
      if (still) bars[i].at = bars[i].to;
      return r.shut;
    },
    breakVan(i) {
      const v = vans[i];
      const w = wheels[i];
      change(() => {
        v.broken = !v.broken;
        if (v.broken) {
          w.smoke = still ? 0 : 3.4;
          w.hop.v += still ? 0 : 130;
          v.now = null;
        } else w.wait = 0.4;
      });
      return v.broken;
    },
    hint(i) {
      if (hinted === i) return;
      hinted = i;
      stage.wake();
    },
    again() {
      puffs.length = 0;
      started = false;
      morning(true);
      started = true;
      if (still) step(0.01);
      news();
      stage.wake();
    },
    setDark(next) {
      if (dark === next) return;
      dark = next;
      if (stage.w) lay(stage);
      if (art[dark ? "dark" : "light"]) stage.wake();
      else void fetchArt(dark ? "dark" : "light");
    },
    stop() {
      gone = true;
      window.removeEventListener(FLIGHT_EVENT, onFly);
      stage.stop();
    },
  };
}
