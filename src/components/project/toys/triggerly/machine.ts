import { FLIGHT_EVENT, type Flight } from "../../../../lib/aion/flight";
import type { Cut } from "../sprite";
import { makeStage, picture, pull, sheet as blank, spring, type Stage } from "../stage";
import { CUTS } from "./cuts";
export { CUTS, SHEET } from "./cuts";

export const JOBS = [
  { when: "the soil is dry", does: "water the plant" },
  { when: "someone signs up", does: "ring the bell" },
  { when: "it's 7 am", does: "make toast" },
];
/** Pixels to a unit on the sheet. A lane is about two and a half units wide. */
const UNIT = 130;
/** Which way the ball rolls first in each lane, and where it lands, from the middle of the lane. */
const LANES = [
  { way: 1, hit: [-0.14, 2.5] },
  { way: -1, hit: [0.12, 2.72] },
  { way: -1, hit: [0.36, 2.86] },
] as const;
const RAILS = [[-0.42, 1.6, 0.62, 1.79], [1.0, 1.98, -0.34, 2.21]];
const FLOOR = 3.6;
const BALL = 0.17;
const GRAVITY = 9.5;
/** The can holds this much, and then somebody has to fill it. */
const FULL = 2;

type Leg = { roll: boolean; x: number; y: number; then?: () => void };
interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  /** How high it still bounces above the rail. */
  hop: number;
  hopV: number;
  legs: Leg[];
  from: { x: number; y: number; t: number; v: number };
  why?: string;
  /** Aion has knocked it off. */
  loose: boolean;
}
interface Parts {
  canvas: HTMLCanvasElement;
  buttons: HTMLElement[];
  still: boolean;
  dark: boolean;
  onEnd: (id: number, why?: string) => void;
}
export interface Machine {
  /** False when there are already too many balls about. */
  call: (job: number, id: number) => boolean;
  setDark: (dark: boolean) => void;
  stop: () => void;
}

