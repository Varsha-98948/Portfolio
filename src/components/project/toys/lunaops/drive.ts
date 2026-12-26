import { FLIGHT_EVENT, type Flight } from "../../../../lib/aion/flight";
import { makeStage, picture, pull, sheet, spring, type Stage } from "../stage";
import { FAR_PACE, makeEarth, makeMoon, seededNoise, type Moon } from "./moon";

const SPRITES = "/assets/images/web/toys";
export const luna = () => Promise.all([picture(`${SPRITES}/luna-rover.webp`), picture(`${SPRITES}/luna-stations.webp`)]);

type Cut = [x: number, y: number, w: number, h: number, footX: number, footY: number];
const BODY: Cut = [1, 1, 212, 191, 106, 203];
const WHEELS: Cut[] = [[215, 1, 71, 71, 36, 36], [507, 1, 71, 70, 36, 35], [288, 1, 71, 71, 36, 36], [361, 1, 71, 71, 36, 36], [580, 1, 71, 70, 36, 35], [434, 1, 71, 71, 36, 36]];
/** Pixels to a unit in the two pictures. The rover is one unit long. */
const ROVER_UNIT = 190;
const PLACE_UNIT = 150;
/** Where the wheels sit on the picture, across and up, and how far along the rover they are. */
const HUBS = [
  { x: -0.284, y: 0.272, along: -0.4, far: true },
  { x: 0.0975, y: 0.241, along: 0, far: true },
  { x: 0.479, y: 0.21, along: 0.4, far: true },
  { x: -0.479, y: 0.108, along: -0.4, far: false },
  { x: -0.0975, y: 0.078, along: 0, far: false },
  { x: 0.284, y: 0.047, along: 0.4, far: false },
];
const PLACES: { id: string; cut: Cut; at: number; tall: number }[] = [
  { id: "maintenance", cut: [637, 1, 360, 183, 180, 164], at: 0.12, tall: 1.2 },
  { id: "research", cut: [321, 1, 314, 304, 157, 262], at: 0.6, tall: 1.8 },
  { id: "inspection", cut: [1, 1, 318, 306, 159, 265], at: 0.9, tall: 1.85 },
];
const START = 0.3;

interface Parts {
  canvas: HTMLCanvasElement;
  rover: HTMLButtonElement;
  signs: Map<string, HTMLButtonElement>;
  onBattery: (percent: number) => void;
  /** Parked at a station, or on the way again. */
  onArrive: (id: string | null) => void;
  /** What the other two gauges say: degrees, and microsieverts an hour. Made up, but always the same for the same ground. */
  onWeather: (heat: number, rays: number) => void;
  still: boolean;
  dark: boolean;
}
export interface Drive {
  key: (key: string, down: boolean) => boolean;
  goTo: (id: string) => void;
  hop: () => void;
  setDark: (dark: boolean) => void;
  stop: () => void;
}

