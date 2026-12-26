import { FLIGHT_EVENT, type Flight } from "../../../../lib/aion/flight";
import { makeStage, picture, pull, sheet, spring, type Spring, type Stage } from "../stage";
import { MARKET, MARKET_UNIT, PEOPLE, PEOPLE_UNIT, type Cut } from "./cuts";

const SPRITES = "/assets/images/web/toys";
type Theme = "light" | "dark";
export const marketArt = (t: Theme) => Promise.all([picture(`${SPRITES}/gallimart-market-${t}.webp`), picture(`${SPRITES}/gallimart-people-${t}.webp`)]);

export type Role = "buyer" | "keeper" | "rider";
export const ROLES: Role[] = ["buyer", "keeper", "rider"];
export const SHOP_NAMES: Record<string, string> = { fruit: "fruit shop", milk: "dairy", bread: "bakery", flowers: "flower shop", books: "bookshop", tools: "tool shop" };

/** How far the shops around you reach, in kilometres. */
const REACH = 7;
/** The map is seen from this high up, so it looks shorter by this much. */
const FLAT = 0.669;

/** What stands where, as a share of the map. */
type Spot = [kind: string, x: number, y: number];
const MAPS: Record<"wide" | "phone", { spots: Spot[]; across: number[]; down: number[]; start: [number, number] }> = {
  wide: {
    spots: [
      ["home0", 0.055, 0.27], ["bush", 0.12, 0.2], ["fruit", 0.24, 0.27], ["home1", 0.333, 0.25], ["books", 0.465, 0.26], ["tree", 0.54, 0.2], ["bush", 0.575, 0.27], ["home2", 0.69, 0.27], ["flowers", 0.785, 0.25], ["home0", 0.925, 0.27],
      ["milk", 0.07, 0.585], ["bush", 0.135, 0.52], ["home2", 0.245, 0.58], ["tree", 0.33, 0.53], ["bread", 0.46, 0.585], ["home1", 0.557, 0.57], ["tools", 0.69, 0.58], ["home0", 0.785, 0.575], ["fruit", 0.93, 0.58],
      ["home1", 0.062, 0.905], ["flowers", 0.235, 0.9], ["home2", 0.335, 0.905], ["home0", 0.455, 0.905], ["milk", 0.553, 0.9], ["home1", 0.69, 0.905], ["books", 0.785, 0.9], ["tree", 0.9, 0.86], ["bush", 0.955, 0.92],
    ],
    across: [0.345, 0.66, 0.975],
    down: [0.165, 0.395, 0.625, 0.86],
    start: [0.4, 0.66],
  },
  phone: {
    spots: [
      ["fruit", 0.1, 0.28], ["home1", 0.27, 0.27], ["books", 0.49, 0.28], ["home0", 0.65, 0.28], ["flowers", 0.885, 0.28],
      ["home2", 0.1, 0.595], ["milk", 0.27, 0.6], ["tools", 0.49, 0.6], ["home1", 0.65, 0.59], ["home0", 0.88, 0.595],
      ["bread", 0.1, 0.915], ["home0", 0.27, 0.91], ["home2", 0.49, 0.91], ["fruit", 0.655, 0.915], ["books", 0.885, 0.915],
    ],
    across: [0.35, 0.67, 0.985],
    down: [0.375, 0.76],
    start: [0.355, 0.79],
  },
};

const LOOK = {
  light: { land: "#fbe9c0", park: "#d3dba2", road: "#fffdf6", case: "#dfc38b", main: "#ffd675", water: "#9fd0e0", fold: "90,56,16", ring: "#5b21c9", rim: "#8a56ee" },
  dark: { land: "#87683c", park: "#68703a", road: "#b59a68", case: "#5f4521", main: "#c99a42", water: "#4a7686", fold: "28,12,4", ring: "#8f5cf5", rim: "#c3a2ff" },
} as const;

