import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { FLIGHT_EVENT, type Flight } from "../../lib/aion/flight";
import type { Tube } from "./tube";

const CHANNELS: { name: string; to?: string }[] = [
  { name: "no signal" },
  { name: "colour bars" },
  { name: "Home", to: "/" },
  { name: "Work", to: "/work" },
  { name: "About", to: "/about" },
  { name: "Contact", to: "/contact" },
];
const COLOURS = ["black and white", "colour", "claret and gold"];
const STEP = 60;
const mod = (n: number, by: number) => ((n % by) + by) % by;

/**
 * An old television that still works. Its case is a picture. The tube, the knobs and the aerial are alive:
 * the big knob changes the channel, the aerial can be wiggled and the set can be thumped.
 */
export function Television() {
  const still = useReducedMotionPref();
  /** Where the knobs point, in steps. They can go round and round. */
  const [turn, setTurn] = useState(0);
  const [tint, setTint] = useState(1);
  const channel = mod(turn, CHANNELS.length);
  const set = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const dial = useRef<HTMLElement>(null);
  const ears = useRef<(HTMLElement | null)[]>([null, null]);
  const tube = useRef<Tube | null>(null);
  const now = useRef(channel);
  now.current = channel;
  const aerial = useRef({ push: (_: number) => {}, hold: (_: number | null) => {} });

  useEffect(() => {
    let gone = false;
    let mine: Tube | null = null;
    // The page is on screen first. Then the set warms up.
    const timer = window.setTimeout(async () => {
      const { openTube } = await import("./tube");
      if (gone) return;
      mine = tube.current = openTube(screen.current!, glow.current!, now.current, still);
      if (mine) screen.current!.dataset.on = "";
    }, 480);
    const wake = () => tube.current?.wake();
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("keydown", wake);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      mine?.close();
      tube.current = null;
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [still]);

  /* ---------- the aerial: two springy rods ---------- */
  useEffect(() => {
    const rods = [0, 1].map((i) => ({ a: 0, v: 0, k: i ? 92 : 78 }));
    let frame = 0, last = 0, held: number | null = null;
    const tick = (time: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (time - last) / 1000));
      last = time;
      let busy = held !== null;
      rods.forEach((r, i) => {
        for (let n = 0; n < 2; n++) {
          r.v += ((held === null ? 0 : held) - r.a) * (held === null ? r.k : 260) * (dt / 2) - r.v * (held === null ? 2.6 : 22) * (dt / 2);
          r.a = Math.max(-34, Math.min(34, r.a + r.v * (dt / 2)));
        }
        if (Math.abs(r.a) > 0.05 || Math.abs(r.v) > 0.6) busy = true;
        ears.current[i]?.style.setProperty("rotate", `${r.a.toFixed(2)}deg`);
      });
      frame = busy ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (frame || still) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    aerial.current = {
      push: (much) => {
        rods.forEach((r, i) => (r.v += much * (i ? 1 : 0.82)));
        run();
      },
      hold: (to) => {
        held = to;
        run();
      },
    };
    let hit = 0;
    const onFly = (e: Event) => {
      const { x, y, r, vx, vy } = (e as CustomEvent<Flight>).detail;
      const box = set.current!.getBoundingClientRect();
      const dx = x - Math.max(box.left, Math.min(box.right, x)), dy = y - Math.max(box.top, Math.min(box.bottom, y));
      const far = Math.hypot(dx, dy) - r;
      if (far < 150) tube.current?.disturb(0.35 + 0.65 * (1 - Math.max(0, far) / 150));
      // Flying through the rods sets them swinging.
      if (y < box.top + 10 && y > box.top - box.height * 0.62 && Math.abs(x - (box.left + box.right) / 2) < box.width * 0.36) aerial.current.push(vx * 0.05);
      if (far < 6 && performance.now() - hit > 260) {
        hit = performance.now();
        aerial.current.push((vx || 1) * 0.16 + Math.sign(vx) * Math.abs(vy) * 0.05);
      }
    };
    window.addEventListener(FLIGHT_EVENT, onFly);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(FLIGHT_EVENT, onFly);
    };
  }, [still]);

  const tune = (by: number) => {
    if (!by) return;
    setTurn((t) => t + by);
    tube.current?.tune(mod(now.current + by, CHANNELS.length));
    now.current = mod(now.current + by, CHANNELS.length);
  };
  const recolour = () => {
    const next = (tint + 1) % COLOURS.length;
    setTint(next);
    tube.current?.colour(next);
  };
  const thump = () => {
    tube.current?.jolt(1);
    if (still) return;
    aerial.current.push((Math.random() < 0.5 ? -1 : 1) * 210);
    set.current!.animate(
      [{ transform: "none" }, { transform: "translateY(5px) rotate(0.5deg) scaleY(0.985)", offset: 0.12 }, { transform: "translateY(-9px) rotate(-1.1deg)", offset: 0.34 }, { transform: "translateY(0) rotate(0.6deg)", offset: 0.58 }, { transform: "translateY(-2px) rotate(-0.2deg)", offset: 0.78 }, { transform: "none" }],
      { duration: 460, easing: "ease-out" }
    );
  };

  /* ---------- turning the big knob by hand ---------- */
  const grip = useRef<{ x: number; y: number; from: number | null; at: number; moved: boolean } | null>(null);
  const turned = useRef(false);
  /** Where the hand is round the knob. Too near the middle there is no telling. */
  const angle = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    return Math.hypot(dx, dy) < 9 ? null : (Math.atan2(dx, -dy) * 180) / Math.PI;
  };
  const rest = turn * STEP - 150;
  const dialDown = (e: PointerEvent<HTMLButtonElement>) => {
    turned.current = false;
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { x: e.clientX, y: e.clientY, from: angle(e), at: 0, moved: false };
  };
  const dialMove = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g) return;
    if (!g.moved && e.pointerType !== "mouse") {
      const dx = Math.abs(e.clientX - g.x), dy = Math.abs(e.clientY - g.y);
      if (Math.hypot(dx, dy) < 8) return;
      // A finger going up or down is scrolling the page.
      if (dy > dx) return void (grip.current = null);
    }
    const to = angle(e);
    if (to === null || g.from === null) return void (g.from = to);
    g.at += mod(to - g.from + 180, 360) - 180;
    g.from = to;
    if (!g.moved && Math.abs(g.at) < 9) return;
    g.moved = turned.current = true;
    dial.current!.style.transition = "none";
    dial.current!.style.rotate = `${rest + g.at}deg`;
    // It clicks over half way to the next number.
    const by = Math.round(g.at / STEP);
    if (by) {
      g.at -= by * STEP;
      tune(by);
    }
  };
  const dialUp = () => {
    if (!grip.current) return;
    grip.current = null;
    dial.current!.style.transition = "";
    dial.current!.style.rotate = `${rest}deg`;
  };
  const dialKey = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    tune(by);
  };

  /* ---------- a hand on the aerial ---------- */
  const pull = useRef<{ x: number; y: number; on: boolean } | null>(null);
  const pulled = useRef(false);
  const earDown = (e: PointerEvent<HTMLButtonElement>) => {
    pulled.current = false;
    if (e.button === 0) pull.current = { x: e.clientX, y: e.clientY, on: false };
  };
  const earMove = (e: PointerEvent<HTMLButtonElement>) => {
    const p = pull.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    if (!p.on) {
      if (Math.abs(dx) < 6) return;
      p.on = pulled.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    aerial.current.hold(Math.max(-30, Math.min(30, (dx / e.currentTarget.offsetHeight) * 58)));
    tube.current?.jolt(Math.min(1, Math.abs(dx) / 60));
  };
  const earUp = () => {
    if (pull.current?.on) aerial.current.hold(null);
    pull.current = null;
  };
  const wiggle = () => {
    aerial.current.push((Math.random() < 0.5 ? -1 : 1) * 260);
    tube.current?.jolt(0.8);
  };

  const { name, to } = CHANNELS[channel];
  return (
    <div ref={set} className="telly" data-solid="" data-channel={channel + 1}>
      <div ref={glow} className="telly-glow" aria-hidden="true" />
      <i ref={(el) => void (ears.current[0] = el)} className="telly-ear is-left" aria-hidden="true" />
      <i ref={(el) => void (ears.current[1] = el)} className="telly-ear is-right" aria-hidden="true" />
      <button type="button" className="telly-aerial" aria-label="Wiggle the aerial" onPointerDown={earDown} onPointerMove={earMove} onPointerUp={earUp} onPointerCancel={earUp} onClick={(e) => (!pulled.current || !e.detail) && wiggle()} />
      <div className="telly-tube" aria-hidden="true">
        <canvas ref={screen} />
      </div>
      <button type="button" className="telly-case" aria-label="Thump the television" onClick={thump} />
      {to && (
        <Link key={to} to={to} className="telly-link">
          <span>
            {name} <ArrowRight aria-hidden="true" />
          </span>
        </Link>
      )}
      <div className="telly-body" aria-hidden="true" />
      <button
        type="button"
        className="telly-knob is-channel"
        aria-label={`Channel knob, on ${channel + 1}: ${name}`}
        onPointerDown={dialDown}
        onPointerMove={dialMove}
        onPointerUp={dialUp}
        onPointerCancel={dialUp}
        onKeyDown={dialKey}
        onClick={(e) => (!turned.current || !e.detail) && tune(1)}
      >
        <i ref={dial} style={{ rotate: `${rest}deg` }} />
      </button>
      <button type="button" className="telly-knob is-colour" aria-label={`Colour knob, on ${COLOURS[tint]}`} onClick={recolour}>
        <i style={{ rotate: `${(tint - 1) * 62}deg` }} />
      </button>
      <p className="sr-only" role="status">
        {turn ? `Channel ${channel + 1}, ${name}` : ""}
      </p>
    </div>
  );
}
