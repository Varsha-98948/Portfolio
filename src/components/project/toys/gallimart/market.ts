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
/** Near enough to a door to hand something over. */
const DOOR = 2.3;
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
    start: [0.385, 0.67],
  },
};

const LOOK = {
  light: { land: "#fbe9c0", park: "#d3dba2", road: "#fffdf6", case: "#dfc38b", main: "#ffd675", water: "#9fd0e0", fold: "90,56,16", ring: "#5b21c9", rim: "#8a56ee" },
  dark: { land: "#87683c", park: "#68703a", road: "#b59a68", case: "#5f4521", main: "#c99a42", water: "#4a7686", fold: "28,12,4", ring: "#8f5cf5", rim: "#c3a2ff" },
} as const;

interface Place {
  kind: string;
  shop: boolean;
  home: boolean;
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
  /** 0 on its stand, 1 on the map. */
  out: Spring;
  hop: Spring;
}
export interface News {
  role: Role;
  count: number;
  /** The delivery partner's job: the shop to fetch from, and whether the parcel is on board. */
  shop: string;
  loaded: boolean;
  done: number;
}
interface Parts {
  canvas: HTMLCanvasElement;
  phone: boolean;
  you: HTMLElement;
  tags: (HTMLElement | null)[];
  km: HTMLElement;
  stands: Record<Role, HTMLElement>;
  onNews: (news: News) => void;
  still: boolean;
  dark: boolean;
}
export interface Market {
  goTo: (clientX: number, clientY: number) => void;
  /** Move by some kilometres. */
  step: (dx: number, dy: number) => void;
  hold: (on: boolean) => void;
  be: (role: Role) => void;
  setDark: (dark: boolean) => void;
  stop: () => void;
}
export const shopsOf = (phone: boolean) => MAPS[phone ? "phone" : "wide"].spots.filter(([k]) => k in SHOP_NAMES);