export function createDrive({ canvas, rover, signs, onBattery, onArrive, onWeather, still, dark }: Parts): Drive {
  let moon: Moon | null = null;
  let night: Record<"back" | "front" | "hills", HTMLCanvasElement> | null = null;
  let art: HTMLImageElement[] = [];
  let shadowed: HTMLCanvasElement[] = [];
  let earth: HTMLCanvasElement;
  let gone = false;
  let building = 0;
  /** Size of everything, against a laptop. */
  let k = 1;
  let unit = 118;
  let ground = 0;
  let below = 0;

  let x = 0, y = 0, vx = 0, vy = 0;
  let onGround = true;
  let roll = 0;
  let battery = 100;
  let shown = 100;
  let target: number | null = null;
  let flag = 0;
  let toPlace: string | null = null;
  let parked: string | null = null;
  let weather = "";
  const tilt = spring(0), sink = spring(0), cam = spring(0), lift = spring(0);
  const held = new Set<string>();
  const seen = new Set<string>();
  let trackAt = 0;
  interface Grain { x: number; y: number; vx: number; vy: number; r: number; a: number }
  const dust: Grain[] = [];
  let stars: [number, number, number, number][] = [];

  const h = (at: number) => moon!.at(at);
  const placeAt = (at: number) => at * moon!.wide;
  const foot = (at: number) => (h(at - unit * 0.4) + h(at) + h(at + unit * 0.4)) / 3;
  const slope = (at: number) => (h(at + unit * 0.4) - h(at - unit * 0.4)) / (unit * 0.8);

  const darker = (from: CanvasImageSource, w: number, high: number, tint: string) => {
    const { canvas: c, ctx } = sheet(w, high, 1);
    ctx.drawImage(from, 0, 0);
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, high);
    return c;
  };
  const makeNight = () => {
    if (!moon || night) return;
    night = {
      back: darker(moon.back, moon.back.width, moon.back.height, "rgba(9, 14, 30, 0.8)"),
      front: darker(moon.front, moon.front.width, moon.front.height, "rgba(9, 14, 30, 0.8)"),
      hills: darker(moon.hills, moon.hills.width, moon.hills.height, "rgba(12, 17, 34, 0.7)"),
    };
    shadowed = art.map((a) => darker(a, a.naturalWidth, a.naturalHeight, "rgba(8, 12, 28, 0.58)"));
  };

  const size = async (s: Stage) => {
    const mine = ++building;
    k = s.w < 700 ? 0.74 : Math.min(1.2, Math.max(0.86, s.h / 520));
    unit = 122 * k;
    below = Math.min(s.h * 0.3, 170);
    ground = s.h - below;
    stars = Array.from({ length: Math.round((s.w * s.h) / 5200) }, (_, i) => [seededNoise(i, 1) * s.w, seededNoise(i, 2) * s.h * 0.8, 0.4 + seededNoise(i, 3) ** 6 * 1.2, 0.25 + seededNoise(i, 4) * 0.6]);
    const was = moon ? x / moon.wide : START;
    const wide = Math.round(Math.max(2300 * k, s.w * 2.1));
    if (moon && Math.abs(moon.wide - wide) < 2) return;
    const [pictures, made] = await Promise.all([luna(), makeMoon(wide, s.w, below + 130 * k, k, Math.min(s.sharp, s.w < 700 ? 1 : 1.25), () => !gone && mine === building)]);
    if (gone || mine !== building || !made) return;
    art = pictures;
    moon = made;
    night = null;
    earth = makeEarth((s.w < 700 ? 25 : 40) * Math.min(k, 1), s.sharp);
    if (dark) makeNight();
    x = placeAt(was);
    y = foot(x);
    vx = vy = 0;
    target = null;
    tilt.at = tilt.to = Math.atan(slope(x));
    cam.at = cam.to = aim(s);
    lift.at = lift.to = y * 0.4;
    canvas.dataset.ready = "";
    s.wake();
  };
  const aim = (s: Stage) => Math.min(moon!.wide - s.w, Math.max(0, x + vx * 0.35 - s.w * 0.44));

  const puff = (n: number, at: number, way: number, much: number) => {
    for (let i = 0; i < n && dust.length < 150; i++)
      dust.push({ x: at + (Math.random() - 0.5) * 16 * k, y: h(at) + 2, vx: way * (0.3 + Math.random() * 0.8) + (Math.random() - 0.5) * 50 * much, vy: (30 + Math.random() * 120) * much * k, r: (0.8 + Math.random() ** 3 * 3.6) * k, a: 0.35 + Math.random() * 0.5 });
  };

  const arrive = () => {
    if (toPlace) seen.add(toPlace);
    const near = PLACES.find((p) => Math.abs(placeAt(p.at) - x) < unit * 1.5);
    if (near) {
      seen.add(near.id);
      parked = near.id;
      onArrive(near.id);
      if (near.id === "maintenance") battery = 100;
    }
    target = toPlace = null;
  };

  const drive = (dt: number) => {
    const G = 300 * k;
    const steep = slope(x);
    let want = (held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0);
    if (want) target = toPlace = null;
    else if (target !== null) {
      const left = target - x;
      if (Math.abs(left) < 5 * k && Math.abs(vx) < 26 * k) {
        vx = 0;
        arrive();
      } else want = Math.max(-1, Math.min(1, (left - vx * 0.42) / (60 * k)));
    }
    const tired = battery < 12 ? 0.42 : 1;
    if (onGround) {
      const climb = Math.max(0, steep * Math.sign(want));
      // Wheels lose their grip on a slope, and the hill pulls back.
      const grip = Math.max(0.3, 1 - climb * 1.15);
      const top = 270 * k * grip * tired;
      vx += (want * top - vx) * Math.min(1, dt * (want ? 2.1 : 3.4));
      if (!want && Math.abs(vx) < 3) vx = 0;
      battery = Math.max(0, battery - Math.abs(want) * (2.2 + climb * 26) * dt);
      if (Math.abs(vx) > 34 * k && Math.random() < Math.abs(vx) / 130 / k) puff(1, x - Math.sign(vx) * unit * 0.42, -vx * 0.42, 0.62);
    }
    if (!want) battery = Math.min(100, battery + 3 * dt);
    x += vx * dt;
    const edge = unit * 0.8;
    if (x < edge || x > moon!.wide - edge) {
      x = Math.min(moon!.wide - edge, Math.max(edge, x));
      vx = 0;
      if (target !== null) arrive();
    }
    roll += vx * dt;

    const floor = foot(x);
    const rise = slope(x) * vx;
    if (onGround) {
      // Over a crest the ground can fall away faster than the moon pulls.
      if (floor < y + vy * dt - 0.5 * G * dt * dt - 0.25 && vy > 14 * k) onGround = false;
      else {
        y = floor;
        vy = rise;
      }
    }
    if (!onGround) {
      vy -= G * dt;
      y += vy * dt;
      if (y <= floor) {
        const hit = rise - vy;
        y = floor;
        sink.v -= Math.min(hit, 260 * k) * 0.055;
        if (hit > 60 * k) puff(Math.min(26, hit / 9 / k), x, 0, 1.1);
        if (hit > 130 * k) vy = rise + hit * 0.26;
        else {
          vy = rise;
          onGround = true;
        }
      }
    }
    tilt.to = onGround ? Math.atan(steep) : tilt.to * (1 - dt * 0.4);

    // What the wheels leave behind stays there.
    if (onGround && Math.abs(x - trackAt) > 5 * k) {
      trackAt = x;
      for (const [sheetOf, dx, dy] of [[moon!.front, -0.38, 5], [moon!.back, -0.2, -7]] as [HTMLCanvasElement, number, number][]) {
        const c = sheetOf.getContext("2d")!;
        const at = x + dx * unit * Math.sign(vx || 1);
        c.fillStyle = "rgba(18, 20, 30, 0.5)";
        c.beginPath();
        c.ellipse(at * moon!.sharp, (moon!.above - h(at) + dy * k) * moon!.sharp, 1.9 * k * moon!.sharp, 1.7 * k * moon!.sharp, 0, 0, 7);
        c.fill();
      }
    }
  };

  const cut = (ctx: CanvasRenderingContext2D, from: CanvasImageSource, [sx, sy, sw, sh, fx, fy]: Cut, px: number, py: number, scale: number) =>
    ctx.drawImage(from, sx, sy, sw, sh, px - fx * scale, py - fy * scale, sw * scale, sh * scale);

  const strip = (s: Stage, from: HTMLCanvasElement, high: number, left: number, top: number, q = moon!.sharp) => {
    const sw = Math.min(from.width, s.w * q);
    s.ctx.drawImage(from, Math.max(0, Math.min(from.width - sw, left * q)), 0, sw, from.height, 0, top, sw / q, high);
  };
  const sprite = (i: number) => (dark && shadowed[i] ? shadowed[i] : art[i]);

  const drawRover = (s: Stage, px: number, py: number, near: boolean) => {
    const { ctx } = s;
    const scale = unit / ROVER_UNIT;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-tilt.at);
    const spin = ((roll / (0.165 * unit)) / (Math.PI / 4)) % 1;
    const frame = WHEELS[Math.floor(((spin % 1) + 1) % 1 * 6) % 6];
    const wheels = (far: boolean) => {
      for (const hub of HUBS) {
        if (hub.far !== far) continue;
        const at = x + hub.along * unit;
        const loose = onGround ? Math.max(-0.07, Math.min(0.07, (h(at) - y - Math.tan(tilt.at) * hub.along * unit) / unit)) : -0.045;
        cut(ctx, sprite(0), frame, hub.x * unit, -(hub.y + loose) * unit, scale);
      }
    };
    if (!near) wheels(true);
    else {
      cut(ctx, sprite(0), BODY, 0, -sink.at * 0.9, scale);
      wheels(false);
      if (dark) {
        // The two lamps on the front.
        for (const [lx, ly] of [[0.435, 0.29], [0.51, 0.35]]) {
          const g = ctx.createRadialGradient(lx * unit, -ly * unit, 0, lx * unit, -ly * unit, 0.16 * unit);
          g.addColorStop(0, "rgba(255, 246, 220, 1)");
          g.addColorStop(0.2, "rgba(255, 226, 164, 0.7)");
          g.addColorStop(1, "rgba(255, 206, 130, 0)");
          ctx.fillStyle = g;
          ctx.fillRect((lx - 0.16) * unit, -(ly + 0.16) * unit, 0.32 * unit, 0.32 * unit);
        }
      }
    }
    ctx.restore();
  };

  /** The ground in the light of the rover's lamps, cut to the shape of the beam. */
  let beam: ReturnType<typeof sheet> | null = null;
  const drawBeam = (s: Stage, from: HTMLCanvasElement, px: number, py: number, left: number, top: number) => {
    const w = 4 * unit, high = 2 * unit, q = moon!.sharp;
    if (!beam || beam.canvas.width !== Math.ceil(w)) beam = sheet(w, high, 1);
    const { canvas: c, ctx } = beam;
    const bx = px + unit * 0.35, by = py - unit * 1.1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, high);
    ctx.drawImage(from, (left + bx) * q, (by - top) * q, w * q, high * q, 0, 0, w, high);
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "rgba(255, 190, 110, 0.24)";
    ctx.fillRect(0, 0, w, high);
    ctx.globalCompositeOperation = "destination-in";
    ctx.save();
    ctx.translate(0, high * 0.5);
    ctx.rotate(-tilt.at + 0.06);
    ctx.scale(1, 0.4);
    const g = ctx.createRadialGradient(w * 0.24, 0, 0, w * 0.42, 0, w * 0.41);
    g.addColorStop(0, "rgba(0, 0, 0, 1)");
    g.addColorStop(0.4, "rgba(0, 0, 0, 0.7)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(-w, -high * 5, w * 3, high * 10);
    ctx.restore();
    s.ctx.drawImage(c, bx, by, w, high);
  };

  const frame = (s: Stage, dt: number) => {
    const { ctx, w } = s;
    ctx.clearRect(0, 0, w, s.h);
    if (!moon) return false;
    drive(dt);
    const moves = [pull(tilt, dt, 190, 19), pull(sink, dt, 340, 15), pull(cam, dt, 34, 11.5), pull(lift, dt, 26, 10)].some(Boolean);
    cam.to = aim(s);
    lift.to = y * 0.4;
    const left = Math.max(0, Math.min(moon.wide - w, cam.at));
    const base = ground + lift.at;
    const skin = dark && night ? night : moon;

    for (const [sx, sy, r, a] of stars) {
      ctx.fillStyle = `rgba(230, 236, 248, ${a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, 7);
      ctx.fill();
    }
    const er = earth.width / s.sharp;
    ctx.drawImage(earth, w * (w < 700 ? 0.76 : 0.7) - left * 0.02, w < 700 ? 44 : Math.max(6, s.h * 0.07), er, er);
    strip(s, skin.hills, moon.hillsHigh, left * FAR_PACE, base - 96 * k - moon.hillsLine, moon.hills.width / (s.w + (moon.wide - s.w) * FAR_PACE + 4));
    const top = base - moon.above;
    strip(s, skin.back, moon.high, left, top);

    for (const p of PLACES) {
      const at = placeAt(p.at);
      const px = at - left;
      if (px < -260 * k || px > w + 260 * k) continue;
      const py = base - h(at) - 10 * k;
      shadow(ctx, px + unit * 0.9, py + 4 * k, unit * 1.9, unit * 0.13, Math.atan(slope(at)), 0.72);
      cut(ctx, sprite(1), p.cut, px, py, (unit * 1.02) / PLACE_UNIT);
      if (dark || seen.has(p.id)) lampOf(ctx, p.id, px, py, dark, seen.has(p.id));
    }

    const px = x - left, py = base - y;
    const up = Math.max(0, y - foot(x));
    shadow(ctx, px + unit * 0.95 + up * 1.6, base - foot(x + unit * 0.9) - 2 * k, unit * 1.5, unit * 0.12, Math.atan(slope(x + unit * 0.9)), 0.8 - Math.min(0.4, up / (120 * k)));
    if (dark) drawBeam(s, moon.back, px, py, left, top);
    drawRover(s, px, py, false);
    drawRover(s, px, py + 1.5 * k, true);
    if (target !== null && !still) drawFlag(ctx, target - left, base - h(target), Math.min(1, (flag += dt * 4)));
    strip(s, skin.front, moon.high, left, top);
    if (dark) drawBeam(s, moon.front, px, py, left, top);

    for (let i = dust.length - 1; i >= 0; i--) {
      const d = dust[i];
      d.vy -= 300 * k * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y < h(Math.max(0, Math.min(moon.wide, d.x))) - 14 * k) dust.splice(i, 1);
      else {
        ctx.fillStyle = dark ? `rgba(150, 150, 170, ${d.a * 0.5})` : `rgba(214, 214, 220, ${d.a})`;
        ctx.beginPath();
        ctx.arc(d.x - left, base - d.y, d.r, 0, 7);
        ctx.fill();
      }
    }

    // The buttons lie over what is drawn.
    rover.style.transform = `translate(${(px - unit * 0.6).toFixed(1)}px, ${(py - unit * 1.12).toFixed(1)}px) rotate(${(-tilt.at).toFixed(3)}rad)`;
    rover.style.width = `${unit * 1.2}px`;
    rover.style.height = `${unit * 1.14}px`;
    putSigns(s, left, base);
    if (Math.round(battery) !== shown) onBattery((shown = Math.round(battery)));
    if (parked && Math.abs(placeAt(PLACES.find((p) => p.id === parked)!.at) - x) > unit * 1.7) onArrive((parked = null));
    const share = x / moon.wide;
    const heat = Math.round((dark ? -118 : 86) + Math.sin(share * 17) * 14 - (y / k) * 0.12);
    const rays = Math.round(58 + Math.sin(share * 23 + 1) * 9 + (y / k) * 0.06);
    if (`${heat} ${rays}` !== weather) {
      weather = `${heat} ${rays}`;
      onWeather(heat, rays);
    }
    return moves || !onGround || vx !== 0 || target !== null || held.size > 0 || dust.length > 0;
  };

  /** A sign stands over its place, or at the edge of the picture and points the way there. */
  const putSigns = (s: Stage, left: number, base: number) => {
    const inset = parseFloat(getComputedStyle(canvas).getPropertyValue("scroll-margin-left")) || 20;
    const outside: Record<string, { el: HTMLElement; away: number }> = {};
    const taken: number[][] = [];
    // The ones over their places first, so the ones at the edge can make room.
    const near = (p: (typeof PLACES)[number]) => Math.abs(placeAt(p.at) - left - s.w / 2);
    for (const p of [...PLACES].sort((a, b) => near(a) - near(b))) {
      const el = signs.get(p.id);
      if (!el) continue;
      const px = placeAt(p.at) - left;
      const way = px < inset + 60 ? "left" : px > s.w - inset - 60 ? "right" : "";
      if (el.dataset.way !== way) el.dataset.way = way;
      const half = el.offsetWidth / 2;
      el.style.visibility = "";
      const sx = Math.min(s.w - inset - half, Math.max(inset + half, px));
      let sy = Math.max(4, way && (px < 0 || px > s.w) ? base - (s.w < 700 ? 238 : 178) * k : base - h(placeAt(p.at)) - (p.tall + 0.2) * unit - 34);
      if (way && taken.some(([l, r, t]) => sx + half > l && sx - half < r && Math.abs(t - sy) < 52)) sy = taken.find(([l, r]) => sx + half > l && sx - half < r)![2] + 54;
      el.style.transform = `translate(${(sx - half).toFixed(1)}px, ${sy.toFixed(1)}px)`;
      if (!way) {
        taken.push([sx - half - 8, sx + half + 8, sy]);
        continue;
      }
      const away = way === "left" ? -px : px;
      const other = outside[way];
      if (other) (away < other.away ? other.el : el).style.visibility = "hidden";
      if (!other || away < other.away) outside[way] = { el, away };
    }
  };

  const shadow = (ctx: CanvasRenderingContext2D, px: number, py: number, w: number, high: number, turn: number, a: number) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-turn);
    ctx.scale(w / 100, high / 100);
    const g = ctx.createRadialGradient(-30, 0, 8, 0, 0, 100);
    g.addColorStop(0, `rgba(6, 8, 16, ${a})`);
    g.addColorStop(0.55, `rgba(6, 8, 16, ${a * 0.72})`);
    g.addColorStop(1, "rgba(6, 8, 16, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(-100, -100, 200, 200);
    ctx.restore();
  };
  const LAMPS: Record<string, [number, number, number]> = { maintenance: [0, 0.2, 0.5], research: [0.32, 0.3, 0.75], inspection: [0.19, 1.72, 0.36] };
  const lampOf = (ctx: CanvasRenderingContext2D, id: string, px: number, py: number, atNight: boolean, done: boolean) => {
    const [lx, ly, reach] = LAMPS[id];
    const cx = px + lx * unit, cy = py - ly * unit, r = reach * unit;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const c = done ? "109, 226, 255" : "255, 206, 130";
    g.addColorStop(0, `rgba(${c}, ${atNight ? 0.9 : 0.75})`);
    g.addColorStop(0.22, `rgba(${c}, 0.4)`);
    g.addColorStop(1, `rgba(${c}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  };
  const drawFlag = (ctx: CanvasRenderingContext2D, px: number, py: number, t: number) => {
    const fall = (1 - t) ** 2 * -60;
    ctx.save();
    ctx.translate(px, py + fall);
    ctx.fillStyle = "#c9ced6";
    ctx.fillRect(-1.2 * k, -44 * k, 2.4 * k, 48 * k);
    ctx.fillStyle = "#6de2ff";
    ctx.beginPath();
    ctx.moveTo(1 * k, -44 * k);
    ctx.lineTo(27 * k, -36 * k);
    ctx.lineTo(1 * k, -27 * k);
    ctx.fill();
    ctx.restore();
  };

  const stage = makeStage(canvas, { size: (s) => void size(s), frame });

  /** Without motion the rover is simply there. */
  const jump = (to: number) => {
    x = Math.min(moon!.wide - unit, Math.max(unit, to));
    y = foot(x);
    vx = vy = 0;
    tilt.at = tilt.to = Math.atan(slope(x));
    cam.at = cam.to = aim(stage);
    lift.at = lift.to = y * 0.4;
    arrive();
  };
  const head = (to: number) => {
    if (!moon) return;
    if (still) jump(to);
    else {
      if (target === null || Math.abs(target - to) > 60) flag = 0;
      target = Math.min(moon.wide - unit, Math.max(unit, to));
    }
    stage.wake();
  };
  const hop = () => {
    if (!moon || still || !onGround) return;
    onGround = false;
    vy = Math.max(vy, 0) + 190 * k;
    puff(14, x, 0, 0.8);
    stage.wake();
  };

  let pressed: number | null = null;
  const point = (e: PointerEvent) => {
    const left = Math.max(0, Math.min(moon!.wide - stage.w, cam.at));
    toPlace = null;
    head(left + e.clientX - canvas.getBoundingClientRect().left);
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !moon) return;
    pressed = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    // A finger may be about to scroll, so it has to stay or move sideways first.
    if (e.pointerType === "mouse") point(e);
  };
  const onMove = (e: PointerEvent) => {
    if (pressed === e.pointerId && moon) point(e);
  };
  const onUp = (e: PointerEvent) => {
    if (pressed !== e.pointerId) return;
    if (e.type === "pointerup" && moon) point(e);
    pressed = null;
  };
  const onFly = (e: Event) => {
    if (!moon || !stage.seen() || still) return;
    const f = (e as CustomEvent<Flight>).detail;
    const r = rover.getBoundingClientRect();
    if (Math.hypot(f.x - r.left - r.width / 2, f.y - r.top - r.height / 2) > f.r + unit * 0.5) return;
    vx = Math.max(-420, Math.min(420, vx + f.vx * 0.2));
    if (onGround) {
      onGround = false;
      vy = 110 * k;
    }
    stage.wake();
  };
  const letGo = () => held.clear();
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  window.addEventListener(FLIGHT_EVENT, onFly);
  window.addEventListener("blur", letGo);
  rover.addEventListener("blur", letGo);
  // The panels go on charging while the picture rests.
  const sunshine = window.setInterval(() => {
    if (!moon || battery >= 100 || vx || target !== null) return;
    battery = Math.min(100, battery + 2.4);
    if (Math.round(battery) !== shown) onBattery((shown = Math.round(battery)));
  }, 1000);

  return {
    key(name, down) {
      if (!moon || !["ArrowLeft", "ArrowRight", "ArrowUp", " ", "Enter"].includes(name)) return false;
      if (name === "ArrowLeft" || name === "ArrowRight") {
        if (still) {
          if (down) head(x + (name === "ArrowRight" ? 1 : -1) * unit * 0.6);
        } else if (down) held.add(name);
        else held.delete(name);
      } else if (down) hop();
      stage.wake();
      return true;
    },
    goTo(id) {
      const place = PLACES.find((p) => p.id === id);
      if (!place || !moon) return;
      toPlace = id;
      const at = placeAt(place.at);
      head(at + (x < at ? -1 : 1) * unit * 1.25);
    },
    hop,
    setDark(next) {
      dark = next;
      if (dark) makeNight();
      stage.wake();
    },
    stop() {
      gone = true;
      window.clearInterval(sunshine);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      window.removeEventListener(FLIGHT_EVENT, onFly);
      window.removeEventListener("blur", letGo);
      rover.removeEventListener("blur", letGo);
      stage.stop();
    },
  };
}
