import { FLIGHT_EVENT, type Flight } from "../../../../lib/aion/flight";
import { makeStage, picture, pull, spring, type Spring, type Stage } from "../stage";
import { DIAL, DIAL_UNIT, KNOB, KNOB_UNIT, LAMP, type Cut } from "./cuts";

const SPRITES = "/assets/images/web/toys";
type Theme = "light" | "dark";
export const panelArt = (t: Theme) => Promise.all([picture(`${SPRITES}/nivaara-dial-${t}.webp`), picture(`${SPRITES}/nivaara-knob-${t}.webp`)]);

export type SignName = "call" | "care" | "notes" | "warning";
export const SIGNS: SignName[] = ["call", "care", "notes", "warning"];
/** What hangs on the three hooks at each level, from the top. */
export const ORDER: SignName[][] = [
  ["notes", "warning", "care"],
  ["care", "notes", "warning"],
  ["care", "call", "warning"],
  ["call", "care", "warning"],
];
/** The middle of each level on the dial, in degrees from straight up. */
export const MIDDLE = [-101.25, -33.75, 33.75, 101.25];
const END = MIDDLE[3];
/** Room for the line above the signs, on a wide and on a narrow screen. */
const SAYS = 48;
const SAYS_SMALL = 38;
/** Signs below the first are this much smaller. */
const SMALL = 0.74;
/** The height of all three, in first signs. */
const TALL = 1 + SMALL * 2;

interface Hung {
  y: Spring;
  x: Spring;
  size: Spring;
  swing: Spring;
  slot: number;
  wait: number;
  /** Off its hook and on its way down. */
  fall: { y: number; v: number; turn: number; spin: number } | null;
  out: boolean;
}
interface Parts {
  canvas: HTMLCanvasElement;
  signs: Record<SignName, HTMLElement>;
  level: number;
  onLevel: (level: number) => void;
  still: boolean;
  dark: boolean;
}
export interface Panel {
  turnTo: (level: number) => void;
  /** Hold the knob, move it by some degrees, let go. */
  grab: () => void;
  drag: (by: number) => void;
  drop: () => void;
  middle: () => { x: number; y: number; r: number };
  poke: (name: SignName, push: number) => void;
  setDark: (dark: boolean) => void;
  stop: () => void;
}

