import { useEffect, useRef, type PointerEvent } from "react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

interface LeverProps {
  on: boolean;
  label: string;
  /** Called the moment the lever passes the middle, with how fast it was going (0 to 1). */
  onFlip: (next: boolean, speed: number) => void;
  className?: string;
}

/** How firmly the lever sits at either end, and how quickly it stops shaking once it lands. */
const HOLD = 900;
const DRAG = 21;
/** How hard a press throws it, and how closely it follows a finger. */
const THROW = 60;
const FOLLOW = 2400;
const REACH = 46;

/**
 * A light switch with some weight to it. The lever rests at -1 (off) or 1 (on) and resists in between,
 * so it can be dragged slowly until it gives, flicked, pressed or worked from the keyboard.
 */
export function Lever({ on, label, onFlip, className = "" }: LeverProps) {
  const still = useReducedMotionPref();
  const root = useRef<HTMLButtonElement>(null);
  const s = useRef({ x: on ? 1 : -1, v: 0, side: on, held: false, pull: null as number | null, goal: null as boolean | null, from: 0, at: 0, moved: false, frame: 0, last: 0 });
  const flip = useRef(onFlip);
  flip.current = onFlip;

  const draw = () => {
    const el = root.current;
    if (!el) return;
    const { x, held } = s.current;
    const angle = x * 0.62;
    el.style.setProperty("--tip", `${(-Math.sin(angle) * 84).toFixed(2)}`);
    el.style.setProperty("--near", `${Math.cos(angle).toFixed(3)}`);
    el.style.setProperty("--dip", held ? "1" : "0");
  };

  const tick = (now: number) => {
    const c = s.current;
    // A frame can be stamped a moment before the press that asked for it, so time never runs backwards.
    const dt = Math.min(0.032, Math.max(0.001, (now - c.last) / 1000));
    c.last = now;
    for (let i = 0; i < 4; i++) {
      const h = dt / 4;
      let force = HOLD * c.x * (1 - c.x * c.x) - DRAG * c.v;
      if (c.pull !== null) force += FOLLOW * (c.pull - c.x) - 60 * c.v;
      // A finger resting on it takes up the slack.
      else if (c.held) force += (c.side ? -1 : 1) * 250;
      c.v += force * h;
      c.x += c.v * h;
      if (Math.abs(c.x) > 1.14) {
        c.x = Math.sign(c.x) * 1.14;
        c.v *= -0.3;
      }
      // Once it has been thrown it may shake, but it doesn't fall back.
      if (c.goal !== null && c.side === c.goal && c.x > 0 !== c.side) {
        c.x = c.side ? 0.05 : -0.05;
        c.v = 0;
      }
      if (c.x > 0 !== c.side && Math.abs(c.x) > 0.04) {
        c.side = c.x > 0;
        flip.current(c.side, Math.min(1, Math.abs(c.v) / 30));
      }
    }
    draw();
    const resting = !c.held && c.pull === null && Math.abs(c.v) < 0.02 && Math.abs(Math.abs(c.x) - 1) < 0.002;
    if (resting) {
      c.x = Math.sign(c.x);
      c.v = 0;
      draw();
      c.frame = 0;
    } else c.frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (s.current.frame) return;
    s.current.last = performance.now();
    s.current.frame = requestAnimationFrame(tick);
  };

  const send = (to: boolean) => {
    const c = s.current;
    if (still) {
      c.x = to ? 1 : -1;
      c.v = 0;
      draw();
      if (c.side !== to) {
        c.side = to;
        flip.current(to, 0.5);
      }
      return;
    }
    c.goal = to;
    c.v = (to ? 1 : -1) * THROW;
    wake();
  };

  useEffect(() => {
    draw();
    return () => {
      cancelAnimationFrame(s.current.frame);
      s.current.frame = 0;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Something else changed the light, so the lever follows.
  useEffect(() => {
    const c = s.current;
    if (c.side === on) return;
    // While it moves, `side` stays where the lever really is, or crossing the middle would switch the light back.
    if (still) {
      c.side = on;
      c.x = on ? 1 : -1;
      draw();
    } else {
      c.goal = on;
      c.v = (on ? 1 : -1) * THROW;
      wake();
    }
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    const c = s.current;
    c.moved = false;
    if (still || e.button !== 0) return;
    // A thumb only takes hold of the lever itself, so the plate around it can still be used to scroll past.
    if (e.pointerType !== "mouse" && !(e.target as Element).closest(".lever-grip")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(c, { held: true, goal: null, from: e.clientY, at: c.x });
    wake();
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const c = s.current;
    if (!c.held) return;
    const dy = c.from - e.clientY;
    if (!c.moved && Math.abs(dy) < 6) return;
    c.moved = true;
    c.pull = Math.max(-1.1, Math.min(1.1, c.at + dy / ((REACH * e.currentTarget.offsetWidth) / 120)));
  };
  const up = () => {
    s.current.held = false;
    s.current.pull = null;
    // A finger's drag ends without a click, so the flag that swallows one is cleared here.
    window.setTimeout(() => (s.current.moved = false), 0);
  };

  return (
    <button
      ref={root}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`lever ${className}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onClick={() => {
        // A drag has already done its work by the time the click arrives.
        if (s.current.moved) s.current.moved = false;
        else send(!s.current.side);
      }}
    >
      <span className="lever-plate" aria-hidden="true">
        <svg viewBox="0 0 120 176">
          <defs>
            <linearGradient id="lever-brass" x1="0" x2="1">
              <stop offset="0" stopColor="#8a5a12" />
              <stop offset=".32" stopColor="#f7d68c" />
              <stop offset=".58" stopColor="#dfa136" />
              <stop offset="1" stopColor="#7c4d0e" />
            </linearGradient>
            <radialGradient id="lever-tip" cx=".38" cy=".3" r=".8">
              <stop offset="0" stopColor="#fff1c9" />
              <stop offset=".3" stopColor="#f0bd58" />
              <stop offset=".75" stopColor="#b97a1c" />
              <stop offset="1" stopColor="#7c4d0e" />
            </radialGradient>
          </defs>
          <g className="lever-screws">
            <g transform="rotate(24 60 14)">
              <circle cx="60" cy="14" r="5.500" />
              <path d="M56 14h8" />
            </g>
            <g transform="rotate(-38 60 162)">
              <circle cx="60" cy="162" r="5.500" />
              <path d="M56 162h8" />
            </g>
          </g>
          <circle cx="60" cy="89" r="25" fill="#2a0f1a" opacity=".16" />
          <circle cx="60" cy="87" r="23.500" fill="url(#lever-brass)" />
          <circle cx="60" cy="87" r="16" fill="#3a1d0c" />
          <g className="lever-shade">
            <path className="lever-stem" d="M-7 0H7l4 1h-22z" />
            <circle className="lever-ball" r="14.500" />
          </g>
          <g className="lever-arm">
            <path className="lever-stem" d="M-6.500 0h13l3.500 1h-20z" fill="url(#lever-brass)" />
            <circle className="lever-ball" r="14.500" fill="url(#lever-tip)" />
          </g>
        </svg>
        <span className="lever-grip" />
      </span>
    </button>
  );
}