export function createMachine({ canvas, buttons, still, dark, onEnd }: Parts): Machine {
  const root = canvas.parentElement!;
  let sheet: HTMLImageElement | null = null;
  let gone = false;
  let k = 100;
  let top = 0;
  /** The middle of each lane, in pixels. The rest is in units, down from the top. */
  let lanes = [0, 0, 0];
  let gutter = { x0: 0, y0: 3.8, x1: 0, y1: 3.95 };
  let mouth = { x: 0, y: 0 };
  /** From the mouth down to the printer, when the two are apart. */
  let pipe: number[] | null = null;
  const cut = new Map<string, { canvas: HTMLCanvasElement; w: number }>();
  let balls: Ball[] = [];
  const press = [0, 0, 0];
  const tip = spring(0), bell = spring(0), lever = spring(0), toast = spring(0), grown = spring(1);
  let water = FULL, plant = 0, pour = 0, brown = 0, refill = 0;
  let grownThisTime = false;
  let drops: { x: number; y: number; vx: number; vy: number }[] = [];

  const size = (s: Stage) => {
    const { w } = s;
    const h = s.h - 62;
    const pad = parseFloat(getComputedStyle(root).paddingLeft) || 20;
    const wide = w >= 900 || s.h < 440;
    const set = (el: HTMLElement, name: string, v: number) => el.style.setProperty(name, `${v.toFixed(1)}px`);
    let kp: number, px: number, py: number;
    if (wide) {
      // A little is left free on the right, for Aion.
      const room = w - pad * 2 - 44;
      k = Math.min(room / 10.7, h / 4.62, 132);
      const pitch = Math.min(k * 3, (room - k * 3.2) / 3);
      const left = pad + (room - pitch * 3 - k * 3.2) / 2;
      top = (h - k * 4.6) / 2;
      lanes = [0.5, 1.5, 2.5].map((i) => left + pitch * i);
      kp = k;
      px = left + pitch * 3 + k * 1.75;
      py = top + k * 4.44;
      gutter = { x0: lanes[0] - k * 1.12, y0: 3.8, x1: px - k * 1.72, y1: 3.98 };
      mouth = { x: px - kp * 1.47, y: py - kp * 0.4 };
      pipe = null;
    } else {
      const pitch = (w - 20) / 3;
      kp = Math.min(118, (w - pad - 106) / 2.72);
      // The printer, and three lines of its paper, always have room.
      k = Math.min(pitch / 2.02, (h - 140 - kp * 0.72) / 4.05);
      top = 2;
      lanes = [0.5, 1.5, 2.5].map((i) => 10 + pitch * i);
      px = pad + kp * 1.26;
      py = s.h - 60;
      gutter = { x0: 10, y0: 3.8, x1: w - 38, y1: 3.96 };
      mouth = { x: w - 33, y: top + k * 4.05 + 26 };
      pipe = [mouth.x, mouth.y, px + kp * 1.3, py - kp * 0.42];
    }
    buttons.forEach((b, i) => {
      set(b, "left", lanes[i] - Math.min(k * 0.95, w));
      set(b, "top", top);
      set(b, "width", k * 1.9);
      set(b, "height", Math.max(44, k * 1.24));
      set(root, `--x${i}`, lanes[i] - (i === 2 && !wide ? k * 0.3 : 0));
    });
    set(root, "--say", top + k * 4.1 + (wide ? 4 : 0));
    set(root, "--u", kp / UNIT);
    root.style.setProperty("--u", `${(kp / UNIT).toFixed(4)}px`);
    set(root, "--px", px);
    set(root, "--py", py);
    set(root, "--mx", mouth.x);
    set(root, "--my", mouth.y);
    set(root, "--kp", kp);
    set(root, "--k", k);
    set(root, "--roll", wide ? top + 4 : top + k * 4.05 + 26);
    cut.clear();
    // Where everything stands has changed, so a ball on its way is counted as arrived.
    for (const b of balls) onEnd(b.id, b.why);
    balls = [];
  };

  const put = (ctx: CanvasRenderingContext2D, [sx, sy, sw, sh, fx, fy]: Cut, x: number, y: number, scale = 1, turn = 0) => {
    if (!sheet) return;
    const z = (k / UNIT) * scale;
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    ctx.drawImage(sheet, sx, sy, sw, sh, -fx * z, -fy * z, sw * z, sh * z);
    ctx.restore();
  };
  /** A rail of any length: both ends as they are, the middle stretched. Put together once, or the joints would show. */
  const beam = (ctx: CanvasRenderingContext2D, [sx, sy, sw, sh, , fy]: Cut, x0: number, y0: number, x1: number, y1: number, scale: number) => {
    if (!sheet) return;
    const z = (k / UNIT) * scale;
    const [ax, ay, bx, by] = x0 < x1 ? [x0, y0, x1, y1] : [x1, y1, x0, y0];
    const long = Math.hypot(bx - ax, by - ay);
    const name = `${sy} ${long.toFixed(1)}`;
    let made = cut.get(name);
    if (!made) {
      const end = 42, right = sw - 391 + end;
      const [a, b, c] = [end * z, long - end * z, right * z].map((n) => Math.round(n * 2) / 2);
      const { canvas: one, ctx: on } = blank(b + c, sh * z, 2);
      on.drawImage(sheet, sx, sy, end, sh, 0, 0, a, sh * z);
      on.drawImage(sheet, sx + end, sy, 391 - end * 2, sh, a, 0, b - a, sh * z);
      on.drawImage(sheet, sx + 391 - end, sy, right, sh, b, 0, c, sh * z);
      cut.set(name, (made = { canvas: one, w: one.width / 2 }));
    }
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(by - ay, bx - ax));
    ctx.drawImage(made.canvas, 0, -fy * z, made.w, made.canvas.height / 2);
    ctx.restore();
  };
  const Y = (units: number) => top + units * k;
  const onRail = (r: number, way: number, x: number) => {
    const [x0, y0, x1, y1] = RAILS[r];
    return y0 + ((x * way - x0) / (x1 - x0)) * (y1 - y0) - BALL;
  };

  const work = (job: number): string | undefined => {
    if (job === 0) {
      tip.to = 1;
      pour = 1.15;
      if (!water) {
        refill = 2.2;
        return "The can was empty";
      }
      water--;
      return;
    }
    if (job === 1) bell.v = -5.4;
    if (job === 2) {
      lever.to = 1;
      toast.to = 0;
      brown = 0.75;
    }
  };
  const grow = () => {
    if (plant === 2) return;
    plant++;
    grown.at = 0.8;
  };

  /** The way down for one ball, leg by leg. */
  const route = (job: number, ball: Ball): Leg[] => {
    const { way, hit } = LANES[job];
    const c = lanes[job];
    const px = (u: number) => c + u * k;
    const a = RAILS[0][2] * way, b = 0.8 * way, d = RAILS[1][2] * way;
    const land = Math.min(gutter.x1 - 0.12 * k, px(hit[0] + (job === 0 ? -0.2 : 0.42)));
    const low = (x: number) => gutter.y0 + ((x - gutter.x0) / (gutter.x1 - gutter.x0)) * (gutter.y1 - gutter.y0) - BALL;
    return [
      { roll: false, x: c, y: onRail(0, way, 0) },
      { roll: true, x: px(a), y: onRail(0, way, a) },
      { roll: false, x: px(b), y: onRail(1, way, b) },
      { roll: true, x: px(d), y: onRail(1, way, d) },
      { roll: false, x: px(hit[0]), y: hit[1] - BALL, then: () => void (ball.why = work(job)) },
      { roll: false, x: land, y: low(land) },
      { roll: true, x: gutter.x1, y: gutter.y1 - BALL },
      { roll: false, x: mouth.x, y: (mouth.y - top) / k },
    ];
  };

  const advance = (b: Ball, dt: number): boolean => {
    if (b.loose) {
      b.vy += GRAVITY * 1.2 * dt;
      b.x += b.vx * k * dt;
      b.y += b.vy * dt;
      b.turn += b.vx * dt * 5;
      return b.y < 7;
    }
    const leg = b.legs[0];
    const { from } = b;
    from.t += dt;
    const was = b.x;
    let done = false;
    if (leg.roll) {
      const long = Math.hypot((leg.x - from.x) / k, leg.y - from.y);
      const u = Math.min(1, (from.v * from.t + 1.7 * from.t * from.t) / long);
      b.x = from.x + (leg.x - from.x) * u;
      b.y = from.y + (leg.y - from.y) * u;
      done = u >= 1;
      if (done) from.v = from.v + 3.4 * from.t;
    } else {
      const drop = Math.max(0.05, leg.y - from.y);
      // The ball that has just done its job springs up a little first.
      const up = b.legs.length === 3 ? 1.5 : 0;
      const time = (up + Math.sqrt(up * up + 2 * GRAVITY * drop)) / GRAVITY;
      const t = Math.min(time, from.t);
      b.x = from.x + (leg.x - from.x) * (t / time);
      b.y = from.y - up * t + (GRAVITY * t * t) / 2;
      done = t >= time;
      if (done) {
        b.hopV = (GRAVITY * time - up) * 0.24;
        from.v = Math.min(1.3, Math.abs(leg.x - from.x) / k / time);
      }
    }
    b.hopV -= GRAVITY * dt;
    b.hop += b.hopV * dt;
    if (b.hop < 0) [b.hop, b.hopV] = [0, b.hopV < -0.6 ? -b.hopV * 0.3 : 0];
    b.turn += (b.x - was) / (BALL * k);
    if (done) {
      leg.then?.();
      b.legs.shift();
      Object.assign(from, { x: b.x, y: b.y, t: 0 });
      if (!b.legs.length) {
        onEnd(b.id, b.why);
        return false;
      }
    }
    return true;
  };

  const frame = (s: Stage, dt: number) => {
    const { ctx, w, h } = s;
    ctx.clearRect(0, 0, w, h);
    let busy = false;
    const go = (v: ReturnType<typeof spring>, stiff: number, damp: number) => {
      if (still) v.at = v.to;
      else if (pull(v, dt, stiff, damp)) busy = true;
    };
    balls = balls.filter((b) => advance(b, dt));
    if (balls.length) busy = true;
    go(tip, 90, 13);
    go(bell, 70, 1.7);
    go(lever, 300, 20);
    go(toast, 130, 9);
    go(grown, 180, 9);
    for (let i = 0; i < 3; i++)
      if (press[i] > 0) {
        press[i] -= dt;
        busy = true;
      }
    if (brown > 0) {
      busy = true;
      if ((brown -= dt) <= 0) {
        lever.to = 0;
        toast.to = 1;
        toast.v = 9;
      }
    }

    for (let i = 0; i < 3; i++) {
      put(ctx, press[i] > 0 ? CUTS.down : CUTS.up, lanes[i], Y(0.45), 0.86);
      const { way } = LANES[i];
      for (const [x0, y0, x1, y1] of RAILS) beam(ctx, CUTS.rail, lanes[i] + x0 * way * k, Y(y0), lanes[i] + x1 * way * k, Y(y1), 0.62);
    }
    const [a, b, c] = lanes;

    // The plant, and the can that hangs over it.
    const pot = a - (pipe ? 0.68 : 0.76) * k;
    put(ctx, CUTS.ledge, pot, Y(FLOOR), 0.52);
    ctx.save();
    ctx.translate(pot, Y(FLOOR));
    ctx.scale(2 - grown.at, grown.at);
    put(ctx, [CUTS.plant0, CUTS.plant1, CUTS.plant2][plant], 0, 0, 0.8);
    ctx.restore();
    const lean = -0.62 * tip.at;
    const cx = a + 0.24 * k, cy = Y(2.86);
    if (pour > 0) {
      busy = true;
      pour -= dt;
      if (tip.at > 0.75 && !refill && drops.length < 60)
        for (let i = 0; i < 2; i++) drops.push({ x: cx - (0.7 + Math.random() * 0.1) * k, y: cy + (0.1 + Math.random() * 0.16) * k, vx: -(0.2 + Math.random() * 0.5), vy: 0.4 });
      if (pour <= 0) tip.to = 0;
    }
    if (refill > 0) {
      busy = true;
      if ((refill -= dt) <= 0) [refill, water] = [0, FULL];
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = dark ? "#8fc4d0" : "#4a9db0";
    ctx.lineWidth = Math.max(1.5, k * 0.03);
    ctx.beginPath();
    const soil = Y(FLOOR - 0.29);
    drops = drops.filter((d) => {
      d.vy += GRAVITY * dt;
      d.x += d.vx * k * dt;
      d.y += d.vy * k * dt;
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.vx * k * 0.02, d.y - d.vy * k * 0.022);
      if (d.y < soil) return true;
      if (pour < 0.35 && plant < 2 && grown.at === 1 && !grownThisTime) {
        grownThisTime = true;
        grow();
      }
      return false;
    });
    ctx.stroke();
    if (drops.length) busy = true;
    else if (pour <= 0) grownThisTime = false;
    put(ctx, CUTS.can, cx, cy, 0.94, lean);

    put(ctx, CUTS.hook, b - 0.06 * k, Y(2.5), 1);
    put(ctx, CUTS.bell, b - 0.06 * k, Y(2.44), 1.12, bell.at * 0.4);

    const tx = c - 0.06 * k;
    put(ctx, CUTS.ledge, tx, Y(FLOOR), 0.92);
    put(ctx, CUTS.toast, tx, Y(FLOOR - 0.1 - toast.at * 0.34), 0.94);
    put(ctx, CUTS.toaster, tx, Y(FLOOR), 0.98);
    put(ctx, CUTS.lever, tx + 0.41 * k, Y(FLOOR - 0.62 + lever.at * 0.28), 1);

    if (pipe) {
      const [x, y, ex, ey] = pipe;
      ctx.lineJoin = "round";
      ctx.lineCap = "butt";
      for (const [off, thick, ink] of [[7, 15, dark ? "rgba(10,2,4,0.4)" : "rgba(90,40,24,0.22)"], [0, 14, "#7d5a20"], [-1, 10, dark ? "#a67a30" : "#c9974a"], [-3, 3, dark ? "#e0b665" : "#f7dc9c"]] as const) {
        ctx.beginPath();
        ctx.moveTo(x + off * 0.7, y);
        ctx.arcTo(x + off * 0.7, ey + off, ex, ey + off, 24);
        ctx.lineTo(ex, ey + off);
        ctx.lineWidth = thick;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
    }
    beam(ctx, CUTS.gutter, gutter.x0, Y(gutter.y0), gutter.x1, Y(gutter.y1), 0.7);
    for (const q of balls) {
      const n = ((Math.round((q.turn / (Math.PI / 2)) * 8) % 8) + 8) % 8;
      put(ctx, CUTS.balls[n], q.x, Y(q.y - q.hop), 1);
    }
    return busy;
  };

  const stage = makeStage(canvas, { size, frame });
  const fetchArt = async () => {
    const theme = dark ? "dark" : "light";
    const got = await picture(`/assets/images/web/toys/triggerly-parts-${theme}.webp`);
    if (gone || theme !== (dark ? "dark" : "light")) return;
    sheet = got;
    cut.clear();
    stage.wake();
  };
  void fetchArt();

  const onFly = (e: Event) => {
    if (still || !stage.seen()) return;
    const f = (e as CustomEvent<Flight>).detail;
    const box = canvas.getBoundingClientRect();
    const x = f.x - box.left, y = f.y - box.top;
    for (const b of balls) {
      if (b.loose || Math.hypot(b.x - x, Y(b.y) - y) > f.r + BALL * k) continue;
      Object.assign(b, { loose: true, vx: Math.max(-6, Math.min(6, f.vx / k)), vy: Math.min(-1.5, f.vy / k) });
      onEnd(b.id, "The ball was knocked off");
    }
    if (Math.hypot(lanes[1] - x, Y(2.9) - y) < f.r + k * 0.5 && Math.abs(bell.v) < 2) bell.v = -Math.max(-6, Math.min(6, f.vx / 160));
    stage.wake();
  };
  window.addEventListener(FLIGHT_EVENT, onFly);

  return {
    call(job, id) {
      if (balls.length > 7) return false;
      if (still) {
        const why = work(job);
        if (job === 0) {
          tip.to = pour = 0;
          if (why) [refill, water] = [0, FULL];
          else grow();
        }
        if (job === 2) [lever.to, toast.to, brown] = [0, 1, 0];
        stage.wake();
        window.setTimeout(() => onEnd(id, why));
        return true;
      }
      press[job] = 0.16;
      const ball: Ball = { id, x: lanes[job], y: 0.95, vx: 0, vy: 0, turn: 0, hop: 0, hopV: 0, legs: [], from: { x: lanes[job], y: 0.95, t: 0, v: 0 }, loose: false };
      ball.legs = route(job, ball);
      balls.push(ball);
      stage.wake();
      return true;
    },
    setDark(next) {
      if (dark === next) return;
      dark = next;
      void fetchArt();
    },
    stop() {
      gone = true;
      window.removeEventListener(FLIGHT_EVENT, onFly);
      stage.stop();
    },
  };
}