interface Place {
  kind: string;
  shop: boolean;
  fx: number;
  fy: number;
  x: number;
  y: number;
  /** Kilometres from you. */
  far: number;
  on: boolean;
  open: Spring;
}
interface Token {
  /** 0 beside the map, 1 on it. */
  out: Spring;
  hop: Spring;
}
/** 0 choosing, 1 the shopkeeper packs, 2 it is on its way, 3 it has arrived. */
type Step = 0 | 1 | 2 | 3;
export interface News {
  /** How many shops can deliver to you. */
  count: number;
  step: Step;
  /** The shop you ordered from. */
  shop: string;
}
interface Parts {
  canvas: HTMLCanvasElement;
  phone: boolean;
  you: HTMLElement;
  tags: (HTMLElement | null)[];
  km: HTMLElement;
  stands: Record<Role, HTMLElement>;
  onNews: (news: News) => void;
  /** Which shops are near enough, in the order of shopsOf. */
  onOpen: (open: boolean[]) => void;
  still: boolean;
  dark: boolean;
}
export interface Market {
  goTo: (clientX: number, clientY: number) => void;
  /** Move by some kilometres. */
  step: (dx: number, dy: number) => void;
  hold: (on: boolean) => void;
  /** The shop under this point, or -1. */
  shopAt: (clientX: number, clientY: number) => number;
  /** False when that shop is too far away, or an order is still on its way. */
  order: (shop: number) => boolean;
  /** The last order has come, so the next one can be made. */
  clear: () => void;
  /** Whether this point is on you. */
  onYou: (clientX: number, clientY: number) => boolean;
  /** Point a shop out. */
  hot: (shop: number) => void;
  setDark: (dark: boolean) => void;
  stop: () => void;
}
export const shopsOf = (phone: boolean) => MAPS[phone ? "phone" : "wide"].spots.filter(([k]) => k in SHOP_NAMES);