export function createMarket({ canvas, phone, you, tags, km, stands, onNews, still, dark }: Parts): Market {
  const plan = MAPS[phone ? "phone" : "wide"];
  const root = canvas.closest<HTMLElement>(".market")!;
  let art: Record<Theme, HTMLImageElement[] | null> = { light: null, dark: null };
  let gone = false;
  let paper: ReturnType<typeof sheet> | null = null;
  let map = { x: 0, y: 0, w: 1, h: 1 };
  /** Pixels to a unit of the pictures, and to a kilometre. */
  let unit = 80;
  let kilo = 30;
  let role: Role = "buyer";
  let held = false;
  let begun = false;
  let flip = 1;
  let word = "";
  // Your place, as a share of the map.
  const at = { x: spring(still ? plan.start[0] : 0.14), y: spring(plan.start[1]) };
  at.x.to = plan.start[0];
  const ring = spring(1);
  const lift = spring(0);
  let lean = 0;
  const tokens = Object.fromEntries(ROLES.map((r) => [r, { out: spring(r === role ? 1 : 0), hop: spring(0) }])) as Record<Role, Token>;
  const places: Place[] = plan.spots.map(([kind, fx, fy]) => ({ kind, fx, fy, shop: kind in SHOP_NAMES, home: kind.startsWith("home"), x: 0, y: 0, far: 99, on: false, open: spring(0) }));
  const shops = places.filter((p) => p.shop);
  const homes = places.filter((p) => p.home);
  let spots: Record<Role, { x: number; y: number }> = { buyer: { x: 0, y: 0 }, keeper: { x: 0, y: 0 }, rider: { x: 0, y: 0 } };

  let job = { shop: shops[0], home: homes[0], loaded: false, wait: 0 };
  let done = 0;
  let turn = 0;
  /** The parcel in the air, from a place to the scooter or the other way. */
  let toss: { x: number; y: number; t: number; back: boolean } | null = null;
  const nextJob = () => {
    // Any shop and a home that it reaches, but not next door.
    for (let n = 0; n < 60; n++) {
      turn++;
      const shop = shops[(turn * 3 + 1) % shops.length], home = homes[(turn * 5 + 2) % homes.length];
      const far = Math.hypot(shop.x - home.x, (shop.y - home.y) / FLAT) / kilo;
      if (far < REACH && far > 2.6 && shop !== job.shop) return { shop, home, loaded: false, wait: 0 };
    }
    return { shop: shops[0], home: homes[0], loaded: false, wait: 0 };
  };

  const mine = () => ({ x: map.x + at.x.at * map.w, y: map.y + at.y.at * map.h });

  /** You stand on the street in front of it, not on its roof. */
  const there = (p: Place) => {
    const me = mine();
    return Math.hypot(p.x - me.x, (p.y + unit * 0.45 - me.y) / FLAT) / kilo < DOOR;
  };

  const look = () => {
    const me = mine();
    for (const p of places) p.far = Math.hypot(p.x - me.x, (p.y - me.y) / FLAT) / kilo;
    if (role === "rider" && begun && tokens.rider.out.to === 1 && !toss && job.wait <= 0) {
      if (!job.loaded && there(job.shop)) {
        job.loaded = true;
        if (!still) toss = { x: job.shop.x, y: job.shop.y, t: 0, back: false };
      } else if (job.loaded && there(job.home)) {
        done++;
        job.wait = still ? 0 : 1.5;
        if (still) job = nextJob();
        else toss = { x: job.home.x, y: job.home.y, t: 0, back: true };
      }
    }
    for (const p of places) {
      p.on = role === "buyer" ? p.shop && p.far <= REACH : role === "keeper" ? p.home && p.far <= REACH : (p === job.shop && !job.loaded) || (p === job.home && job.loaded);
      p.open.to = p.on ? 1 : 0;
      if (still) p.open.at = p.open.to;
    }
    shops.forEach((p, i) => {
      const el = tags[i];
      if (!el) return;
      // No tag over your own head.
      const under = Math.abs(p.x - me.x) < unit * 0.62 && Math.abs(p.y - unit * 0.72 - me.y) < unit * 0.62;
      const text = role === "buyer" && p.on && !under ? `${p.far.toFixed(1)} km` : "";
      if (text && el.textContent !== text) el.textContent = text;
      el.toggleAttribute("data-on", Boolean(text));
    });
    const news: News = { role, count: (role === "buyer" ? shops : homes).filter((p) => p.on).length, shop: job.shop.kind, loaded: job.loaded, done };
    const now = JSON.stringify(news) + (job.wait > 0);
    if (now !== word) {
      word = now;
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
    const from = art[theme] ? theme : art.light ? "light" : "dark";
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
    if (Math.abs(vx) > 30) flip = vx < 0 ? -1 : 1;
    if (job.wait > 0) {
      busy = true;
      job.wait -= dt;
      if (job.wait <= 0) job = nextJob();
    }
    look();

    ctx.drawImage(paper.canvas, map.x - 20, map.y - 14, map.w + 60, map.h + 60);
    const me = mine();

    // The ring, a hoop of violet plastic lying on the map.
    const shown = role === "rider" ? 0 : ring.at;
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
    // Where to go next.
    if (role === "rider") {
      const goal = job.loaded ? job.home : job.shop;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.setLineDash([1, 13]);
      ctx.lineWidth = 6;
      ctx.strokeStyle = c.ring;
      if (job.wait <= 0) {
        ctx.beginPath();
        ctx.moveTo(me.x, me.y);
        ctx.lineTo(goal.x, goal.y + unit * 0.3);
        if (!job.loaded) ctx.lineTo(job.home.x, job.home.y + unit * 0.3);
        ctx.stroke();
      }
      ctx.restore();
    }

    const cuts = MARKET[from];
    const k = unit / MARKET_UNIT;
    const things: { y: number; go: () => void }[] = [];
    for (const p of places) {
      if (!still && pull(p.open, dt, 250, 13)) busy = true;
      things.push({
        y: p.y,
        go: () => {
          const o = p.open.at;
          // It swells a little as it opens.
          const swell = p.shop || p.home ? 1 + 0.07 * o : 1;
          if (dark && o > 0.1) {
            const g = ctx.createRadialGradient(p.x, p.y + unit * 0.3, 0, p.x, p.y + unit * 0.3, unit * 0.95);
            g.addColorStop(0, `rgba(255, 196, 104, ${0.5 * Math.min(1, o)})`);
            g.addColorStop(1, "rgba(255, 180, 90, 0)");
            ctx.fillStyle = g;
            ctx.fillRect(p.x - unit, p.y - unit * 0.7, unit * 2, unit * 2);
          }
          const cut = p.shop ? cuts[o > 0.45 ? p.kind : `${p.kind}0`] : p.home ? cuts[o > 0.45 ? `${p.kind}lit` : p.kind] : cuts[p.kind];
          put(ctx, pictures[0], cut, p.x, p.y, k * swell);
          if (p === job.shop && role === "rider" && !job.loaded) put(ctx, pictures[0], cuts.parcel, p.x + unit * 0.05, p.y + unit * 0.62, k * 1.15);
          if (p.home && o > 0.05) pin(ctx, p.x, p.y - unit * 0.98, unit * 0.17 * Math.min(1.2, o));
        },
      });
    }
    const size = (unit * (phone ? 1.12 : 1.02)) / PEOPLE_UNIT;
    const people = PEOPLE[from];
    ROLES.forEach((r) => {
      const t = tokens[r];
      const spot = spots[r];
      // Each stand is a round of wood that keeps the place of whoever is out.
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
      const goesOut = t.out.to === 1;
      const x = spot.x + (me.x - spot.x) * o, y = spot.y + (me.y - spot.y) * o;
      const high = Math.sin(o * Math.PI) * unit * 1.1 + (goesOut ? lift.at * unit * 0.16 : 0) + Math.max(0, t.hop.at);
      const big = size * (phone ? 0.86 + 0.14 * o : 0.92 + 0.08 * o);
      things.push({
        // You are never lost behind a house.
        y: o > 0.02 ? 9999 : -1,
        go: () => {
          ctx.save();
          ctx.translate(x, y - high);
          if (goesOut) ctx.rotate(lean);
          const back = r === "rider" && goesOut && flip < 0;
          if (back) ctx.scale(-1, 1);
          put(ctx, pictures[1], people[r], 0, 0, big);
          ctx.restore();
        },
      });
    });
    things.sort((a, b) => a.y - b.y).forEach((t) => t.go());

    if (toss) {
      busy = true;
      toss.t += dt * 2.2;
      const t = Math.min(1, toss.t), b = toss.back ? t : 1 - t;
      put(ctx, pictures[0], cuts.parcel, me.x + (toss.x - me.x) * b, me.y - unit * 0.3 + (toss.y + unit * 0.5 - me.y) * b - Math.sin(t * Math.PI) * unit * 0.9, k * 1.1 * (0.6 + 0.4 * b));
      if (toss.t >= 1) {
        toss = null;
        tokens.rider.hop.v += 130;
      }
    }

    you.style.transform = `translate(${me.x.toFixed(1)}px, ${me.y.toFixed(1)}px)`;
    // The tag rides on the ring, on the side that has room.
    const side = me.x + REACH * kilo + 30 > map.x + map.w ? -1 : 1;
    const slant = 0.62;
    km.style.transform = `translate(${(me.x + side * REACH * kilo * Math.cos(slant)).toFixed(1)}px, ${(me.y + REACH * kilo * FLAT * Math.sin(slant)).toFixed(1)}px) translate(-50%, -50%)`;
    km.toggleAttribute("data-on", role !== "rider");
    return busy;
  };

  /** A violet pin over a home that can find the shop. */
  function pin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.9);
    ctx.bezierCurveTo(x - r * 0.4, y + r * 1.1, x - r, y + r * 0.7, x - r, y);
    ctx.arc(x, y, r, Math.PI, 0);
    ctx.bezierCurveTo(x + r, y + r * 0.7, x + r * 0.4, y + r * 1.1, x, y + r * 1.9);
    ctx.fillStyle = dark ? "#8f5cf5" : "#5b21c9";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, 7);
    ctx.fillStyle = "#fff6e4";
    ctx.fill();
  }

  const stage = makeStage(canvas, { size: lay, frame });
  job = nextJob();
  begun = true;
  look();
  const fetchArt = async (t: Theme) => {
    art[t] = await marketArt(t);
    if (!gone) stage.wake();
  };
  void fetchArt(dark ? "dark" : "light");

  const keep = (v: number, room: number) => Math.min(1 - room, Math.max(room, v));
  const go = (x: number, y: number) => {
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
      tokens[role].hop.v = Math.max(tokens[role].hop.v, 150);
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
      if (!on && !still) tokens[role].hop.v -= 40;
      stage.wake();
    },
    be(next) {
      if (role === next) return;
      tokens[role].out.to = 0;
      role = next;
      tokens[role].out.to = 1;
      ring.at = still ? 1 : 0.3;
      look();
      stage.wake();
    },
    setDark(next) {
      if (dark === next) return;
      dark = next;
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
