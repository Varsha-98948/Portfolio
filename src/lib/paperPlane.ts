/**
 * A sheet of paper that folds itself into a dart and flies away, drawn on a canvas over the page.
 * The folds are the real ones: two corners, two edges, in half, and the wings back down.
 */

type V3 = [number, number, number];
interface Facet {
  /** Corners on the unfolded sheet, measured from the middle of its top edge. */
  flat: { x: number; y: number }[];
  /** The same corners once the first folds are done, which is where the next crease is measured. */
  now: { x: number; y: number }[];
  side: 1 | -1;
  corner: boolean;
  edge: boolean;
  wing: boolean;
}
interface Pose {
  corner: [number, number];
  edge: [number, number];
  half: number;
  wings: number;
}

const CORNER = Math.PI / 4;
const EDGE = Math.PI / 8;
const FOLD = 1.42;
const FLIGHT = 2.05;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const part = (t: number, from: number, to: number) => {
  const k = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
/** Which side of a crease through the nose a point is on. Positive is the outside. */
const beyond = (p: { x: number; y: number }, side: number, turn: number) => side * p.x * Math.cos(turn) - p.y * Math.sin(turn);

/** Cuts a facet along a crease. The piece outside it, if any, comes second. */
function cut(f: Facet, turn: number): [Facet | null, Facet | null] {
  const inside: Facet = { ...f, flat: [], now: [] };
  const outside: Facet = { ...f, flat: [], now: [] };
  const n = f.now.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = beyond(f.now[i], f.side, turn);
    const b = beyond(f.now[j], f.side, turn);
    const to = a > 1e-6 ? [outside] : a < -1e-6 ? [inside] : [inside, outside];
    for (const g of to) {
      g.flat.push(f.flat[i]);
      g.now.push(f.now[i]);
    }
    if ((a > 1e-6 && b < -1e-6) || (a < -1e-6 && b > 1e-6)) {
      const t = a / (a - b);
      const mid = (p: typeof f.flat) => ({ x: mix(p[i].x, p[j].x, t), y: mix(p[i].y, p[j].y, t) });
      for (const g of [inside, outside]) {
        g.flat.push(mid(f.flat));
        g.now.push(mid(f.now));
      }
    }
  }
  return [inside.now.length > 2 ? inside : null, outside.now.length > 2 ? outside : null];
}

const mirror = (f: Facet, turn: number) =>
  f.now.map((p) => {
    const off = beyond(p, f.side, turn);
    return { x: p.x - 2 * off * f.side * Math.cos(turn), y: p.y + 2 * off * Math.sin(turn) };
  });

function crease(w: number, h: number, wing: number): Facet[] {
  const out: Facet[] = [];
  for (const side of [-1, 1] as const) {
    const flat = [{ x: 0, y: 0 }, { x: (side * w) / 2, y: 0 }, { x: (side * w) / 2, y: h }, { x: 0, y: h }];
    let all: Facet[] = [{ flat, now: flat, side, corner: false, edge: false, wing: false }];
    for (const [turn, name] of [[CORNER, "corner"], [EDGE, "edge"], [wing, "wing"]] as const)
      all = all.flatMap((f) => {
        const [inside, outside] = cut(f, turn);
        if (outside) {
          outside[name] = true;
          if (name !== "wing") outside.now = mirror(outside, turn);
        }
        return [inside, outside].filter((g): g is Facet => !!g);
      });
    out.push(...all);
  }
  return out;
}

/** Turns a point about a crease through the nose. A positive angle lifts the outside towards the reader. */
function bend([x, y, z]: V3, side: number, turn: number, angle: number): V3 {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const off = side * x * c - y * s;
  const along = side * x * s + y * c;
  const o = off * Math.cos(angle) - z * Math.sin(angle);
  return [side * (o * c + along * s), along * c - o * s, z * Math.cos(angle) + off * Math.sin(angle)];
}