export function createPanel({ canvas, signs, level, onLevel, still, dark }: Parts): Panel {
  const root = canvas.parentElement!;
  let art: Record<Theme, HTMLImageElement[] | null> = { light: null, dark: null };
  let gone = false;
  let held = false;
  const angle = spring(MIDDLE[still ? level : 0]);
  angle.to = MIDDLE[level];
  let raw = angle.at;
  let alarm = 0;
  let dial = { x: 0, y: 0, k: 100 };
  let hooks: { x: number; y: number; cord: number; k: number }[] = [];
  let sign = { w: 300, h: 80 };

  const hung = Object.fromEntries(
    SIGNS.map((n) => [n, { y: spring(0), x: spring(0), size: spring(1), swing: spring(0), slot: -1, wait: 0, fall: null, out: true }])
  ) as unknown as Record<SignName, Hung>;

  const lay = ({ w, h }: Stage) => {
    const wide = w >= 700;
    const room = h - 62;
    const pad = parseFloat(getComputedStyle(root).paddingLeft) || 20;
    let left: number, top: number, high: number;
    if (wide) {
      const r = Math.min(room, 540, w * 0.38) / 2;
      sign.h = Math.min(116, (room - 66 - SAYS) / TALL, (w - pad * 2 - r * 2 - 60) / 4.1);
      sign.w = sign.h * 4.1;
      const gap = Math.min(130, w * 0.075);
      const from = (w - r * 2 - gap - sign.w) / 2;
      dial = { x: from + r, y: room / 2 + 2, k: r / 1.6 };
      left = from + r * 2 + gap + sign.w / 2;
      high = sign.h * TALL + 66 + SAYS;
      top = Math.max(8, room / 2 - high / 2 + 4) + SAYS;
    } else {
      const r = Math.min(w * 0.36, (room - 200 - SAYS_SMALL) / 2, 150);
      dial = { x: w / 2, y: r + 2, k: r / 1.6 };
      top = r * 2 + 16 + SAYS_SMALL;
      sign.h = Math.min(66, (room - top - 50) / TALL);
      sign.w = Math.min(w - pad * 2, sign.h * 5);
      left = w / 2;
    }
    const cords = wide ? [22, 15] : [15, 11];
    const gap = wide ? 9 : 7;
    let y = top;
    hooks = [0, 1, 2].map((i) => {
      const k = i ? SMALL : 1;
      const cord = cords[i ? 1 : 0];
      const one = { x: left, y, cord, k };
      y += cord + sign.h * k + gap;
      return one;
    });
    root.style.setProperty("--lx", `${left}px`);
    root.style.setProperty("--ly", `${top}px`);
    root.style.setProperty("--dx", `${dial.x}px`);
    root.style.setProperty("--dy", `${dial.y}px`);
    root.style.setProperty("--dk", `${dial.k}px`);
    root.style.setProperty("--sw", `${sign.w}px`);
    root.style.setProperty("--sh", `${sign.h}px`);
    for (const n of SIGNS) {
      const s = hung[n];
      if (s.slot < 0) continue;
      const q = hooks[s.slot];
      Object.assign(s.y, { at: q.y, to: q.y, v: 0 });
      Object.assign(s.size, { at: q.k, to: q.k, v: 0 });
    }
  };

  const arrange = (now: number, quiet = false) => {
    const order = ORDER[now];
    SIGNS.forEach((n) => {
      const s = hung[n];
      const slot = order.indexOf(n);
      const old = s.slot;
      s.slot = slot;
      if (slot < 0) {
        if (old >= 0 && !still && !quiet) s.fall = { y: 0, v: -260, turn: s.swing.at, spin: 1.6 };
        else s.out = true;
        return;
      }
      const q = hooks[slot];
      s.y.to = q.y;
      s.size.to = q.k;
      if (s.out || s.fall) {
        s.fall = null;
        s.out = false;
        s.size.at = q.k;
        s.y.at = still || quiet ? q.y : q.y - 46;
        s.x.at = 0;
        s.wait = still || quiet ? 0 : 0.14;
        s.swing.at = still || quiet ? 0 : 0.12;
      } else if (old !== slot && !still) {
        s.wait = slot * 0.045;
        // Going up they pass on the right, going down on the left.
        s.x.v = slot < old ? 420 : -300;
        s.swing.v += slot < old ? -1.6 : 1.3;
      }
      if (still) {
        s.y.at = s.y.to;
        s.size.at = s.size.to;
      }
    });
  };

  const settle = (a: number) => MIDDLE.reduce((best, m, i) => (Math.abs(m - a) < Math.abs(MIDDLE[best] - a) ? i : best), 0);
  const heed = (a: number) => {
    const now = settle(a);
    if (now === level) return;
    level = now;
    arrange(level);
    if (level === 3) alarm = still ? 0 : 2.6;
    onLevel(level);
  };

  const put = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, [sx, sy, sw, sh, fx, fy]: Cut, k: number) => ctx.drawImage(img, sx, sy, sw, sh, -fx * k, -fy * k, sw * k, sh * k);

  const frame = (s: Stage, dt: number) => {
    const { ctx, w, h } = s;
    ctx.clearRect(0, 0, w, h);
    const theme = dark ? "dark" : "light";
    const pictures = art[theme] ?? art.light ?? art.dark;
    let busy = held;
    if (still) angle.at = angle.to;
    else if (pull(angle, dt, held ? 900 : 380, held ? 50 : 21)) busy = true;
    if (!held) heed(angle.to);

    for (const n of SIGNS) {
      const q = hung[n];
      const el = signs[n];
      if (q.fall) {
        busy = true;
        q.fall.v += 2100 * dt;
        q.fall.y += q.fall.v * dt;
        q.fall.turn += q.fall.spin * dt;
        if (q.y.at + q.fall.y > h + 160) {
          q.fall = null;
          q.out = true;
        }
      } else if (!q.out && !still) {
        if (q.wait > 0) {
          q.wait -= dt;
          busy = true;
        } else {
          if (pull(q.y, dt, 150, 17)) busy = true;
          if (pull(q.size, dt, 170, 20)) busy = true;
          if (pull(q.x, dt, 130, 15)) busy = true;
          if (pull(q.swing, dt, 62, 2.7)) busy = true;
          if (Math.abs(q.swing.at) > 0.34) q.swing.at = Math.sign(q.swing.at) * 0.34;
        }
      }
      el.style.visibility = q.out ? "hidden" : "visible";
      if (q.out || !hooks.length) continue;
      const slot = hooks[Math.max(0, q.slot)];
      const cord = slot.cord;
      const x = slot.x + q.x.at, y = q.y.at + (q.fall?.y ?? 0), turn = q.fall?.turn ?? q.swing.at;
      const k = q.size.at;
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${turn.toFixed(4)}rad) translateY(${cord}px) scale(${k.toFixed(4)}) translateX(-50%)`;
      // The cord runs from the hook to a hole in each upper corner.
      const hole = sign.w * k * 0.5 - sign.h * k * 0.16, low = cord + sign.h * k * 0.15;
      for (const [dx, dy, paint, thick] of [[3, 5, dark ? "rgba(8,2,4,0.4)" : "rgba(60,26,14,0.26)", 2.4], [0, 0, dark ? "#a9885c" : "#8a6238", 1.9]] as const) {
        ctx.save();
        ctx.translate(x + dx, y + dy);
        ctx.rotate(turn);
        ctx.beginPath();
        ctx.moveTo(-hole, low);
        ctx.lineTo(0, 0);
        ctx.lineTo(hole, low);
        ctx.lineWidth = thick;
        ctx.lineJoin = "round";
        ctx.strokeStyle = paint;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (!pictures) return busy;
    const lamp = LAMP[theme];
    for (const q of hooks) {
      ctx.save();
      ctx.translate(q.x, q.y);
      put(ctx, pictures[1], lamp.hook, q.k === 1 ? 0.74 : 0.6);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(dial.x, dial.y);
    put(ctx, pictures[0], DIAL[theme], dial.k / DIAL_UNIT);
    // The lamp blinks a few times, then stays lit.
    const lit = level === 3 && (still || alarm <= 0 || Math.sin(alarm * 9.7) > -0.35);
    if (alarm > 0) {
      alarm -= dt;
      busy = true;
    }
    ctx.save();
    ctx.translate(0, dial.k * 1.06);
    put(ctx, pictures[1], lamp.off, (dial.k / KNOB_UNIT) * 0.5);
    // Red glass over the brass: dark at the rim, bright where the window or the bulb is.
    const r = dial.k * 0.172;
    const glass = ctx.createRadialGradient(lit ? 0 : -r * 0.35, lit ? 0 : -r * 0.4, r * 0.05, 0, 0, r);
    for (const [at, c] of lit ? ([[0, "#fff1d8"], [0.3, "#ffab86"], [0.62, "#ff4a33"], [1, "#c5141c"]] as const) : ([[0, "#c4414b"], [0.45, "#8f1b2a"], [1, "#4d0a16"]] as const)) glass.addColorStop(at, c);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.46, r * 0.3, r * 0.15, -0.7, 0, 7);
    ctx.fillStyle = "rgba(255, 246, 236, 0.72)";
    ctx.fill();
    if (lit) {
      const reach = dial.k * (dark ? 1 : 0.4);
      const glow = ctx.createRadialGradient(0, 0, r, 0, 0, reach);
      glow.addColorStop(0, "rgba(255, 60, 36, 0.5)");
      glow.addColorStop(0.4, "rgba(255, 60, 36, 0.15)");
      glow.addColorStop(1, "rgba(255, 60, 36, 0)");
      if (dark) ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, reach, 0, 7);
      ctx.arc(0, 0, r, 0, 7, true);
      ctx.fill();
    }
    ctx.restore();
    const step = (END * 2) / (KNOB[theme].length - 1);
    const n = Math.min(KNOB[theme].length - 1, Math.max(0, Math.round((angle.at + END) / step)));
    ctx.rotate(((angle.at - (n * step - END)) * Math.PI) / 180);
    put(ctx, pictures[1], KNOB[theme][n], dial.k / KNOB_UNIT);
    ctx.restore();
    return busy;
  };

  const stage = makeStage(canvas, { size: lay, frame });
  arrange(level, true);
  if (!still)
    SIGNS.forEach((n, i) => {
      hung[n].y.at = hung[n].y.to - 26;
      hung[n].swing.at = (i % 2 ? 0.07 : -0.09) * (1 + i * 0.2);
    });
  for (const n of SIGNS) hung[n].size.at = hung[n].size.to;
  // The knob starts at the first level, but that isn't news.
  const first = level;
  const fetchArt = async (t: Theme) => {
    art[t] = await panelArt(t);
    if (!gone) stage.wake();
  };
  void fetchArt(dark ? "dark" : "light");
  level = first;
  stage.wake();

  const poke = (n: SignName, push: number) => {
    const q = hung[n];
    if (still || q.out || q.fall) return;
    q.swing.v += Math.max(-2.6, Math.min(2.6, push));
    stage.wake();
  };
  const onFly = (e: Event) => {
    if (still || !stage.seen()) return;
    const f = (e as CustomEvent<Flight>).detail;
    const box = canvas.getBoundingClientRect();
    const x = f.x - box.left, y = f.y - box.top;
    for (const n of SIGNS) {
      const q = hung[n];
      if (q.out || q.fall) continue;
      const slot = hooks[q.slot];
      const half = (sign.w * q.size.at) / 2, mid = q.y.at + slot.cord + (sign.h * q.size.at) / 2;
      if (Math.abs(x - slot.x) < half + f.r && Math.abs(y - mid) < (sign.h * q.size.at) / 2 + f.r && Math.abs(q.swing.v) < 1.2) poke(n, -f.vx / 380 || 1);
    }
  };
  window.addEventListener(FLIGHT_EVENT, onFly);

  return {
    turnTo(next) {
      angle.to = raw = MIDDLE[next];
      heed(angle.to);
      stage.wake();
    },
    grab() {
      held = true;
      raw = angle.at;
      stage.wake();
    },
    drag(by) {
      raw += by;
      // Past either end it gives a little, then no more.
      const over = Math.abs(raw) - END;
      angle.to = over > 0 ? Math.sign(raw) * (END + Math.min(9, over * 0.25)) : raw;
      if (over > 60) raw = Math.sign(raw) * (END + 60);
      heed(angle.to);
      stage.wake();
    },
    drop() {
      held = false;
      angle.to = raw = MIDDLE[settle(angle.to)];
      stage.wake();
    },
    middle: () => ({ x: dial.x, y: dial.y, r: dial.k * 1.56 }),
    poke,
    setDark(next) {
      if (dark === next) return;
      dark = next;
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
