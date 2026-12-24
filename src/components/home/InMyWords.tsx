import { useEffect, useRef, type CSSProperties } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { FLIGHT_EVENT, type Flight } from "../../lib/aion/flight";

/** Varsha's own words. The parts between stars are the ones that matter most. */
const TEXT =
  "For me, writing code is only one part of the process. I enjoy *understanding the problem,* designing something that *makes sense,* and refining the *small details* that make people want to keep using what I've built.";

const WORDS = TEXT.split("*").flatMap((part, i) =>
  part
    .trim()
    .split(" ")
    .map((word) => ({ word, key: i % 2 === 1 }))
);

interface Loose {
  el: HTMLElement;
  /** Its place in the sentence, and half its size. */
  cx: number;
  cy: number;
  hw: number;
  hh: number;
  /** How far it is from there, and how fast it moves. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  /** Thrown words fly for a moment before the sentence calls them back. */
  free: number;
}

/**
 * One paragraph on the same wall as the hero. The light reaches it word by word as it scrolls into view.
 * The words are loose: the pointer brushes them aside, any of them can be picked up and thrown, and Aion
 * scatters the ones it flies through. They always find their way back into the sentence.
 */
export function InMyWords() {
  const still = useReducedMotionPref();
  const text = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: text, offset: ["start 0.92", "end 0.76"] });
  const light = (at: number) => text.current?.style.setProperty("--lit", (at * (WORDS.length + 3)).toFixed(2));
  useMotionValueEvent(scrollYProgress, "change", light);

  useEffect(() => {
    if (still) return;
    const el = text.current!;
    let words: Loose[] = [];
    let frame = 0, last = 0, calm = 0;
    let near = false;
    /** The pointer, when it is over the words. */
    let hand: { x: number; y: number } | null = null;
    let held: { word: Loose; id: number; dx: number; dy: number; sx: number; sy: number; moved: boolean } | null = null;
    let trail: { x: number; y: number; t: number }[] = [];

    const measure = () => {
      const was = words;
      words = [...el.querySelectorAll<HTMLElement>("[data-word]")].map((w, i) => ({
        el: w,
        cx: w.offsetLeft + w.offsetWidth / 2,
        cy: w.offsetTop + w.offsetHeight / 2,
        hw: w.offsetWidth / 2,
        hh: w.offsetHeight * 0.36,
        x: was[i]?.x ?? 0,
        y: was[i]?.y ?? 0,
        vx: 0,
        vy: 0,
        turn: was[i]?.turn ?? 0,
        spin: 0,
        free: 0,
      }));
    };

    /** Pushes a word straight away from a point, harder the closer it is. */
    const push = (w: Loose, x: number, y: number, reach: number, force: number) => {
      const dx = w.cx + w.x - Math.max(w.cx + w.x - w.hw, Math.min(w.cx + w.x + w.hw, x));
      const px = dx + (w.cx + w.x - x) * 0.12;
      const py = w.cy + w.y - y;
      const gapX = Math.max(0, Math.abs(w.cx + w.x - x) - w.hw);
      const gapY = Math.max(0, Math.abs(py) - w.hh);
      const close = 1 - Math.hypot(gapX, gapY) / reach;
      if (close <= 0) return false;
      const far = Math.hypot(px, py) || 1;
      w.vx += (px / far) * close * force * 0.6;
      w.vy += (py / far) * close * force;
      w.spin += ((x - w.cx - w.x) / w.hw) * close * force * 0.05 * Math.sign(py || 1);
      return true;
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      let fast = false;
      for (const w of words) {
        if (held?.moved && w === held.word) {
          w.turn += (Math.max(-14, Math.min(14, w.vx * 0.012)) - w.turn) * 0.2;
          w.vx *= 0.8;
        } else {
          if (hand && !held?.moved) push(w, hand.x, hand.y, 58, 3400 * dt);
          if (held?.moved) push(w, held.word.cx + held.word.x, held.word.cy + held.word.y, 26, 3600 * dt);
          w.free = Math.max(0, w.free - dt);
          const pull = w.free ? 14 : 150;
          const drag = Math.exp(-(w.free ? 1.6 : 11) * dt);
          w.vx = (w.vx - w.x * pull * dt) * drag;
          w.vy = (w.vy - w.y * pull * dt) * drag;
          w.spin = (w.spin - w.turn * (w.free ? 8 : 130) * dt) * Math.exp(-(w.free ? 1.2 : 9) * dt);
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          w.turn += w.spin * dt;
          // A word in the air knocks into the others.
          if (w.free) for (const o of words) if (o !== w && !o.free) push(o, w.cx + w.x, w.cy + w.y, 22, 5200 * dt);
        }
        const quick = Math.abs(w.vx) + Math.abs(w.vy) + Math.abs(w.spin) > 1.5;
        fast ||= quick;
        if (quick || Math.abs(w.x) + Math.abs(w.y) + Math.abs(w.turn) > 0.3) {
          w.el.style.transform = `translate(${w.x.toFixed(2)}px, ${w.y.toFixed(2)}px) rotate(${w.turn.toFixed(2)}deg)`;
        } else if (w.el.style.transform) {
          w.x = w.y = w.vx = w.vy = w.turn = w.spin = 0;
          w.el.style.transform = "";
        }
      }
      // It also rests while a pointer lies still between the words.
      calm = fast ? 0 : calm + 1;
      if (calm < 20) next();
    };
    const wake = () => {
      calm = 0;
      next();
    };
    const next = () => {
      if (frame || !near) return;
      if (performance.now() - last > 100) last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const spot = (e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      const at = spot(e);
      if (held && e.pointerId === held.id) {
        const { word } = held;
        if (!held.moved && Math.hypot(at.x - held.sx, at.y - held.sy) < 5) return;
        held.moved = true;
        word.el.dataset.held = "";
        const x = at.x + held.dx;
        const y = at.y + held.dy;
        word.vx = (x - word.x) / 0.016;
        word.x = x;
        word.y = y;
        trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { ...at, t: e.timeStamp }];
      }
      if (e.pointerType === "mouse") hand = at;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      const word = words.find((w) => w.el === (e.target as Element).closest("[data-word]"));
      if (!word || e.button !== 0) return;
      const at = spot(e);
      word.el.setPointerCapture(e.pointerId);
      held = { word, id: e.pointerId, dx: word.x - at.x, dy: word.y - at.y, sx: at.x, sy: at.y, moved: false };
      trail = [];
    };
    const onUp = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const { word, moved } = held;
      held = null;
      delete word.el.dataset.held;
      if (!moved) {
        // Only pressed: it hops.
        if (e.type === "pointerup") {
          word.vy = -520;
          word.spin = 160 * (Math.random() < 0.5 ? -1 : 1);
        }
      } else {
        const first = trail.find((p) => e.timeStamp - p.t < 90);
        const end = trail[trail.length - 1];
        const time = first ? Math.max(0.016, (end.t - first.t) / 1000) : 1;
        word.vx = first ? Math.max(-2600, Math.min(2600, (end.x - first.x) / time)) : 0;
        word.vy = first ? Math.max(-2600, Math.min(2600, (end.y - first.y) / time)) : 0;
        word.spin = word.vx * 0.22;
        word.free = Math.hypot(word.vx, word.vy) > 300 ? 0.55 : 0;
      }
      wake();
    };
    const onLeave = () => {
      hand = null;
      wake();
    };
    const onFly = (e: Event) => {
      if (!near) return;
      const f = (e as CustomEvent<Flight>).detail;
      const { x, y } = spot({ clientX: f.x, clientY: f.y });
      let hit = false;
      for (const w of words) {
        if (w === held?.word || w.free > 0.2 || !push(w, x, y, f.r + 4, 260)) continue;
        w.vx += f.vx * 0.42;
        w.vy += f.vy * 0.42;
        w.spin += f.vx * 0.12;
        w.free = 0.34;
        hit = true;
      }
      if (hit) wake();
    };

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(el);
    const watch = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) return wake();
      cancelAnimationFrame(frame);
      frame = 0;
      // A word that is still in the air would otherwise hang over the rest of the page.
      for (const w of words) {
        if (w === held?.word) continue;
        w.x = w.y = w.vx = w.vy = w.turn = w.spin = w.free = 0;
        w.el.style.transform = "";
      }
    });
    watch.observe(el);
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("pointerleave", onLeave);
    window.addEventListener(FLIGHT_EVENT, onFly);
    return () => {
      cancelAnimationFrame(frame);
      near = false;
      resized.disconnect();
      watch.disconnect();
      for (const w of words) w.el.style.transform = "";
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener(FLIGHT_EVENT, onFly);
    };
  }, [still]);

  return (
    <section className="words" aria-labelledby="words-title">
      <div className="wrap">
        <h2 id="words-title" className="sr-only">
          How I work
        </h2>
        <p className="sr-only">{TEXT.replaceAll("*", "")}</p>
        <p ref={text} className={still ? "" : "is-lighting is-loose"} aria-hidden="true">
          {WORDS.map(({ word, key }, i) => (
            <span key={i}>
              <span data-word="" className={key ? "is-key" : undefined} style={{ "--n": i } as CSSProperties}>
                {word}
              </span>{" "}
            </span>
          ))}
        </p>
        <Link to="/about" className="link">
          <span className="sweep is-on">More about me</span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
