/** A town as crossings and the roads between them, and a day of deliveries planned over it. */
export interface Road {
  a: number;
  b: number;
  long: number;
  shut: boolean;
  bridge: boolean;
}
export interface Town {
  cols: number;
  rows: number;
  nodes: { x: number; y: number }[];
  roads: Road[];
  /** The river runs down between this column and the next. */
  river: number;
  depot: number;
}

export type Colour = "red" | "gold" | "blue";
export interface Van {
  colour: Colour;
  room: number;
  broken: boolean;
  /** The crossing it is at, or on its way to. */
  at: number;
  /** Deliveries still to do, in order. */
  todo: number[];
  /** The delivery it is driving to right now. That one isn't taken away again. */
  now: number | null;
}
export type Why = "room" | "road" | "van";
export interface Stop {
  node: number;
  van: number | null;
  /** Whose it was before anything went wrong. */
  first: number | null;
  done: boolean;
  why?: Why;
}

const WAY_ACROSS = [1, 3];

export function makeTown(phone: boolean): Town {
  // Not evenly spaced, as in a town that grew.
  const xs = phone ? [0, 0.32, 0.7, 1] : [0, 0.145, 0.31, 0.47, 0.67, 0.83, 1];
  const ys = phone ? [0, 0.35, 0.66, 1] : [0, 0.35, 0.68, 1];
  const cols = xs.length;
  const rows = ys.length;
  const river = phone ? 1 : 3;
  const nodes = ys.flatMap((y) => xs.map((x) => ({ x, y })));
  /** Roads that were never built, so not every block is the same. */
  const missing = phone ? ["8-9"] : ["1-8", "9-10", "12-19", "18-25"];
  const roads: Road[] = [];
  const add = (a: number, b: number, bridge = false) => {
    if (!missing.includes(`${a}-${b}`)) roads.push({ a, b, long: 0, shut: false, bridge });
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const n = r * cols + c;
      const across = c === river;
      if (c < cols - 1 && (!across || WAY_ACROSS.includes(r))) add(n, n + 1, across);
      if (r < rows - 1) add(n, n + cols);
    }
  return { cols, rows, nodes, roads, river, depot: phone ? 5 : 15 };
}

/** Where the deliveries go, the most urgent first. */
export const STOPS = { phone: [2, 12, 7, 0, 14, 11], wide: [10, 0, 19, 24, 5, 21, 13, 3, 27] };
export const ROOM = { phone: [3, 2, 3], wide: [5, 4, 4] };

/** Dijkstra from one crossing over the roads that are open. */
export function reach(town: Town, from: number) {
  const far = new Array<number>(town.nodes.length).fill(Infinity);
  const back = new Array<number>(town.nodes.length).fill(-1);
  const left = new Set(town.nodes.keys());
  far[from] = 0;
  while (left.size) {
    let n = -1;
    for (const i of left) if (n < 0 || far[i] < far[n]) n = i;
    if (far[n] === Infinity) break;
    left.delete(n);
    for (const r of town.roads) {
      if (r.shut || (r.a !== n && r.b !== n)) continue;
      const to = r.a === n ? r.b : r.a;
      if (far[n] + r.long < far[to]) {
        far[to] = far[n] + r.long;
        back[to] = n;
      }
    }
  }
  return { far, back };
}
export function way(town: Town, from: number, to: number): number[] | null {
  const { far, back } = reach(town, from);
  if (far[to] === Infinity) return null;
  const path = [to];
  while (path[0] !== from) path.unshift(back[path[0]]);
  return path;
}

/** The shortest order for a few stops. Every order is tried, so it really is the shortest. */
function shortest(far: number[][], from: number, stops: number[], home: number, nodeOf: (s: number) => number) {
  let best = { order: stops, long: Infinity };
  const go = (at: number, left: number[], order: number[], long: number) => {
    if (long >= best.long) return;
    if (!left.length) {
      const all = long + Math.min(far[at][home], 1e6);
      if (all < best.long) best = { order, long: all };
      return;
    }
    left.forEach((s, i) => go(nodeOf(s), left.filter((_, k) => k !== i), [...order, s], long + far[at][nodeOf(s)]));
  };
  go(from, stops, [], 0);
  return best;
}

/**
 * Plans what is left of the day. Deliveries that are done, and those a van is already driving to, stay as they are.
 * The rest stay with their van if they can. Others go, most urgent first, to the van with room that has the least extra to drive.
 */
export function replan(town: Town, vans: Van[], stops: Stop[]) {
  const far = town.nodes.map((_, n) => reach(town, n).far);
  const nodeOf = (s: number) => stops[s].node;
  const can = (v: Van, s: number) => !v.broken && far[v.at][nodeOf(s)] < Infinity;
  const done = (v: Van) => stops.filter((s) => s.done && vans[s.van!] === v).length;
  const kept = vans.map((v) => (v.now !== null && can(v, v.now) ? [v.now] : []));
  const loose: number[] = [];
  stops.forEach((s, i) => {
    if (s.done) return;
    s.why = undefined;
    const v = s.van;
    if (v !== null && kept[v].includes(i)) return;
    if (v !== null && can(vans[v], i)) kept[v].push(i);
    else loose.push(i);
  });
  const orderOf = (v: Van, list: number[]) => {
    const frozen = v.now !== null && list.includes(v.now) ? v.now : null;
    const rest = list.filter((s) => s !== frozen);
    const start = frozen === null ? v.at : nodeOf(frozen);
    const { order, long } = shortest(far, start, rest, town.depot, nodeOf);
    return { order: frozen === null ? order : [frozen, ...order], long: long + (frozen === null ? 0 : far[v.at][start]) };
  };
  const start = stops.every((s) => s.van === null && !s.done);
  const fair = Math.ceil(stops.length / vans.length);
  for (const i of loose) {
    let best = -1;
    let least = Infinity;
    vans.forEach((v, k) => {
      const load = kept[k].length + done(v);
      if (!can(v, i) || load >= (start ? fair : v.room)) return;
      const extra = orderOf(v, [...kept[k], i]).long - orderOf(v, kept[k]).long;
      if (extra < least) [least, best] = [extra, k];
    });
    const s = stops[i];
    s.van = best < 0 ? null : best;
    if (best >= 0) kept[best].push(i);
    else s.why = vans.every((v) => v.broken) ? "van" : vans.some((v) => can(v, i)) ? "room" : "road";
  }
  vans.forEach((v, k) => {
    v.todo = v.broken ? [] : orderOf(v, kept[k]).order;
    if (v.now !== null && !v.todo.includes(v.now)) v.now = null;
  });
  if (start) stops.forEach((s) => (s.first = s.van));
}
