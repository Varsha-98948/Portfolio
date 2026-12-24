import { useEffect, useRef } from "react";
import { useReducedMotionPref } from "../hooks/useCapabilities";

/** The lamp from the hero again: a pool of light on the wall it is put into, which follows the pointer. */
export function WallLight() {
  const still = useReducedMotionPref();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pool = root.current!.firstElementChild as HTMLElement;
    const wall = root.current!.parentElement!;
    let frame = 0, last = 0;
    const at = { x: wall.offsetWidth * 0.32, y: Math.min(320, wall.offsetHeight * 0.4) };
    const to = { ...at };
    const draw = () => (pool.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`);
    const tick = (now: number) => {
      frame = 0;
      const ease = still ? 1 : 1 - Math.exp(-6 * Math.min(0.05, Math.max(0.001, (now - last) / 1000)));
      last = now;
      at.x += (to.x - at.x) * ease;
      at.y += (to.y - at.y) * ease;
      draw();
      if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.4) frame = requestAnimationFrame(tick);
    };
    const onMove = (e: PointerEvent) => {
      const r = wall.getBoundingClientRect();
      to.x = e.clientX - r.left;
      to.y = e.clientY - r.top;
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    draw();
    wall.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      wall.removeEventListener("pointermove", onMove);
    };
  }, [still]);

  return (
    <div ref={root} className="wall-light" aria-hidden="true">
      <i />
    </div>
  );
}
