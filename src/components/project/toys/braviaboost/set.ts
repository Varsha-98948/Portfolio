import { FLIGHT_EVENT, type Flight } from "../../../../lib/aion/flight";
import type { Cut } from "../sprite";
import { makeStage, picture, pull as ease, spring, type Stage } from "../stage";

const SPRITES = "/assets/images/web/toys/braviaboost";
/** The kinds of thing the toolkit switches off, and the three that BraviaBoost refuses to touch. */
export const PLUGS: { name: string; stays?: boolean }[] = [{ name: "Ads" }, { name: "Tracking" }, { name: "Promos" }, { name: "Extras" }, { name: "HDMI", stays: true }, { name: "Tuner", stays: true }, { name: "Casting", stays: true }];
/** What the four tiles on the home screen open: films, music, photos, games. Drawn in a box of 24. */
const APPS = ["M8 5l11 7-11 7z", "M9 18a3 3 0 1 1-2-2.8V5l12-2v12a3 3 0 1 1-2-2.8V7.500L9 9z", "M3 19l6-9 4 6 3-4 5 7zM17 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4z", "M7 8h10a5 5 0 0 1 0 10l-3-3h-4l-3 3A5 5 0 0 1 7 8z"].map((d) => new Path2D(d));

/** Pixels to a unit on each sheet. Everything is seen from 20 degrees above. */
const TV_UNIT = 130, PLUG_UNIT = 150;
const [TALL, OUT] = [Math.cos(0.349), Math.sin(0.349)];
const TV: Cut = [1, 1, 600, 349, 280, 141];
const BOARD: Cut = [1, 352, 867, 167, 391, -2];
const LOOSE: Cut[] = [0, 1, 2, 3].map((i) => [1 + i * 167, 1, 165, 239, 47, 128]);
const FIXED: Cut = [669, 1, 165, 239, 47, 128];
const STRAP: Cut = [836, 1, 240, 175, 75, 48];
const SEAT: Cut = [1, 242, 191, 128, 53, 8];
const LIT: Cut = [194, 242, 34, 36, 16, 15];
const DEAD: Cut = [230, 242, 34, 36, 16, 15];
const TILES = ["#d9d4d0", "#3f78b8", "#8d5cb4", "#c9574a"];

interface Parts {
  canvas: HTMLCanvasElement;
  /** The buttons over the plugs. */
  spots: HTMLElement[];
  out: boolean[];
  still: boolean;
  dark: boolean;
}
export interface Television {
  pull: (i: number, out: boolean) => void;
  /** Someone tries one that is bolted down. */
  tug: (i: number) => void;
  /** Send the highlight to the other end of the home screen. */
  browse: () => void;
  setDark: (dark: boolean) => void;
  stop: () => void;
}