export interface Trip {
  canvas: HTMLCanvasElement;
  /** The sheet, already written on. */
  print: HTMLCanvasElement;
  sheet: { left: number; top: number; width: number; height: number };
  paper: [number, number, number];
  /** The folds are done and it has let go of the desk. */
  onLeave: () => void;
  onGone: () => void;
}

/** Starts it, and returns what stops it. */
export function flyAway({ canvas, print, sheet, paper, onLeave, onGone }: Trip): () => void {
  const ctx = canvas.getContext("2d")!;
  const W = document.documentElement.clientWidth;
  const H = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const w = sheet.width;
  const h = sheet.height;
  const wing = Math.atan((0.115 * w) / h);
  const facets = crease(w, h, wing);
  const scrolled = window.scrollY;
  const from = { x: sheet.left + w / 2, y: sheet.top + h / 2 };
  // A long sheet on a phone comes into view while it folds.
  const ready = { x: from.x, y: Math.max(H * 0.42, Math.min(H * 0.58, from.y)) };
  const size = Math.min(0.62, 400 / h, (W * 1.1) / h);
  const path = [
    ready, { x: ready.x + W * 0.02, y: ready.y - H * 0.46 }, { x: W * 0.36, y: H * 0.02 }, { x: W * 0.2, y: H * 0.42 },
    { x: W * 0.08, y: H * 0.72 }, { x: W * 0.5, y: H * 0.98 }, { x: W * 1.2, y: H * 0.08 },
  ];
  const along = (t: number) => {
    const second = t >= 0.46;
    const k = second ? (t - 0.46) / 0.54 : t / 0.46;
    const [a, b, c, d] = second ? path.slice(3) : path;
    const m = 1 - k;
    const at = (n: "x" | "y") => m * m * m * a[n] + 3 * m * m * k * b[n] + 3 * m * k * k * c[n] + k * k * k * d[n];
    const by = (n: "x" | "y") => m * m * (b[n] - a[n]) + 2 * m * k * (c[n] - b[n]) + k * k * (d[n] - c[n]);
    return { x: at("x"), y: at("y"), dx: by("x"), dy: by("y") };
  };

  let frame = 0, last = performance.now(), t = 0;
  let left = false;
  let heading = 0, bank = 0;

  const draw = () => {
    const fly = Math.max(0, (t - FOLD) / FLIGHT);
    const pose: Pose = {
      corner: [part(t, 0.04, 0.32), part(t, 0.14, 0.42)],
      edge: [part(t, 0.42, 0.68), part(t, 0.5, 0.76)],
      half: part(t, 0.76, 1.02),
      wings: part(t, 0.98, 1.24),
    };
    const settle = part(t, 0, 0.8);
    const flown = 0.3 * fly + 0.7 * fly * fly * (3 - 2 * fly);
    const p = along(Math.min(1, flown));
    if (fly > 0) {
      let to = Math.atan2(p.dy, p.dx) + Math.PI / 2;
      while (to - heading > Math.PI) to -= Math.PI * 2;
      while (to - heading < -Math.PI) to += Math.PI * 2;
      const turned = to - heading;
      heading += turned * 0.5;
      bank += (Math.max(-0.85, Math.min(0.85, turned * 7)) - bank) * 0.09;
    }
    // It draws back a little before it goes.
    const pull = part(t, 1.16, FOLD) * (1 - part(fly, 0, 0.12));
    const x = fly ? p.x : mix(from.x, ready.x, settle);
    const y = (fly ? p.y : mix(from.y, ready.y, settle)) + pull * 26 - (window.scrollY - scrolled) * (1 - Math.min(1, fly * 3));
    const depth = fly ? 0.8 + 0.42 * Math.sin(Math.PI * Math.min(1, fly * 1.02)) ** 2 - 0.3 * fly : 1;
    const scale = mix(1, size, part(t, 0.06, 1.2)) * depth;
    // Seen from a little above while it folds, from the side as it closes, and from above again to fly.
    const tilt = 0.5 * part(t, 0.02, 0.4) + 0.32 * part(t, 1.1, FOLD);
    const roll = -0.95 * part(t, 0.7, 0.96) * (1 - 0.72 * part(t, 1.0, 1.36)) + bank;
    const middle = mix(h / 2, h * 0.6, settle);

    const cr = Math.cos(roll), sr = Math.sin(roll), ct = Math.cos(tilt), st = Math.sin(tilt), ch = Math.cos(heading), sh = Math.sin(heading);
    // Without perspective until it flies, so the writing stays in one piece across the creases.
    const near = part(t, 1.05, FOLD) / 2200;
    const place = (v: V3): V3 => {
      const a = v[0] * cr + v[2] * sr;
      const c = v[2] * cr - v[0] * sr;
      const b0 = v[1] - middle;
      const b = b0 * ct + c * st;
      const z = (c * ct - b0 * st) * scale;
      const k = scale / (1 - z * near);
      return [x + (a * ch - b * sh) * k, y + (a * sh + b * ch) * k, z];
    };

    const shown = facets.map((f) => {
      const i = f.side < 0 ? 0 : 1;
      const pts = f.flat.map((q) => {
        let v: V3 = [q.x, q.y, 0];
        if (f.corner) v = bend(v, f.side, CORNER, pose.corner[i] * Math.PI);
        if (f.edge) v = bend(v, f.side, EDGE, pose.edge[i] * Math.PI);
        if (f.wing) v = bend(v, f.side, wing, -pose.wings * 1.46);
        return place(bend(v, f.side, 0, pose.half * 1.5));
      });
      const [a, b, c] = pts;
      const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const s: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n: V3 = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
      const far = Math.hypot(...n) || 1;
      const front = n[2] * f.side > 0;
      const lit = Math.abs(n[0] * -0.42 + n[1] * -0.36 + n[2] * 0.83) / far;
      return { f, pts, front, lit, z: pts.reduce((sum, q) => sum + q[2], 0) / pts.length };
    });

    // Flat, the layers lie on each other in the order they were folded. Once it closes, the four
    // stiff parts are sorted by distance and only the layers inside each keep that order.
    const layer = (s: (typeof shown)[number]) => {
      const i = s.f.side < 0 ? 0 : 1;
      const over = pose.edge[i] > 0.5;
      return !s.f.edge ? (s.f.corner ? 1 : 0) : s.f.corner === over ? 2 : 3;
    };
    const stiff = (s: (typeof shown)[number]) => (s.f.side < 0 ? 0 : 1) + (s.f.wing ? 2 : 0);
    const dist: number[] = [], many: number[] = [], faces: boolean[] = [];
    for (const s of shown) {
      const k = stiff(s);
      dist[k] = (dist[k] ?? 0) + s.z;
      many[k] = (many[k] ?? 0) + 1;
      if (!s.f.edge && !s.f.corner) faces[k] = s.front;
    }
    shown.sort((a, b) => {
      const i = stiff(a);
      const j = stiff(b);
      if (pose.half > 0.02 && i !== j) return dist[i] / many[i] - dist[j] / many[j];
      return (layer(a) - layer(b)) * (pose.half > 0.02 && !faces[i] ? -1 : 1);
    });

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const trace = (pts: V3[]) => {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    };

    // The shadow is thrown from off screen, so that only its soft edge is drawn.
    const lift = 10 + 34 * settle + 90 * Math.min(1, fly * 4);
    ctx.save();
    ctx.shadowColor = `rgba(42, 12, 22, ${(0.4 - 0.2 * Math.min(1, fly * 4)).toFixed(2)})`;
    ctx.shadowBlur = (12 + lift * 0.4) * dpr;
    ctx.shadowOffsetX = (4000 + lift * 0.45) * dpr;
    ctx.shadowOffsetY = lift * dpr;
    ctx.translate(-4000, 0);
    ctx.beginPath();
    for (const s of shown) {
      const pts = Math.sign((s.pts[1][0] - s.pts[0][0]) * (s.pts[2][1] - s.pts[0][1]) - (s.pts[1][1] - s.pts[0][1]) * (s.pts[2][0] - s.pts[0][0])) < 0 ? [...s.pts].reverse() : s.pts;
      trace(pts);
    }
    ctx.fill();
    ctx.restore();

    for (const { f, pts, front, lit } of shown) {
      const light = Math.min(1, 0.72 + 0.34 * lit);
      const [r, g, b] = paper.map((c, i) => Math.round(c * light * (front ? 1 : [0.965, 0.955, 0.93][i])));
      const colour = `rgb(${r}, ${g}, ${b})`;
      ctx.beginPath();
      trace(pts);
      ctx.fillStyle = ctx.strokeStyle = colour;
      ctx.lineWidth = 0.8;
      ctx.fill();
      ctx.stroke();
      if (front) {
        // The three corners that span the most paper say how the writing lies on it.
        const [a] = f.flat;
        const [A] = pts;
        const area = (i: number, j: number) => (f.flat[i].x - a.x) * (f.flat[j].y - a.y) - (f.flat[j].x - a.x) * (f.flat[i].y - a.y);
        let two = 1, three = 2;
        for (let i = 1; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.abs(area(i, j)) > Math.abs(area(two, three))) [two, three] = [i, j];
        const [c, d, C, D] = [f.flat[two], f.flat[three], pts[two], pts[three]];
        const det = area(two, three);
        if (Math.abs(det) > 1) {
          const m = (n: 0 | 1) => {
            const e = C[n] - A[n];
            const o = D[n] - A[n];
            const ax = (e * (d.y - a.y) - o * (c.y - a.y)) / det;
            const ay = (o * (c.x - a.x) - e * (d.x - a.x)) / det;
            return [ax, ay, A[n] - ax * a.x - ay * a.y];
          };
          const [xx, xy, x0] = m(0);
          const [yx, yy, y0] = m(1);
          ctx.save();
          ctx.clip();
          ctx.transform(xx, yx, xy, yy, x0, y0);
          ctx.globalAlpha = Math.min(1, 0.3 + 0.8 * lit);
          ctx.drawImage(print, -w / 2, 0, w, h);
          ctx.restore();
        }
      }
      // A crease shows once it has been made.
      const made = f.edge ? pose.edge[f.side < 0 ? 0 : 1] : f.corner ? pose.corner[f.side < 0 ? 0 : 1] : pose.half;
      ctx.strokeStyle = `rgba(74, 38, 34, ${(0.24 * made).toFixed(2)})`;
      ctx.lineWidth = 0.8;
      if (made > 0.05) ctx.stroke();
    }
  };

  const tick = (now: number) => {
    t += Math.min(0.034, Math.max(0.001, (now - last) / 1000));
    last = now;
    if (!left && t >= FOLD - 0.1) {
      left = true;
      onLeave();
    }
    if (t >= FOLD + FLIGHT) {
      ctx.clearRect(0, 0, W, H);
      onGone();
      return;
    }
    draw();
    frame = requestAnimationFrame(tick);
  };
  draw();
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    canvas.width = canvas.height = 0;
  };
}