export function createMarket({ canvas, phone, you, tags, km, stands, onNews, onOpen, still, dark }: Parts): Market {
  const plan = MAPS[phone ? "phone" : "wide"];
  const root = canvas.closest<HTMLElement>(".market")!;
  let art: Record<Theme, HTMLImageElement[] | null> = { light: null, dark: null };
  let gone = false;
  let paper: ReturnType<typeof sheet> | null = null;
  let map = { x: 0, y: 0, w: 1, h: 1 };
  /** Pixels to a unit of the pictures, and to a kilometre. */
  let unit = 80;
  let kilo = 30;
  let held = false;
  let word = "";
  let opened = "";
  let pointed = -1;
  let ordered = false;
  // Your place, as a share of the map.
  const at = { x: spring(still ? plan.start[0] : 0.14), y: spring(plan.start[1]) };
  at.x.to = plan.start[0];
  const ring = spring(1);
  const lift = spring(0);
  let lean = 0;
  const tokens = Object.fromEntries(ROLES.map((r) => [r, { out: spring(r === "buyer" && still ? 1 : 0), hop: spring(0) }])) as Record<Role, Token>;
  const places: Place[] = plan.spots.map(([kind, fx, fy]) => ({ kind, fx, fy, shop: kind in SHOP_NAMES, x: 0, y: 0, far: 99, on: false, open: spring(0) }));
  const shops = places.filter((p) => p.shop);
  let spots: Record<Role, { x: number; y: number }> = { buyer: { x: 0, y: 0 }, keeper: { x: 0, y: 0 }, rider: { x: 0, y: 0 } };

  let step: Step = 0;
  let from: Place = shops[0];
  /** Seconds since this step began. */
  let since = 0;
  /** The parcel in the air, from the delivery partner to you. */
  let toss = -1;
  const mine = () => ({ x: map.x + at.x.at * map.w, y: map.y + at.y.at * map.h });

  /** In front of the shop's door. */
  const door = () => ({ x: from.x + unit * 0.12, y: from.y + unit * 0.62 });
  /** How far along the delivery partner is. */
  const along = () => {
    if (step === 3) return 1;
    const far = Math.max(2, from.far);
    const u = Math.max(0, Math.min(1, (since - 0.7) / (0.7 + far * 0.24)));
    return u * u * (3 - 2 * u);
  };
  /** Where each of the three stands on the map. */
  const place = (r: Role) => {
    const me = mine();
    if (r === "buyer") return me;
    const d = door();
    if (r === "keeper") return { x: d.x - unit * 0.42, y: d.y };
    const u = along(), side = from.x > me.x ? 0.55 : -0.55;
    return { x: d.x + (me.x + side * unit - d.x) * u, y: d.y + (me.y - d.y) * u };
  };
  const next = (to: Step) => {
    step = to;
    since = 0;
    tokens.keeper.out.to = to === 1 ? 1 : 0;
    tokens.rider.out.to = to === 2 || to === 3 ? 1 : 0;
    if (to === 3) {
      toss = still ? -1 : 0;
      if (still) tokens.rider.out.to = 0;
    }
  };
  /** An order goes on by itself: packed, then on its way, then here. */
  const carryOn = (dt: number) => {
    if (!step) return false;
    since += dt;
    if (step === 1 && since > 1.9) next(2);
    else if (step === 2 && along() >= 1) next(3);
    else if (step === 3) {
      if (since > 1.1) tokens.rider.out.to = 0;
      return since < 1.2;
    }
    return true;
  };

  const look = () => {
    const me = mine();
    for (const p of places) p.far = Math.hypot(p.x - me.x, (p.y - me.y) / FLAT) / kilo;
    for (const p of places) {
      p.on = p.shop && p.far <= REACH;
      p.open.to = p.on ? 1 : 0;
      if (still) p.open.at = p.open.to;
    }
    // Until the first order one shop asks for it. Not the nearest, which you are standing in front of.
    const first = ordered || pointed >= 0 ? -1 : shops.findIndex((p) => p.on && p.far > 3);
    shops.forEach((p, i) => {
      const el = tags[i];
      if (!el) return;
      // No tag over your own head.
      const under = Math.abs(p.x - me.x) < unit * 0.62 && Math.abs(p.y - unit * 0.72 - me.y) < unit * 0.62;
      const text = p.on && step % 3 === 0 && (i === pointed || (i === first && !under)) ? `Order from the ${SHOP_NAMES[p.kind]}` : "";
      if (text) {
        if (el.textContent !== text) el.textContent = text;
        // Near the edge it moves aside, so that it can be read to the end.
        const half = el.offsetWidth / 2 + 5;
        const x = Math.max(map.x + half, Math.min(map.x + map.w - half, p.x));
        el.style.transform = `translate(${x.toFixed(1)}px, ${(p.y - unit * 0.92).toFixed(1)}px) translate(-50%, -100%)`;
      }
      el.toggleAttribute("data-on", Boolean(text));
      el.toggleAttribute("data-hot", i === pointed);
    });
    const now = shops.map((p) => p.on);
    if (String(now) !== opened) {
      opened = String(now);
      onOpen(now);
    }
    const news: News = { count: now.filter(Boolean).length, step, shop: from.kind };
    if (JSON.stringify(news) !== word) {
      word = JSON.stringify(news);
      onNews(news);
    }
  };

  /** The map itself: paper, streets, a river, and where it was folded. */
  const print = ({ sharp }: Stage) => {
    const { w, h } = map;
    const c = LOOK[dark ? "dark" : "light"];
    paper = sheet(w + 60, h + 60, sharp);
    const { ctx } = paper;
    ctx.translate(20, 14);
    const edge = new Path2D();
    edge.roundRect(0, 0, w, h, 3);
    ctx.save();
    ctx.shadowColor = dark ? "rgba(10, 4, 0, 0.75)" : "rgba(90, 46, 0, 0.5)";
    ctx.shadowBlur = 22 * sharp;
    ctx.shadowOffsetX = 7 * sharp;
    ctx.shadowOffsetY = 12 * sharp;
    ctx.fillStyle = c.land;
    ctx.fill(edge);
    ctx.restore();
    ctx.save();
    ctx.clip(edge);
    const t = w / 1000;
    const blob = (x: number, y: number, rx: number, ry: number) => {
      ctx.beginPath();
      ctx.ellipse(x * w, y * h, rx * w, ry * h, 0.1, 0, 7);
      ctx.fill();
    };
    ctx.fillStyle = c.park;
    if (phone) {
      blob(0.92, 0.46, 0.17, 0.09);
      blob(0.18, 0.44, 0.13, 0.05);
    } else {
      blob(0.55, 0.16, 0.075, 0.17);
      blob(0.1, 0.46, 0.06, 0.13);
      blob(0.94, 0.84, 0.075, 0.15);
      blob(0.33, 0.47, 0.045, 0.12);
    }
    const line = (path: Path2D, wide: number, colour: string, over = 3) => {
      ctx.lineCap = "round";
      ctx.lineWidth = wide + over;
      ctx.strokeStyle = c.case;
      ctx.stroke(path);
      ctx.lineWidth = wide;
      ctx.strokeStyle = colour;
      ctx.stroke(path);
    };
    const river = new Path2D(phone ? `M${-0.05 * w} ${0.05 * h} C${0.3 * w} ${0.16 * h} ${0.6 * w} ${-0.04 * h} ${1.05 * w} ${0.1 * h}` : `M${-0.02 * w} ${0.12 * h} C${0.2 * w} ${-0.02 * h} ${0.34 * w} ${0.14 * h} ${0.52 * w} ${0.05 * h} S${0.84 * w} ${0.12 * h} ${1.02 * w} ${-0.01 * h}`);
    ctx.lineWidth = Math.max(9, 20 * t);
    ctx.strokeStyle = c.water;
    ctx.stroke(river);
    const wide = Math.max(8, 15 * t);
    const roads: [Path2D, boolean][] = [
      ...plan.across.map((y, i): [Path2D, boolean] => {
        const b = [0.012, -0.014, 0.01][i];
        return [new Path2D(`M${-10} ${(y + b) * h} C${0.3 * w} ${(y - b) * h} ${0.62 * w} ${(y + b * 1.6) * h} ${w + 10} ${(y - b) * h}`), i === 1];
      }),
      ...plan.down.map((x, i): [Path2D, boolean] => {
        const b = i % 2 ? 0.012 : -0.012;
        return [new Path2D(`M${(x + b) * w} ${-10} C${(x - b) * w} ${0.35 * h} ${(x + b) * w} ${0.65 * h} ${(x - b * 0.6) * w} ${h + 10}`), false];
      }),
    ];
    // All the edges first, so crossings stay open.
    for (const [p, main] of roads) line(p, main ? wide * 1.35 : wide, c.case);
    for (const [p, main] of roads) {
      ctx.lineWidth = main ? wide * 1.35 : wide;
      ctx.strokeStyle = main ? c.main : c.road;
      ctx.stroke(p);
    }
    // Folded in panels: each leans a little the other way.
    const panels = phone ? 3 : 6;
    for (let i = 0; i < panels; i++) {
      const g = ctx.createLinearGradient((i / panels) * w, 0, ((i + 1) / panels) * w, 0);
      const strong = dark ? 0.3 : 0.13;
      g.addColorStop(i % 2 ? 1 : 0, `rgba(${c.fold}, ${strong})`);
      g.addColorStop(0.5, `rgba(${c.fold}, 0)`);
      g.addColorStop(i % 2 ? 0 : 1, `rgba(255, 250, 230, ${dark ? 0.1 : 0.4})`);
      ctx.fillStyle = g;
      ctx.fillRect((i / panels) * w, 0, w / panels + 0.5, h);
    }
    const mid = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.56);
    mid.addColorStop(0, `rgba(${c.fold}, 0)`);
    mid.addColorStop(0.5, `rgba(${c.fold}, ${dark ? 0.24 : 0.12})`);
    mid.addColorStop(0.52, "rgba(255, 250, 230, 0.25)");
    mid.addColorStop(1, "rgba(255, 250, 230, 0)");
    ctx.fillStyle = mid;
    ctx.fillRect(0, h * 0.44, w, h * 0.12);
    if (dark) {
      const lamp = ctx.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, w * 0.62);
      lamp.addColorStop(0, "rgba(255, 214, 140, 0.2)");
      lamp.addColorStop(1, "rgba(24, 8, 4, 0.34)");
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  };

  const lay = (s: Stage) => {
    const { w, h } = s;
    const pad = parseFloat(getComputedStyle(root).paddingLeft) || 20;
    const foot = h - 62;
    if (phone) {
      map = { x: 12, y: 10, w: w - 24, h: foot - 178 };
      unit = Math.min(map.w / 6.7, map.h / 5.2);
    } else {
      const side = Math.min(260, Math.max(190, w * 0.17));
      map = { x: pad, y: 12, w: w - pad * 2 - side - Math.min(56, w * 0.03), h: foot - 18 };
      unit = Math.min(map.w / 11.6, map.h / 4.5);
    }
    kilo = Math.min((map.h * 0.84) / (REACH * 2 * FLAT), (map.w * 0.68) / (REACH * 2));
    root.style.setProperty("--mx", `${map.x}px`);
    root.style.setProperty("--my", `${map.y}px`);
    root.style.setProperty("--mw", `${map.w}px`);
    root.style.setProperty("--mh", `${map.h}px`);
    const box = canvas.getBoundingClientRect();
    for (const r of ROLES) {
      const b = stands[r].getBoundingClientRect();
      spots[r] = { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height - 14 };
    }
    for (const p of places) {
      p.x = map.x + p.fx * map.w;
      p.y = map.y + p.fy * map.h;
    }
    shops.forEach((p, i) => {
      const el = tags[i];
      if (el) el.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - unit * 0.92).toFixed(1)}px) translate(-50%, -100%)`;
    });
    print(s);
    look();
  };

  const put = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, [sx, sy, sw, sh, fx, fy]: Cut, x: number, y: number, k: number, kx = k) => ctx.drawImage(img, sx, sy, sw, sh, x - fx * kx, y - fy * k, sw * kx, sh * k);

  const frame = (s: Stage, dt: number) => {
    const { ctx, w, h } = s;
    ctx.clearRect(0, 0, w, h);
    const theme: Theme = dark ? "dark" : "light";
    const pictures = art[theme] ?? art.light ?? art.dark;
    if (!pictures || !paper) return false;
    const c = LOOK[theme];
    const kind = art[theme] ? theme : art.light ? "light" : "dark";
    let busy = false;

    if (still) {
      at.x.at = at.x.to;
      at.y.at = at.y.to;
    } else {
      const soft = held ? 240 : 46;
      if (pull(at.x, dt, soft, held ? 30 : 13)) busy = true;
      if (pull(at.y, dt, soft, held ? 30 : 13)) busy = true;
      if (pull(ring, dt, 160, 14)) busy = true;
      lift.to = held ? 1 : 0;
      if (pull(lift, dt, 420, 22)) busy = true;
    }
    const vx = at.x.v * map.w;
    lean += (Math.max(-0.3, Math.min(0.3, vx / 1500)) - lean) * Math.min(1, dt * 14);
    if (carryOn(dt)) busy = true;
    look();

    ctx.drawImage(paper.canvas, map.x - 20, map.y - 14, map.w + 60, map.h + 60);
    const me = mine();

    // The ring, a hoop of violet plastic lying on the map.
    const shown = ring.at;
    if (shown > 0.02) {
      const rx = REACH * kilo * shown, ry = rx * FLAT;
      ctx.save();
      ctx.beginPath();
      ctx.rect(map.x, map.y, map.w, map.h);
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(me.x, me.y, rx, ry, 0, 0, 7);
      ctx.fillStyle = c.ring;
      ctx.globalAlpha = dark ? 0.2 : 0.13;
      ctx.fill();
      ctx.globalAlpha = dark ? 0.4 : 0.22;
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#1c0838";
      ctx.beginPath();
      ctx.ellipse(me.x + 3, me.y + 5, rx, ry, 0, 0, 7);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = phone ? 5 : 7;
      ctx.strokeStyle = c.ring;
      ctx.beginPath();
      ctx.ellipse(me.x, me.y, rx, ry, 0, 0, 7);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.rim;
      ctx.beginPath();
      ctx.ellipse(me.x, me.y - 1.6, rx, ry, 0, 0, 7);
      ctx.stroke();
      ctx.restore();
    }
    // The way it comes.
    if (step === 1 || step === 2) {
      const a = step === 2 ? place("rider") : door();
      ctx.save();
      ctx.lineCap = "round";
      ctx.setLineDash([1, 13]);
      ctx.lineWidth = 6;
      ctx.strokeStyle = c.ring;
      ctx.beginPath();
      ctx.moveTo(me.x, me.y);
      ctx.lineTo(a.x, a.y);
      ctx.stroke();
      ctx.restore();
    }

    const cuts = MARKET[kind];
    const k = unit / MARKET_UNIT;
    const things: { y: number; go: () => void }[] = [];
    for (const p of places) {
      if (!still && pull(p.open, dt, 250, 13)) busy = true;
      things.push({
        y: p.y,
        go: () => {
          const o = p.open.at;
          // It swells a little as it opens.
          const swell = p.shop ? 1 + 0.07 * o + (p === shops[pointed] ? 0.07 : 0) : 1;
          if (dark && o > 0.1) {
            const g = ctx.createRadialGradient(p.x, p.y + unit * 0.3, 0, p.x, p.y + unit * 0.3, unit * 0.95);
            g.addColorStop(0, `rgba(255, 196, 104, ${0.5 * Math.min(1, o)})`);
            g.addColorStop(1, "rgba(255, 180, 90, 0)");
            ctx.fillStyle = g;
            ctx.fillRect(p.x - unit, p.y - unit * 0.7, unit * 2, unit * 2);
          }
          const cut = p.shop ? cuts[o > 0.45 ? p.kind : `${p.kind}0`] : cuts[p.kind];
          put(ctx, pictures[0], cut, p.x, p.y, k * swell);
          if (p === from && step === 1 && since > 0.8) put(ctx, pictures[0], cuts.parcel, p.x + unit * 0.2, p.y + unit * 0.66, k * 1.25 * Math.min(1, (since - 0.8) * 6));
        },
      });
    }
    const size = (unit * (phone ? 1.12 : 1.02)) / PEOPLE_UNIT;
    const people = PEOPLE[kind];
    ROLES.forEach((r) => {
      const t = tokens[r];
      const spot = spots[r];
      // Beside the map each of them stands on a round of wood, to show who does what.
      const wide = phone ? 24 : 29;
      ctx.fillStyle = dark ? "#3a2110" : "#8a5a26";
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y + 5, wide, wide * FLAT * 0.8, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = dark ? "#7a5230" : "#d39a56";
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y, wide, wide * FLAT * 0.8, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = dark ? "rgba(30, 12, 4, 0.5)" : "rgba(90, 46, 10, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y, wide * 0.72, wide * 0.72 * FLAT * 0.8, 0, 0, 7);
      ctx.stroke();
      if (still) t.out.at = t.out.to;
      else if (pull(t.out, dt, 90, 17)) busy = true;
      if (!still && pull(t.hop, dt, 380, 17)) busy = true;
      const o = Math.max(0, Math.min(1, t.out.at));
      put(ctx, pictures[1], people[r], spot.x, spot.y, size * (phone ? 0.86 : 0.92));
      if (r === "buyer" && !still) t.out.to = 1;
      const me = place(r);
      const x = spot.x + (me.x - spot.x) * o, y = spot.y + (me.y - spot.y) * o;
      const high = Math.sin(o * Math.PI) * unit * 1.1 + (r === "buyer" ? lift.at * unit * 0.16 : 0) + Math.max(0, t.hop.at);
      const big = size * (phone ? 0.86 + 0.14 * o : 0.92 + 0.08 * o);
      things.push({
        // You are never lost behind a house.
        y: r === "buyer" ? 9999 : 9998,
        go: () => {
          if (o < 0.02) return;
          ctx.save();
          ctx.translate(x, y - high);
          if (r === "buyer") ctx.rotate(lean);
          const back = r === "rider" && mine().x < from.x;
          if (back) ctx.scale(-1, 1);
          put(ctx, pictures[1], people[r], 0, 0, big);
          ctx.restore();
        },
      });
    });
    things.sort((a, b) => a.y - b.y).forEach((t) => t.go());

    if (toss >= 0) {
      busy = true;
      toss += dt * 2.2;
      const u = Math.min(1, toss), a = place("rider");
      put(ctx, pictures[0], cuts.parcel, a.x + (me.x - a.x) * u, a.y - unit * 0.3 - Math.sin(u * Math.PI) * unit * 0.8, k * 1.2);
      if (toss >= 1) {
        toss = -1;
        tokens.buyer.hop.v += 260;
      }
    }

    you.style.transform = `translate(${me.x.toFixed(1)}px, ${me.y.toFixed(1)}px)`;
    // The tag rides on the ring, at the first spot that is on the map and not on a shop.
    const spots7 = [0.62, 2.52, 0.2, 2.94, 1.05, 2.09, 1.57, -0.35, -2.79, -0.8, -2.34, -1.57].map((a) => ({ x: me.x + REACH * kilo * Math.cos(a), y: me.y + REACH * kilo * FLAT * Math.sin(a) }));
    const onMap = spots7.filter((q) => q.x > map.x + 34 && q.x < map.x + map.w - 34 && q.y > map.y + 16 && q.y < map.y + map.h - 16);
    const spot = onMap.find((q) => shops.every((p) => Math.abs(p.x - q.x) > unit * 0.55 + 24 || Math.abs(p.y - unit * 0.4 - q.y) > unit * 0.5 + 12)) ?? onMap[0] ?? me;
    km.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) translate(-50%, -50%)`;
    km.toggleAttribute("data-on", true);
    return busy;
  };

  const stage = makeStage(canvas, { size: lay, frame });
  look();
  const fetchArt = async (t: Theme) => {
    art[t] = await marketArt(t);
    if (!gone) stage.wake();
  };
  void fetchArt(dark ? "dark" : "light");

  const clear = () => {
    if (step !== 3) return;
    next(0);
    look();
  };
  const keep = (v: number, room: number) => Math.min(1 - room, Math.max(room, v));
  const go = (x: number, y: number) => {
    clear();
    at.x.to = keep(x, phone ? 0.06 : 0.04);
    at.y.to = Math.min(0.99, Math.max(0.2, y));
    stage.wake();
  };
  const onFly = (e: Event) => {
    if (still || !stage.seen()) return;
    const f = (e as CustomEvent<Flight>).detail;
    const box = canvas.getBoundingClientRect();
    const me = mine();
    // A hit sends you sliding along with Aion.
    if (Math.hypot(f.x - box.left - me.x, f.y - box.top - me.y + unit * 0.3) < f.r + unit * 0.35 && !held) {
      tokens.buyer.hop.v = Math.max(tokens.buyer.hop.v, 150);
      go(at.x.at + f.vx / 5000, at.y.at + f.vy / 5000);
    }
  };
  window.addEventListener(FLIGHT_EVENT, onFly);

  return {
    goTo(cx, cy) {
      const box = canvas.getBoundingClientRect();
      go((cx - box.left - map.x) / map.w, (cy - box.top - map.y) / map.h);
    },
    step(dx, dy) {
      go(at.x.to + (dx * kilo) / map.w, at.y.to + (dy * kilo * FLAT) / map.h);
    },
    hold(on) {
      held = on;
      if (!on && !still) tokens.buyer.hop.v -= 40;
      stage.wake();
    },
    shopAt(cx, cy) {
      const box = canvas.getBoundingClientRect();
      const x = cx - box.left, y = cy - box.top;
      return shops.findIndex((p) => Math.abs(p.x - x) < unit * 0.72 && y > p.y - unit * 1.25 && y < p.y + unit * 0.55);
    },
    order(i) {
      if (step === 1 || step === 2 || !shops[i].on) return false;
      from = shops[i];
      ordered = true;
      next(1);
      pointed = -1;
      look();
      stage.wake();
      return true;
    },
    clear,
    onYou(cx, cy) {
      const box = canvas.getBoundingClientRect();
      const me = mine();
      return Math.abs(cx - box.left - me.x) < 34 && cy - box.top > me.y - 66 && cy - box.top < me.y + 34;
    },
    hot(i) {
      if (i === pointed) return;
      pointed = i;
      look();
      stage.wake();
    },
    setDark(to) {
      if (dark === to) return;
      dark = to;
      if (stage.w) print(stage);
      if (art[dark ? "dark" : "light"]) stage.wake();
      else void fetchArt(dark ? "dark" : "light");
    },
    stop() {
      gone = true;
      window.removeEventListener(FLIGHT_EVENT, onFly);
      stage.stop();
      if (paper) paper.canvas.width = 0;
    },
  };
}
