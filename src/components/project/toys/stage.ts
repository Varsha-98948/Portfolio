export interface Stage {
  ctx: CanvasRenderingContext2D;
  /** The size of the canvas in CSS pixels. */
  w: number;
  h: number;
  /** Device pixels for each CSS pixel. */
  sharp: number;
  /** Something has changed, so draw again. */
  wake: () => void;
  /** Is it on screen, with the window in front? */
  seen: () => boolean;
  stop: () => void;
}

interface Parts {
  /** The canvas now has this size. Called before the first frame and after every change. */
  size: (stage: Stage) => void;
  /** One frame. dt is in seconds. Return false once nothing moves any more, and the frames stop. */
  frame: (stage: Stage, dt: number, now: number) => boolean;
}

/** A canvas that keeps the size of its box and only draws while it is on screen and something moves. */
export function makeStage(canvas: HTMLCanvasElement, { size, frame }: Parts): Stage {
  const box = canvas.parentElement!;
  let raf = 0;
  let last = 0;
  let near = false;
  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    stage.ctx.setTransform(stage.sharp, 0, 0, stage.sharp, 0, 0);
    if (frame(stage, dt, now)) raf = requestAnimationFrame(tick);
  };
  const stage: Stage = {
    ctx: canvas.getContext("2d")!,
    w: 0,
    h: 0,
    sharp: 1,
    seen: () => near && !document.hidden,
    wake: () => {
      if (raf || !stage.seen() || !stage.w) return;
      last = performance.now() - 16;
      raf = requestAnimationFrame(tick);
    },
    stop: () => {
      cancelAnimationFrame(raf);
      raf = 0;
      near = false;
      grow.disconnect();
      watch.disconnect();
      document.removeEventListener("visibilitychange", shown);
      canvas.width = canvas.height = 0;
    },
  };
  const fit = () => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    if (w === stage.w && h === stage.h && sharp === stage.sharp) return;
    Object.assign(stage, { w, h, sharp });
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    size(stage);
    // A canvas that changes size is empty until it is drawn on, so don't wait for the next frame.
    stage.ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    frame(stage, 0.001, performance.now());
    stage.wake();
  };
  const shown = () => {
    if (stage.seen()) stage.wake();
    else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const grow = new ResizeObserver(fit);
  const watch = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    shown();
  });
  document.addEventListener("visibilitychange", shown);
  fit();
  grow.observe(box);
  watch.observe(canvas);
  return stage;
}

/** A sheet to draw on once and copy from many times. */
export function sheet(w: number, h: number, sharp: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w * sharp));
  canvas.height = Math.max(1, Math.ceil(h * sharp));
  const ctx = canvas.getContext("2d")!;
  ctx.scale(sharp, sharp);
  return { canvas, ctx };
}

const kept = new Map<string, Promise<HTMLImageElement>>();
/** A picture, decoded and ready to draw. Asked for twice, it is fetched once. */
export function picture(src: string): Promise<HTMLImageElement> {
  const had = kept.get(src);
  if (had) return had;
  const img = new Image();
  img.src = src;
  const ready = img.decode().then(() => img);
  ready.catch(() => kept.delete(src));
  kept.set(src, ready);
  return ready;
}

/** A value on a spring. True while it is still moving. */
export interface Spring {
  at: number;
  to: number;
  v: number;
}
export const spring = (at: number): Spring => ({ at, to: at, v: 0 });
export function pull(s: Spring, dt: number, stiff = 260, damp = 24): boolean {
  // Two short steps, so a slow frame can't make it swing wider.
  for (let i = 0; i < 2; i++) {
    s.v += ((s.to - s.at) * stiff - s.v * damp) * (dt / 2);
    s.at += s.v * (dt / 2);
  }
  const span = Math.max(1, Math.abs(s.to));
  if (Math.abs(s.to - s.at) < 0.0008 * span && Math.abs(s.v) < 0.01 * span) {
    s.at = s.to;
    s.v = 0;
    return false;
  }
  return true;
}

const WAYS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
/**
 * Arrow keys for many buttons that lie about on a surface: the focus moves to the nearest one that way.
 * Only one of them has tabIndex 0. True when it moved.
 */
export function steer(e: KeyboardEvent, root: HTMLElement, selector: string): boolean {
  const way = WAYS[e.key];
  const from = document.activeElement;
  if (!way || !(from instanceof HTMLElement) || !root.contains(from) || !from.matches(selector)) return false;
  e.preventDefault();
  const middle = (el: Element) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const [x, y] = middle(from);
  let best: HTMLElement | null = null;
  let least = Infinity;
  for (const el of root.querySelectorAll<HTMLElement>(selector)) {
    if (el === from) continue;
    const [ex, ey] = middle(el);
    const along = (ex - x) * way[0] + (ey - y) * way[1];
    const aside = Math.abs((ex - x) * way[1]) + Math.abs((ey - y) * way[0]);
    if (along < 4) continue;
    const cost = along + aside * 2;
    if (cost < least) [least, best] = [cost, el];
  }
  if (!best) return true;
  from.tabIndex = -1;
  best.tabIndex = 0;
  best.focus({ preventScroll: true });
  return true;
}