/** Copies a small drawing on the sheet: shapes and short words, where they are and as they are turned. */
function drawArt(ctx: CanvasRenderingContext2D, art: SVGSVGElement, box: DOMRect) {
  const seen = Number(getComputedStyle(art).opacity);
  if (!seen) return;
  for (const el of art.querySelectorAll<SVGGraphicsElement>("path, circle, ellipse, text")) {
    const css = getComputedStyle(el);
    const at = el.getScreenCTM();
    if (!at || !el.getClientRects().length || el.closest("defs") || el.querySelector("textPath")) continue;
    let shown = seen;
    for (let up: Element | null = el; up && up !== art; up = up.parentElement) shown *= Number(getComputedStyle(up).opacity);
    if (shown < 0.02) continue;
    ctx.save();
    ctx.globalAlpha = shown;
    ctx.transform(at.a, at.b, at.c, at.d, at.e - box.left, at.f - box.top);
    const get = (name: string) => Number(el.getAttribute(name) ?? 0);
    if (el instanceof SVGTextElement) {
      ctx.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      ctx.textAlign = "center";
      ctx.fillStyle = css.fill;
      ctx.fillText(el.textContent ?? "", get("x"), get("y"));
    } else {
      const shape = el instanceof SVGPathElement ? new Path2D(el.getAttribute("d")!) : new Path2D();
      if (el instanceof SVGCircleElement) shape.arc(get("cx"), get("cy"), get("r"), 0, Math.PI * 2);
      if (el instanceof SVGEllipseElement) shape.ellipse(get("cx"), get("cy"), get("rx"), get("ry"), 0, 0, Math.PI * 2);
      if (css.fill !== "none") {
        // The one gradient in these drawings is Aion's body.
        ctx.fillStyle = css.fill.startsWith("url") ? "#e0e0f5" : css.fill;
        ctx.fill(shape);
      }
      if (css.stroke !== "none") {
        ctx.strokeStyle = css.stroke;
        ctx.lineWidth = parseFloat(css.strokeWidth);
        ctx.lineCap = "round";
        ctx.stroke(shape);
      }
    }
    ctx.restore();
  }
}