export function createSet({ canvas, spots, out, still, dark }: Parts): Television {
  const root = canvas.parentElement!;
  let sheets: (HTMLImageElement | undefined)[] = [];
  let gone = false;
  let tv = { x: 0, y: 0, k: 1 };
  let boards: { x: number; y: number; k: number }[] = [];
  let size = 1;
  let wide = true;
  const plugs = PLUGS.map((_, i) => ({ x: 0, y: 0, up: spring(out[i] ? 1 : 0), swing: spring(0), jolt: spring(0) }));
  const shake = spring(0);
  /** The highlight: which tile it is on, where it is going, and how far along the step it is. */
  const mark = { at: 0, step: 0, to: 0, t: 0, x: spring(0) };
  /** How often it still goes from one end to the other by itself. */
  let laps = 5;
  const inUse = () => plugs.slice(0, 4).filter((p) => p.up.to === 0).length;

  const size_ = (s: Stage) => {
    const { w } = s;
    const h = s.h - 60;
    wide = w >= 860 || s.h < 440;
    const pad = parseFloat(getComputedStyle(root).paddingLeft) || 20;
    if (wide) {
      // On a phone on its side Aion sits right beside the last plug, so make room.
      const room = w - pad * 2 - (s.h < 440 ? 56 : 0);
      const k = Math.min(1.2, room / 1306, h / 470);
      const left = pad + (room - 1306 * k) / 2;
      const top = h / 2 - 235 * k;
      tv = { x: left + 282 * k, y: top + 196 * k, k: k };
      size = 0.87 * k;
      boards = [{ x: left + 944 * k, y: top + 368 * k, k: 0.93 * k }];
      plugs.forEach((p, i) => Object.assign(p, { x: left + (i < 4 ? 640 + i * 92 : 1022 + (i - 4) * 113) * k, y: top + 368 * k }));
    } else {
      const room = Math.min(w - pad * 2, w < 700 ? 460 : 580, (h - 8) / 1.32);
      const k = room / 780;
      size = (room / 4 / 100) * 0.9;
      const high = 172 * size, board = 104 * k;
      const tvk = Math.max(100, Math.min(room * 0.78, (h - 2 * (high + board)) * 1.72)) / 559;
      const spare = Math.max(0, h - 318 * tvk - 2 * (high + board)) / 3;
      tv = { x: w / 2, y: 4 + spare / 2 + 152 * tvk, k: tvk };
      const one = 4 + 318 * tvk + spare + high;
      boards = [one, one + spare + board + high].map((y) => ({ x: w / 2, y, k }));
      plugs.forEach((p, i) => Object.assign(p, i < 4 ? { x: w / 2 + (i - 1.5) * room * 0.236, y: boards[0].y } : { x: w / 2 + (i - 5) * room * 0.31, y: boards[1].y }));
    }
    const set = (name: string, v: number) => root.style.setProperty(name, `${v.toFixed(1)}px`);
    set("--sx", tv.x - 262 * tv.k);
    set("--sy", tv.y - 128 * tv.k);
    set("--sw", 524 * tv.k);
    set("--sh", 278 * tv.k);
    const face = 0.74 * OUT * TV_UNIT, front = 0.62 * TALL * TV_UNIT;
    set("--row-a", boards[0].y + (face + front * (wide ? 0.6 : 0.66)) * boards[0].k);
    set("--row-b", boards[boards.length - 1].y + (face + front * (wide ? 0.6 : 0.66)) * boards[0].k);
    set("--face", front * boards[0].k);
    plugs.forEach((p, i) => {
      set(`--x${i}`, p.x);
      const half = Math.max(22, 50 * size);
      const tall = Math.max(44, 170 * size);
      spots[i].style.cssText = `left:${p.x - half}px;top:${p.y - tall + 20 * size}px;width:${half * 2}px;height:${tall}px`;
    });
  };

  const put = (ctx: CanvasRenderingContext2D, sheet: number, [sx, sy, sw, sh, fx, fy]: Cut, x: number, y: number, k: number) => {
    const img = sheets[sheet];
    if (img) ctx.drawImage(img, sx, sy, sw, sh, x - fx * k, y - fy * k, sw * k, sh * k);
  };
  const css = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  /** A plain home screen: a row of tiles, the next row peeping in, and the highlight that ought to be quick. */
  const screen = (ctx: CanvasRenderingContext2D, now: number, moving: boolean) => {
    const w = 524 * tv.k, h = 278 * tv.k;
    ctx.save();
    ctx.translate(tv.x - w / 2, tv.y - 124 * tv.k);
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 6 * tv.k);
    ctx.clip();
    const sky = ctx.createRadialGradient(w * 0.32, h * 0.3, 0, w * 0.32, h * 0.3, w * 0.8);
    sky.addColorStop(0, dark ? "#5c1a1c" : "#71211f");
    sky.addColorStop(1, "#12060a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const tw = w * 0.185, th = tw * 0.56, gap = w * 0.035, x0 = (w - tw * 4 - gap * 3) / 2, y0 = h * 0.5;
    css(ctx, x0 - gap * 0.7, y0 - gap * 0.7, tw * 4 + gap * 4.4, th + gap * 1.4, gap, "#1a1113");
    for (let r = 0; r < 2; r++)
      TILES.forEach((c, i) => {
        ctx.globalAlpha = r ? 0.5 : 1;
        css(ctx, x0 + i * (tw + gap), y0 + r * (th + gap * 2.1), tw, th, gap * 0.4, TILES[r ? 3 - i : i]);
        if (r || (mark.at === i && moving && inUse() > 1)) return;
        const z = (th * 0.62) / 24;
        ctx.save();
        ctx.translate(x0 + i * (tw + gap) + tw / 2 - 12 * z, y0 + th / 2 - 12 * z);
        ctx.scale(z, z);
        ctx.fillStyle = i ? "rgba(255, 250, 240, 0.92)" : "rgba(60, 20, 26, 0.8)";
        ctx.fill(APPS[i]);
        ctx.restore();
      });
    ctx.globalAlpha = 1;
    const x = x0 + mark.x.at * (tw + gap);
    const big = gap * 0.28;
    ctx.beginPath();
    ctx.roundRect(x - big, y0 - big, tw + big * 2, th + big * 2, gap * 0.6);
    ctx.lineWidth = Math.max(2, 5 * tv.k);
    ctx.strokeStyle = "#fff7ee";
    ctx.stroke();
    // It is thinking about it.
    if (moving && inUse() > 1) {
      ctx.beginPath();
      ctx.arc(x + tw / 2, y0 + th / 2, th * 0.24, now / 190, now / 190 + 4.4);
      ctx.strokeStyle = "rgba(20, 8, 10, 0.75)";
      ctx.lineWidth = Math.max(2, 6 * tv.k);
      ctx.stroke();
    }
    const gloss = ctx.createLinearGradient(0, 0, w * 0.5, h);
    gloss.addColorStop(0, "rgba(255, 240, 230, 0.13)");
    gloss.addColorStop(0.42, "rgba(255, 240, 230, 0.03)");
    gloss.addColorStop(0.43, "transparent");
    ctx.fillStyle = gloss;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };

  const cable = (ctx: CanvasRenderingContext2D, i: number, x: number, y: number, turn: number) => {
    const thick = Math.max(4, 8.5 * size);
    const path = new Path2D();
    path.moveTo(x, y + 8 * size);
    const [ux, uy] = [Math.sin(turn), -Math.cos(turn)];
    if (wide) {
      const ex = tv.x + 262 * tv.k, ey = tv.y + (96 - i * 25) * tv.k;
      const high = (74 + i * 21) * tv.k;
      path.bezierCurveTo(x + ux * high, y + uy * high, ex + (x - ex) * 0.55, ey - (34 + i * 7) * tv.k, ex, ey);
    } else {
      const ex = tv.x + (i < 4 ? i - 1.5 : (i - 5) * 0.8) * 46 * tv.k, ey = tv.y + 130 * tv.k;
      const high = (y - ey) * (i < 4 ? 0.55 : 0.42) + 8;
      path.bezierCurveTo(x + ux * high, y + uy * high, ex, ey + high, ex, ey);
    }
    const ink = i < 4 ? ["#b8351f", "#b06c1c", "#b39a82", "#a34f62"][i] : "#8d7f77";
    ctx.save();
    ctx.lineCap = "round";
    ctx.translate(5 * size, 11 * size);
    ctx.strokeStyle = "rgba(10, 0, 2, 0.34)";
    ctx.lineWidth = thick * 1.15;
    ctx.stroke(path);
    ctx.translate(-5 * size, -11 * size);
    ctx.strokeStyle = ink;
    ctx.lineWidth = thick;
    ctx.stroke(path);
    ctx.translate(-thick * 0.2, -thick * 0.16);
    ctx.strokeStyle = dark ? "rgba(255, 214, 170, 0.22)" : "rgba(255, 236, 220, 0.4)";
    ctx.lineWidth = thick * 0.24;
    ctx.stroke(path);
    ctx.restore();
  };

  const frame = (s: Stage, dt: number, now: number) => {
    const { ctx, w, h } = s;
    ctx.clearRect(0, 0, w, h);
    let busy = false;
    for (const p of plugs) {
      if (still) p.up.at = p.up.to;
      else {
        if (ease(p.up, dt, 170, 15)) busy = true;
        if (ease(p.swing, dt, 58, 2.6)) busy = true;
        if (ease(p.jolt, dt, 900, 26)) busy = true;
      }
    }
    if (ease(shake, dt, 700, 16)) busy = true;

    // Each plug that is still in makes the highlight wait longer and move in coarser jumps.
    const slow = inUse();
    const moving = mark.at !== mark.to;
    if (moving && still) mark.at = mark.x.at = mark.x.to = mark.to;
    else if (moving) {
      busy = true;
      mark.t += dt;
      const wait = 0.09 + slow * 0.17, go = 0.02 + slow * 0.09;
      if (mark.t > wait) {
        const u = Math.min(1, (mark.t - wait) / go);
        const jumps = Math.max(1, 5 - slow);
        if (slow) mark.x.at = mark.x.to = mark.at + mark.step * (Math.floor(u * jumps) / jumps);
        if (u >= 1) {
          mark.at += mark.step;
          mark.t = 0;
          mark.x.to = mark.at;
          if (mark.at === mark.to && laps-- > 0) turn();
        }
      }
    }
    if (ease(mark.x, dt, 520, 34)) busy = true;

    const at = plugs.map((p, i) => {
      // Out of its socket it hangs from its cable, a little to one side.
      const turn = p.up.at * (i % 2 ? -0.13 : -0.2) + p.swing.at;
      const neck = 172 * size;
      return { x: p.x - p.up.at * 4 * size, y: p.y - neck - p.up.at * 50 * size - p.jolt.at * size, turn, neck };
    });
    const order = wide ? [6, 5, 4, 3, 2, 1, 0] : [4, 5, 6, 0, 1, 2, 3];
    for (const i of order) cable(ctx, i, at[i].x, at[i].y + 44 * size, at[i].turn);
    ctx.save();
    ctx.translate(tv.x, tv.y - 140 * tv.k);
    ctx.rotate(shake.at * 0.02);
    ctx.translate(-tv.x, -tv.y + 140 * tv.k);
    put(ctx, 0, TV, tv.x, tv.y, tv.k);
    screen(ctx, now, moving);
    ctx.restore();
    for (const b of boards) put(ctx, 0, BOARD, b.x, b.y, b.k);
    plugs.forEach((p, i) => {
      const q = at[i];
      put(ctx, 1, SEAT, p.x, p.y, size);
      const b = boards[i > 3 && !wide ? 1 : 0];
      const ly = b.y + (0.74 * OUT + 0.62 * TALL * (wide ? 0.22 : 0.16)) * TV_UNIT * b.k;
      put(ctx, 1, p.up.to ? DEAD : LIT, p.x, ly, Math.max(0.42, size * 0.75));
      if (!p.up.to) {
        const r = 21 * size + 6;
        const glow = ctx.createRadialGradient(p.x, ly, 0, p.x, ly, r);
        glow.addColorStop(0, "rgba(255, 150, 90, 0.7)");
        glow.addColorStop(0.35, "rgba(255, 90, 40, 0.26)");
        glow.addColorStop(1, "rgba(255, 90, 40, 0)");
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = glow;
        ctx.fillRect(p.x - r, ly - r, r * 2, r * 2);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.save();
      if (p.up.at < 0.8) {
        // The pins are inside the socket.
        ctx.beginPath();
        ctx.rect(0, 0, w, p.y + 7 * size);
        ctx.clip();
      }
      ctx.translate(q.x, q.y + 44 * size);
      ctx.rotate(q.turn);
      put(ctx, 1, i < 4 ? LOOSE[i] : FIXED, 0, 118 * size, size);
      ctx.restore();
      if (i > 3) put(ctx, 1, STRAP, p.x, p.y - p.jolt.at * 0.35 * size, size);
    });
    return busy;
  };

  const stage = makeStage(canvas, { size: size_, frame });
  const fetchArt = async () => {
    const t = dark ? "dark" : "light";
    const got = await Promise.all(["tv", "plugs"].map((n) => picture(`${SPRITES}-${n}-${t}.webp`)));
    if (gone || t !== (dark ? "dark" : "light")) return;
    sheets = got;
    stage.wake();
  };
  void fetchArt();

  function turn() {
    mark.to = mark.at > 1 ? 0 : 3;
    mark.step = Math.sign(mark.to - mark.at);
    mark.t = 0;
  }
  const browse = () => {
    laps = Math.max(laps, 5);
    if (mark.at === mark.to) turn();
    stage.wake();
  };
  // Before anything is touched it shows how slow it is, and one plug gives a little to show that it can come out.
  const first = window.setTimeout(browse, 700);
  const nudge = window.setTimeout(() => {
    if (still || plugs.some((p) => p.up.to)) return;
    plugs[0].jolt.v = 560;
    stage.wake();
  }, 2400);

  const onFly = (e: Event) => {
    if (still || !stage.seen()) return;
    const f = (e as CustomEvent<Flight>).detail;
    const box = canvas.getBoundingClientRect();
    const x = f.x - box.left, y = f.y - box.top;
    plugs.forEach((p) => {
      if (Math.abs(x - p.x) > 46 * size + f.r || y > p.y + f.r || y < p.y - 230 * size - f.r) return;
      if (p.up.to) p.swing.v = Math.max(-5, Math.min(5, -f.vx / 190));
      else if (Math.abs(p.jolt.v) < 40) p.jolt.v = 170;
      stage.wake();
    });
  };
  window.addEventListener(FLIGHT_EVENT, onFly);

  return {
    pull(i, isOut) {
      const p = plugs[i];
      p.up.to = isOut ? 1 : 0;
      if (!still) p.swing.v = isOut ? (i % 2 ? 1.9 : -1.9) : 0.6;
      browse();
    },
    tug(i) {
      if (still) return;
      // It gives a little, then the bolts pull it back, and the television feels it.
      plugs[i].jolt.v = 620;
      shake.v = 24;
      stage.wake();
    },
    browse,
    setDark(next) {
      if (dark === next) return;
      dark = next;
      void fetchArt();
    },
    stop() {
      gone = true;
      window.clearTimeout(first);
      window.clearTimeout(nudge);
      window.removeEventListener(FLIGHT_EVENT, onFly);
      stage.stop();
    },
  };
}
