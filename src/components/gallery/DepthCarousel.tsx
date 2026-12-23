import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

interface DepthCarouselProps<T> {
  items: T[];
  keyOf: (item: T) => string;
  labelOf: (item: T) => string;
  render: (item: T, current: boolean, near: boolean) => ReactNode;
  index: number;
  onIndex: (next: number) => void;
  /** Called when the item already in front is activated. */
  onOpen: (index: number) => void;
  label: string;
  /** Distances are in widths of one slide, so any slide size works. */
  first?: number;
  next?: number;
  turn?: number;
  className?: string;
}

/** With enough items the deck is a ring, so both sides are always occupied. */
export const loops = (count: number) => count >= 8;

/** Carousel Depth: one item faces you, the rest wait their turn at an angle. */
export function DepthCarousel<T>({
  items,
  keyOf,
  labelOf,
  render,
  index,
  onIndex,
  onOpen,
  label,
  first = 72,
  next = 24,
  turn = 42,
  className = "",
}: DepthCarouselProps<T>) {
  const reduced = useReducedMotionPref();
  const pos = useMotionValue(index);
  const drag = useRef<{ x: number; from: number; moved: boolean; width: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const count = items.length;
  const last = count - 1;
  const ring = loops(count);
  const wrap = (to: number) => (ring ? ((to % count) + count) % count : Math.min(last, Math.max(0, to)));

  const settle = (index: number) => {
    // On a ring, travel to the nearest copy of that position.
    const to = ring ? index + count * Math.round((pos.get() - index) / count) : index;
    if (reduced) {
      pos.set(to);
      return;
    }
    return animate(pos, to, { type: "spring", stiffness: 210, damping: 30 });
  };
  useEffect(() => {
    const run = settle(index);
    return () => run?.stop();
  }, [index, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const at = wrap(to);
    onIndex(at);
    root.current?.querySelectorAll<HTMLButtonElement>(".deck-slide")[at]?.focus({ preventScroll: true });
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const slide = root.current?.querySelector<HTMLElement>(".deck-slide");
    drag.current = { x: e.clientX, from: pos.get(), moved: false, width: (slide?.offsetWidth ?? 400) * 0.72 };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) d.moved = true;
    const to = d.from - dx / d.width;
    if (d.moved) pos.set(ring ? to : Math.min(last + 0.35, Math.max(-0.35, to)));
  };
  const onPointerEnd = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.moved) {
      const dx = e.clientX - d.x;
      // A short flick still counts as "next".
      const nudge = Math.abs(dx) > 34 && Math.abs(dx) < d.width / 2 ? -Math.sign(dx) : 0;
      const to = wrap(nudge ? Math.round(d.from) + nudge : Math.round(pos.get()));
      if (to === index) settle(to);
      else onIndex(to);
    }
    // The click that ends a drag still needs to know it was one.
    window.setTimeout(() => (drag.current = null), 0);
  };

  return (
    <div
      ref={root}
      className={`deck ${className}`}
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={onPointerEnd}
    >
      {items.map((item, i) => {
        const current = i === index;
        const gap = Math.abs(i - index);
        const near = Math.min(gap, ring ? count - gap : gap) <= 3;
        return (
          <Slide
            key={keyOf(item)}
            at={i}
            pos={pos}
            ring={ring ? count : 0}
            geometry={{ first, next, turn }}
            current={current}
            label={current ? `Open ${labelOf(item)}, ${i + 1} of ${items.length}` : `Bring ${labelOf(item)} to the front`}
            onClick={() => {
              if (drag.current?.moved) return;
              if (current) onOpen(i);
              else onIndex(i);
            }}
          >
            {render(item, current, near)}
          </Slide>
        );
      })}
    </div>
  );
}

interface SlideProps {
  at: number;
  pos: MotionValue<number>;
  /** Number of items when the deck loops, otherwise 0. */
  ring: number;
  geometry: { first: number; next: number; turn: number };
  current: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}

function Slide({ at, pos, ring, geometry: g, current, label, onClick, children }: SlideProps) {
  const away = (p: number) => {
    const d = at - p;
    return ring ? d - ring * Math.round(d / ring) : d;
  };
  const transform = useTransform(pos, (p) => {
    const d = away(p);
    const far = Math.abs(d);
    const near = Math.min(far, 1);
    const beyond = Math.max(far - 1, 0);
    const side = Math.sign(d);
    return `translate(-50%, -50%) translate3d(${side * (near * g.first + beyond * g.next)}%, 0, ${-near * 190 - beyond * 110}px) rotateY(${-side * near * g.turn}deg)`;
  });
  const zIndex = useTransform(pos, (p) => 100 - Math.round(Math.abs(away(p)) * 10));
  const opacity = useTransform(pos, (p) => Math.min(1, Math.max(0, 3.5 - Math.abs(away(p)))));
  const visibility = useTransform(pos, (p) => (Math.abs(away(p)) > 3.5 ? "hidden" : "visible"));
  return (
    <motion.button
      type="button"
      className={`deck-slide ${current ? "is-current" : ""}`}
      style={{ transform, zIndex, opacity, visibility }}
      tabIndex={current ? 0 : -1}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </motion.button>
  );
}
