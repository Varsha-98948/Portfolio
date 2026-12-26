import { FLIGHT_EVENT, type Flight } from "../../lib/aion/flight";

interface Picture {
  item: HTMLElement;
  link: HTMLElement;
  swing: HTMLElement;
  frame: HTMLElement;
  shade: HTMLElement;
  glint: HTMLElement;
  cords: SVGPathElement[];
  /** The hook, and the size of the frame below it. */
  x: number;
  y: number;
  cordage: number;
  w: number;
  h: number;
  round: boolean;
  /** How far it has swung about its hook, and how crooked it hangs on its cord. */
  a: number;
  va: number;
  t: number;
  vt: number;
  moving: boolean;
}

const GRAVITY = 2400;
const between = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/**
 * Pictures with some weight to them, and the light that falls on them. Brushing past sets them swinging and
 * leaves them a little crooked, a hand can pull them about, and Aion knocks them. They level themselves slowly.
 */
export function hangPictures(root: HTMLElement, still: boolean) {
  let pictures: Picture[] = [];
  let W = 1, H = 1;
  let frame = 0, last = 0;
  let near = false, greeted = false, steered = false;
  const at = { x: 0, y: 0 };
  const to = { x: 0, y: 0 };
  let before: { x: number; y: number; t: number } | null = null;
  let held: { p: Picture; id: number; x: number; y: number; moved: boolean; now: { x: number; y: number } } | null = null;
  let dragged = false;

  const find = <T extends Element>(el: Element, name: string) => el.querySelector<T>(name)!;

  const drawPicture = (p: Picture) => {
    p.swing.style.transform = p.a ? `rotate(${p.a.toFixed(4)}rad)` : "";
    p.frame.style.transform = p.t ? `rotate(${p.t.toFixed(4)}rad)` : "";
    // The cord runs from two rings on the back of the frame over the hook.
    const cos = Math.cos(p.t), sin = Math.sin(p.t);
    const cy = p.cordage + p.h / 2;
    const ring = (side: number) => {
      const rx = side * p.w * 0.3, ry = (p.round ? -0.4 * p.h : -0.5 * p.h) + 9;
      return `${(p.w / 2 + rx * cos - ry * sin).toFixed(1)} ${(cy + rx * sin + ry * cos).toFixed(1)}`;
    };
    const d = `M${ring(-1)}L${(p.w / 2).toFixed(1)} 0L${ring(1)}`;
    p.cords.forEach((c) => c.setAttribute("d", d));
  };

  const drawLight = () => {
    for (const p of pictures) {
      const dx = (p.x - at.x) / W;
      const dy = (p.y + p.cordage + p.h / 2 - at.y) / H;
      p.shade.style.transform = `translate(${between(dx * 52, -26, 26).toFixed(1)}px, ${between(16 + dy * 20, 8, 30).toFixed(1)}px)`;
      p.glint.style.transform = `translateX(${between(dx * -150, -90, 90).toFixed(1)}%)`;
      p.item.style.setProperty("--near", between(1.25 - Math.hypot(dx * W, dy * H) / 430, 0, 1).toFixed(2));
    }
  };

  const measure = () => {
    const r = root.getBoundingClientRect();
    W = r.width;
    H = r.height;
    const was = pictures;
    pictures = [...root.querySelectorAll<HTMLElement>("[data-picture]")].map((item, i) => {
      const cordage = find<HTMLElement>(item, "[data-cord]").offsetHeight;
      let x = item.offsetWidth / 2, y = -cordage;
      for (let el: HTMLElement | null = item; el && el !== root; el = el.offsetParent as HTMLElement | null) {
        x += el.offsetLeft;
        y += el.offsetTop;
      }
      return {
        item,
        link: find(item, "a"),
        swing: find(item, ".hung-swing"),
        frame: find(item, ".hung-frame"),
        shade: find(item, ".hung-shade"),
        glint: find(item, ".hung-glint"),
        cords: [...item.querySelectorAll<SVGPathElement>(".hung-cord path")],
        x, y, cordage,
        w: item.offsetWidth,
        h: item.offsetHeight,
        round: item.dataset.picture === "round",
        a: was[i]?.a ?? 0,
        va: was[i]?.va ?? 0,
        t: was[i]?.t ?? 0,
        vt: was[i]?.vt ?? 0,
        moving: was[i]?.moving ?? false,
      } satisfies Picture;
    });
    if (held) held.p = pictures.find((p) => p.item === held!.p.item)!;
    if (!steered) {
      to.x = W * 0.3;
      to.y = H * 0.24;
    }
    pictures.forEach(drawPicture);
  };

  const move = (p: Picture, dt: number) => {
    const long = p.cordage + p.h / 2;
    if (held?.moved && held.p === p) {
      const grab = { x: held.x - p.x, y: held.y - p.y };
      const hand = { x: held.now.x - p.x, y: held.now.y - p.y };
      const want = between(Math.atan2(grab.x, grab.y) - Math.atan2(hand.x, Math.max(20, hand.y)), -0.46, 0.46);
      const lean = between(((hand.y - grab.y) * between(grab.x / (p.w * 0.3), -1, 1)) / p.w, -0.3, 0.3);
      p.va = (p.va + (want - p.a) * 420 * dt) * Math.exp(-30 * dt);
      p.vt = (p.vt + (lean - p.t) * 420 * dt) * Math.exp(-30 * dt);
    } else {
      p.va = (p.va - Math.sin(p.a) * (GRAVITY / long) * dt) * Math.exp(-1.35 * dt);
      // The cord grips the hook, so a crooked picture only creeps back.
      p.vt *= Math.exp(-9 * dt);
      p.t *= Math.exp(-0.75 * dt);
    }
    p.a = between(p.a + p.va * dt, -0.5, 0.5);
    p.t = between(p.t + p.vt * dt, -0.32, 0.32);
    const quiet = held?.p !== p && Math.abs(p.a) < 0.002 && Math.abs(p.va) < 0.01 && Math.abs(p.t) < 0.0014 && Math.abs(p.vt) < 0.01;
    if (quiet) p.a = p.va = p.t = p.vt = 0;
    p.moving = !quiet;
    drawPicture(p);
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = between((now - last) / 1000, 0.001, 0.05);
    last = now;
    const ease = still ? 1 : 1 - Math.exp(-6 * dt);
    const off = Math.abs(to.x - at.x) + Math.abs(to.y - at.y);
    if (off > 0) {
      at.x = off < 0.4 ? to.x : at.x + (to.x - at.x) * ease;
      at.y = off < 0.4 ? to.y : at.y + (to.y - at.y) * ease;
      drawLight();
    }
    for (const p of pictures) if (p.moving) for (let i = 0; i < 2; i++) move(p, dt / 2);
    if (at.x !== to.x || at.y !== to.y || pictures.some((p) => p.moving)) wake();
  };
  const wake = () => {
    if (frame || !near) return;
    if (performance.now() - last > 100) last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Pushes a picture at a point, by so many pixels. */
  const push = (p: Picture, x: number, y: number, dx: number, dy: number, much: number) => {
    const rx = x - p.x, ry = y - p.y - p.cordage - p.h / 2;
    p.va = between(p.va - (dx * much) / (p.cordage + p.h / 2), -2.6, 2.6);
    p.vt = between(p.vt + ((rx * dy - ry * dx) / (p.w * p.h)) * 7 * much, -2.4, 2.4);
    p.moving = true;
  };
  const over = (p: Picture, x: number, y: number, room = 0) =>
    Math.abs(x - p.x) < p.w / 2 + room && y > p.y + p.cordage - room && y < p.y + p.cordage + p.h + room;

  const spot = (e: { clientX: number; clientY: number }) => {
    const r = root.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onMove = (e: PointerEvent) => {
    const { x, y } = spot(e);
    steered = true;
    to.x = x;
    to.y = y;
    if (held && e.pointerId === held.id) {
      held.now = { x, y };
      if (!held.moved && Math.hypot(x - held.x, y - held.y) > 7) {
        held.moved = dragged = true;
        held.p.moving = true;
        held.p.link.setPointerCapture(e.pointerId);
        root.toggleAttribute("data-holding", true);
      }
    } else if (!still && e.pointerType === "mouse" && before && e.timeStamp - before.t < 100) {
      const dx = x - before.x, dy = y - before.y;
      const quick = between(Math.hypot(dx, dy) / Math.max(4, e.timeStamp - before.t) / 1.6, 0, 1);
      if (quick > 0.12) for (const p of pictures) if (over(p, x, y)) push(p, x, y, dx * quick, dy * quick, 1);
    }
    before = { x, y, t: e.timeStamp };
    wake();
  };
  const onDown = (e: PointerEvent) => {
    dragged = false;
    if (still || e.button !== 0) return;
    const p = pictures.find((q) => q.swing.contains(e.target as Node));
    const { x, y } = spot(e);
    if (p) held = { p, id: e.pointerId, x, y, moved: false, now: { x, y } };
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== held?.id) return;
    held = null;
    root.toggleAttribute("data-holding", false);
    wake();
  };
  /** Letting go of a picture is not a press on it. */
  const onClick = (e: MouseEvent) => {
    if (!dragged) return;
    dragged = false;
    e.preventDefault();
    e.stopPropagation();
  };
  const onLeave = () => (before = null);
  const noGhost = (e: Event) => e.preventDefault();

  const onFly = (e: Event) => {
    if (!near || still) return;
    const f = (e as CustomEvent<Flight>).detail;
    const { x, y } = spot({ clientX: f.x, clientY: f.y });
    if (y < -90 || y > H + 90) return;
    let hit = false;
    for (const p of pictures) {
      if (!over(p, x, y, f.r)) continue;
      push(p, between(x, p.x - p.w / 2, p.x + p.w / 2), y, f.vx * 0.05, f.vy * 0.05, 1.5);
      hit = true;
    }
    if (hit) wake();
  };

  measure();
  at.x = to.x;
  at.y = to.y;
  drawLight();
  const resized = new ResizeObserver(() => {
    measure();
    drawLight();
    wake();
  });
  resized.observe(root);
  const seen = new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      if (!near) {
        cancelAnimationFrame(frame);
        frame = 0;
        return;
      }
      if (!greeted && !still) {
        greeted = true;
        pictures.forEach((p, i) => {
          p.va = (i % 2 ? 0.2 : -0.16) * (1 + i * 0.12);
          p.moving = true;
        });
      }
      wake();
    },
    { rootMargin: "-12% 0px" }
  );
  seen.observe(root);
  root.addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointercancel", onUp);
  root.addEventListener("pointerleave", onLeave);
  root.addEventListener("click", onClick, true);
  root.addEventListener("dragstart", noGhost);
  window.addEventListener(FLIGHT_EVENT, onFly);

  return () => {
    near = false;
    cancelAnimationFrame(frame);
    resized.disconnect();
    seen.disconnect();
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerdown", onDown);
    root.removeEventListener("pointerup", onUp);
    root.removeEventListener("pointercancel", onUp);
    root.removeEventListener("pointerleave", onLeave);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("dragstart", noGhost);
    window.removeEventListener(FLIGHT_EVENT, onFly);
  };
}
