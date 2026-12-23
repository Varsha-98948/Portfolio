import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckmarkDraw } from "./CheckmarkDraw";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

interface HoldToConfirmProps {
  label: string;
  confirmedLabel: string;
  onConfirm: () => void;
  durationMs?: number;
  icon?: ReactNode;
  className?: string;
}

/**
 * For actions that can't be undone. Press and hold with a pointer, Space or
 * Enter. With reduced motion there is nothing to watch fill, so one press asks
 * for a second press instead. Screen readers and voice control send a plain
 * click, which can't be held, so they get the same two presses.
 */
export function HoldToConfirm({
  label,
  confirmedLabel,
  onConfirm,
  durationMs = 850,
  icon,
  className = "",
}: HoldToConfirmProps) {
  const reduced = useReducedMotionPref();
  const [phase, setPhase] = useState<"idle" | "holding" | "armed" | "done">("idle");
  const fill = useRef<HTMLSpanElement>(null);
  const raf = useRef(0);
  const timer = useRef(0);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      window.clearTimeout(timer.current);
    },
    []
  );

  const paint = (t: number) => {
    if (fill.current) fill.current.style.transform = `scaleX(${t})`;
  };

  const settle = (next: "done" | "armed") => {
    setPhase(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setPhase("idle");
      paint(0);
    }, 2400);
  };

  const finish = () => {
    onConfirm();
    settle("done");
  };

  const press = () => {
    if (phase === "armed") finish();
    else if (phase === "idle") settle("armed");
  };

  const begin = () => {
    if (phase === "done" || phase === "holding") return;
    if (reduced) return press();
    setPhase("holding");
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / durationMs, 1);
      paint(t);
      if (t < 1) raf.current = requestAnimationFrame(tick);
      else finish();
    };
    raf.current = requestAnimationFrame(tick);
  };

  const release = () => {
    if (phase !== "holding") return;
    cancelAnimationFrame(raf.current);
    paint(0);
    setPhase("idle");
  };

  return (
    <button
      type="button"
      className={`hold ${className}`}
      onPointerDown={begin}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onClick={(e) => e.detail === 0 && press()}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={release}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (!e.repeat) begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        release();
      }}
    >
      <span ref={fill} className="hold-fill" style={{ transform: "scaleX(0)" }} aria-hidden="true" />
      <span aria-live="polite">
        {phase === "done" ? <CheckmarkDraw size={15} /> : icon}
        {phase === "done" ? confirmedLabel : phase === "holding" ? "Keep holding" : phase === "armed" ? "Press again to confirm" : label}
      </span>
    </button>
  );
}
