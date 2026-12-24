import { useEffect, useRef, type MouseEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { SITE } from "../data/portfolio";
import { useReducedMotionPref } from "../hooks/useCapabilities";
import { FLIGHT_EVENT, type Flight } from "../lib/aion/flight";
import { stepThrough, wantsNewTab } from "../lib/stepThrough";
import { CopyButton } from "./motion/CopyButton";
import { Magnetic } from "./motion/Magnetic";
import { VenomButton } from "./motion/VenomButton";
import { WallLight } from "./WallLight";

const nextPage = () => import("../pages/ContactPage");
/** How far the door stands open, in degrees: on the latch, when someone is near, and under a hand. */
const SHUT = 0, NEAR = 7, HAND = 15;

/**
 * The end of the wall is the front door. It gives a little when someone comes near, rattles when it is
 * knocked, and opens on the way to the contact page. Its foot stands on the floor of the footer below.
 * `lit` is for a wall that already has a light of its own.
 */
export function ContactBand({ lit = false }: { lit?: boolean }) {
  const still = useReducedMotionPref();
  const navigate = useNavigate();
  const root = useRef<HTMLElement>(null);
  const door = useRef<HTMLAnchorElement>(null);
  const leaving = useRef<(() => void) | null>(null);
  useEffect(() => () => leaving.current?.(), []);

  useEffect(() => {
    const el = root.current!;
    const way = door.current!;
    let frame = 0, last = 0, a = 0, v = 0, to = SHUT;
    let near = false, hand = false, hitAt = 0;

    const draw = () => {
      way.style.setProperty("--turn", `${(-a).toFixed(2)}deg`);
      way.style.setProperty("--open", Math.min(1, Math.max(0, a / 40)).toFixed(3));
    };
    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        v += ((to - a) * 90 - v * 9) * h;
        a += v * h;
        // It hits the frame and rattles.
        if (a < 0) {
          a = 0;
          v = Math.abs(v) > 12 ? -v * 0.35 : 0;
        }
      }
      const moving = Math.abs(to - a) > 0.02 || Math.abs(v) > 0.05;
      if (!moving) a = to;
      draw();
      if (moving) wake();
    };
    const wake = () => {
      if (frame || !near) return;
      if (performance.now() - last > 100) last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const aim = (next: number) => {
      if (still) return;
      to = next;
      wake();
    };
    const knock = (much: number) => {
      const now = performance.now();
      if (still || now - hitAt < 160) return;
      hitAt = now;
      v = much;
      wake();
    };

    const onMove = (e: PointerEvent) => {
      if (still || e.pointerType !== "mouse" || hand) return;
      const d = way.getBoundingClientRect();
      const gap = Math.hypot(Math.max(0, d.left - e.clientX, e.clientX - d.right), Math.max(0, d.top - e.clientY, e.clientY - d.bottom));
      aim(gap < 230 ? NEAR : SHUT);
    };
    const onLeave = () => !hand && aim(SHUT);
    let second = 0;
    const onHand = () => {
      if (hand) return;
      hand = true;
      void nextPage();
      // Two knocks, and then it gives.
      knock(46);
      second = window.setTimeout(() => {
        knock(60);
        aim(HAND);
      }, 190);
      if (!still) to = SHUT;
    };
    const offHand = () => {
      hand = false;
      window.clearTimeout(second);
      aim(SHUT);
    };
    const onFocus = () => way.matches(":focus-visible") && onHand();
    const onEnter = (e: PointerEvent) => e.pointerType === "mouse" && onHand();
    const onFly = (e: Event) => {
      if (!near) return;
      const f = (e as CustomEvent<Flight>).detail;
      const d = way.getBoundingClientRect();
      if (f.x + f.r < d.left || f.x - f.r > d.right || f.y + f.r < d.top || f.y - f.r > d.bottom) return;
      knock(Math.min(130, 24 + Math.hypot(f.vx, f.vy) * 0.06));
    };

    draw();
    const seen = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) return wake();
      cancelAnimationFrame(frame);
      frame = 0;
    });
    seen.observe(el);
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    way.addEventListener("pointerenter", onEnter);
    way.addEventListener("pointerleave", offHand);
    way.addEventListener("focus", onFocus);
    way.addEventListener("blur", offHand);
    window.addEventListener(FLIGHT_EVENT, onFly);
    return () => {
      near = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(second);
      seen.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      way.removeEventListener("pointerenter", onEnter);
      way.removeEventListener("pointerleave", offHand);
      way.removeEventListener("focus", onFocus);
      way.removeEventListener("blur", offHand);
      window.removeEventListener(FLIGHT_EVENT, onFly);
    };
  }, [still]);

  /** Both the door and the button go this way. */
  const leave = (e: MouseEvent<HTMLElement>) => {
    if (still || wantsNewTab(e) || !(e.target as Element).closest("a")) return;
    // Where the door is scrolled out of sight there is nothing to walk through.
    const d = door.current!.getBoundingClientRect();
    if (d.bottom < 120 || d.top > window.innerHeight - 120) return;
    e.preventDefault();
    leaving.current ??= stepThrough({
      view: door.current!,
      opening: door.current!.querySelector<HTMLElement>(".door-out")!,
      colour: "var(--door-light)",
      go: () => navigate("/contact"),
      ready: nextPage(),
      act: (copy) => {
        const from = getComputedStyle(door.current!).getPropertyValue("--turn") || "0deg";
        copy.style.setProperty("--open", "1");
        copy.querySelector(".door-leaf")!.animate([{ transform: `rotateY(${from})` }, { transform: "rotateY(-96deg)" }], { duration: 300, easing: "cubic-bezier(0.3, 0, 0.5, 1)", fill: "forwards" });
      },
    });
  };

  return (
    <section ref={root} className="band" aria-labelledby="band-title">
      {!lit && <WallLight />}
      <div className="wrap band-grid">
        <h2 id="band-title">
          Let's build something <em>meaningful.</em>
        </h2>
        <p>I'm open to internships, collaborations and conversations about interesting ideas.</p>
        <div className="band-actions" onClickCapture={leave} onPointerEnter={() => void nextPage()}>
          <Magnetic>
            <VenomButton to="/contact">
              Start a conversation <ArrowRight size={18} className="nudge" aria-hidden="true" />
            </VenomButton>
          </Magnetic>
          <CopyButton text={SITE.email} label="Copy my email" className="link band-copy" />
        </div>
        <Link ref={door} to="/contact" className="door" aria-label="Open the door to the contact page" draggable={false} onClick={leave}>
          <span className="door-out" />
          <span className="door-case" />
          <span className="door-gap" />
          <span className="door-beam" />
          <span className="door-leaf">
            <span className="door-face" />
            <span className="door-edge" />
          </span>
          <i data-solid />
        </Link>
      </div>
    </section>
  );
}