/** What is written on the sheet now, copied from the page so that it can be folded. */
export function printSheet(sheet: HTMLElement): HTMLCanvasElement {
  const box = sheet.getBoundingClientRect();
  const canvas = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(box.width * dpr);
  canvas.height = Math.round(box.height * dpr);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  ctx.textBaseline = "alphabetic";
  for (const el of sheet.querySelectorAll<HTMLElement>("[data-print], label, input, textarea")) {
    const r = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    const zoom = r.width / (el.offsetWidth || r.width);
    const x = r.left - box.left;
    const y = r.top - box.top;
    const px = parseFloat(css.fontSize) * zoom;
    ctx.fillStyle = css.color;
    ctx.font = `${css.fontWeight} ${px}px ${css.fontFamily}`;
    if (el instanceof HTMLTextAreaElement) {
      const row = parseFloat(css.lineHeight);
      const top = parseFloat(css.paddingTop);
      ctx.fillStyle = "rgba(42, 15, 26, 0.2)";
      for (let rule = row; rule <= r.height; rule += row) ctx.fillRect(x, y + rule - 1.5, r.width, 1.5);
      ctx.fillStyle = css.color;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y + top - 4, r.width, r.height - top);
      ctx.clip();
      let line = y + top - el.scrollTop + row * 0.72;
      for (const block of el.value.split("\n")) {
        let text = "";
        for (const word of block.split(" ")) {
          if (text && ctx.measureText(`${text} ${word}`).width > r.width) {
            ctx.fillText(text, x, line);
            line += row;
            text = word;
          } else text = text ? `${text} ${word}` : word;
        }
        ctx.fillText(text, x, line);
        line += row;
      }
      ctx.restore();
    } else if (el instanceof HTMLInputElement) ctx.fillText(el.value, x, y + r.height - parseFloat(css.paddingBottom) - px * 0.36);
    else ctx.fillText(el.textContent ?? "", x, y + r.height / 2 + px * 0.34);
    if (el instanceof HTMLInputElement) ctx.fillRect(x, y + r.height - 1.5, r.width, 1);
  }
  const stamp = sheet.querySelector<HTMLElement>("[data-stamp]");
  if (stamp) {
    const r = stamp.getBoundingClientRect();
    const left = r.left - box.left, top = r.top - box.top;
    ctx.fillStyle = "#fff";
    ctx.fillRect(left + 3.5, top + 3.5, r.width - 7, r.height - 7);
    ctx.fillStyle = getComputedStyle(stamp).getPropertyValue("--stamp");
    ctx.fillRect(left + 7, top + 7, r.width - 14, r.height - 14);
    for (const art of stamp.parentElement!.querySelectorAll<SVGSVGElement>("svg")) drawArt(ctx, art, box);
  }
  return canvas;
}
