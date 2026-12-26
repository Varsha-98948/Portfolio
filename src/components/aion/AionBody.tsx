import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { useLocation } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { SLEEP_EVENT } from "../../lib/song";
import { FLIGHT_EVENT, SEAT_EVENT, knock, solids, type Flight, type Solid } from "../../lib/aion/flight";
import { AionFace } from "./AionFace";

/** Pages with a place for Aion to sit, marked with data-perch. Everywhere else it's the corner. */
const SEATED = ["/", "/about"];
/** Every light switch on the site. */
const SWITCHES = ".site-header .squash, .hero-switch button";

const GRAVITY = 2500;
const BOUNCE = 0.6;
const BAT = 1080;
const FASTEST = 2600;
/** How long Aion lies where it landed before it goes home, and how long until it nods off. */
const REST = 1100;
const NAP = 40000;

const AFTER_A_THROW = ["Again!", "Tap me before I land.", "There's a light switch up there.", "Wheee."];
const BEST = "aion-best";
/** Once per visit it says what it is for. */
const TOLD = "aion-told";

type Mode = "seat" | "corner" | "held" | "fly" | "hop";
interface Props {
  open: boolean;
  launcher: RefObject<HTMLButtonElement | null>;
  onPress: () => void;
  onNear: () => void;
}

/**
 * Aion, out of its box. It sits on the furniture where there is some and in the corner elsewhere, looks at
 * the pointer and falls asleep when nothing happens. A press opens the chat. Dragging picks it up and
 * letting go throws it: it bounces, can be kept in the air, and turns the lights over when it hits a switch.
 */
export function AionBody({ open, launcher, onPress, onNear }: Props) {
  const { pathname } = useLocation();
  const { theme } = useTheme();
  const still = useReducedMotionPref();
  const [line, setLine] = useState<{ text: string; at: number } | null>(null);
  const [side, setSide] = useState<"left" | "right">("left");
  const body = useRef<HTMLSpanElement>(null);
  /** Filled in by the effect, so the handlers below stay the same from page to page. */
  const act = useRef({ down: (_: PointerEvent) => {}, move: (_: PointerEvent) => {}, up: () => {}, toss: () => {}, bat: (): boolean => false });
  const quiet = useRef(false);
  const place = useRef<{ x: number; y: number } | null>(null);
  const throws = useRef(0);

  const say = useCallback((text: string) => setLine({ text, at: Date.now() }), []);
  useEffect(() => {
    if (!line) return;
    const timer = window.setTimeout(() => setLine(null), 2300);
    return () => window.clearTimeout(timer);
  }, [line]);

  useEffect(() => {
    const el = launcher.current!;
    const inner = body.current!;
    const size = () => el.offsetWidth;
    const small = window.matchMedia("(max-width: 860px)");
    let mode: Mode = "corner";
    let x = 0, y = 0, vx = 0, vy = 0, turn = 0, spin = 0;
    let frame = 0, last = 0, landed = 0;
    let bats = 0;
    let hard: Solid[] = [];
    let lying = false;
    let flicked = false;
    let hop = { from: { x: 0, y: 0 }, start: 0, time: 0, high: 0 };
    let hold: { x: number; y: number; id: number; moved: boolean; dx: number; dy: number } | null = null;
    let trail: { x: number; y: number; t: number }[] = [];
    let seat: HTMLElement | null = null;
    let down = false, lastY = window.scrollY;
    let nap = 0, moodTimer = 0;
    let waiting = SEATED.includes(pathname);

    const mood = (name: string, forMs = 0) => {
      window.clearTimeout(moodTimer);
      el.dataset.mood = name;
      if (forMs) moodTimer = window.setTimeout(() => (el.dataset.mood = ""), forMs);
    };
    /** In the seat Aion belongs to the page and scrolls with it. Otherwise it belongs to the window. */
    const put = () => {
      const onPage = mode === "seat";
      el.style.position = onPage ? "absolute" : "fixed";
      el.style.transform = `translate(${(x + (onPage ? window.scrollX : 0)).toFixed(1)}px, ${(y + (onPage ? window.scrollY : 0)).toFixed(1)}px)`;
      el.toggleAttribute("data-loose", mode === "held" || mode === "fly");
      inner.style.rotate = `${turn.toFixed(1)}deg`;
      place.current = { x, y };
    };
    const squash = (much: number) => {
      if (still) return;
      inner.animate([{ scale: `${1 + much} ${1 - much}` }, { scale: `${1 - much * 0.45} ${1 + much * 0.45}`, offset: 0.45 }, { scale: "1 1" }], { duration: 380, easing: "ease-out" });
    };

    // On a phone a project's toy fills the width, so there Aion only peeks in from the side.
    const peeks = () => small.matches && pathname.startsWith("/work/");
    const corner = () => ({ x: document.documentElement.clientWidth - (peeks() ? size() * 0.56 : size() + 16), y: window.innerHeight - size() - 14 });
    const seatAt = () => {
      if (!seat?.isConnected) return null;
      const r = seat.getBoundingClientRect();
      // A seat under the header, below the fold or scrolled away is no seat.
      if (r.top < 70 + size() || r.top > window.innerHeight - 4 || r.left < size() / 3 || r.left > document.documentElement.clientWidth - size() / 3) return null;
      return { x: r.left - size() / 2, y: r.top - size() };
    };
    const home = () => seatAt() ?? corner();

    const show = () => {
      const free = mode === "corner" || mode === "hop";
      const away = waiting || (free && !seatAt() && down && small.matches && pathname !== "/work");
      el.toggleAttribute("data-away", away);
      setSide(x > document.documentElement.clientWidth / 2 ? "left" : "right");
    };
    const settle = () => {
      const s = seatAt();
      mode = s ? "seat" : "corner";
      ({ x, y } = s ?? corner());
      vx = vy = turn = spin = 0;
      put();
      show();
    };
    const goHome = () => {
      if (still || el.hasAttribute("data-away")) return settle();
      const to = home();
      const far = Math.hypot(to.x - x, to.y - y);
      if (far < 3) return settle();
      mode = "hop";
      turn = ((turn % 360) + 540) % 360 - 180;
      hop = { from: { x, y }, start: performance.now(), time: 380 + Math.min(360, far * 0.4), high: 50 + Math.min(130, far * 0.22) };
      put();
      wake();
    };

    const flick = () => {
      if (flicked || Math.hypot(vx, vy) < 260) return;
      const s = size();
      for (const target of document.querySelectorAll<HTMLElement>(SWITCHES)) {
        const r = target.getBoundingClientRect();
        if (!r.width || x + s * 0.85 < r.left || x + s * 0.15 > r.right || y + s * 0.85 < r.top || y + s * 0.15 > r.bottom) continue;
        flicked = true;
        target.click();
        const from = { x: x + s / 2 - r.left - r.width / 2, y: y + s / 2 - r.top - r.height / 2 };
        const far = Math.hypot(from.x, from.y) || 1;
        vx = (from.x / far) * 520;
        vy = (from.y / far) * 520;
        say("Lights!");
        return;
      }
    };
    /** Bounces off the words on the page. True when it has come to lie on top of them. */
    const strike = () => {
      const s = size();
      const reach = s * 0.4;
      for (const { el: word, boxes } of hard)
        for (const b of boxes) {
          const cx = x + s / 2;
          const cy = y + s * 0.56;
          let dx = cx - Math.max(b.left, Math.min(b.right, cx));
          let dy = cy - Math.max(b.top, Math.min(b.bottom, cy));
          let deep = Math.hypot(dx, dy);
          if (deep >= reach) continue;
          if (!deep) {
            // Its middle is inside, so it leaves by the nearer of the top and the bottom.
            dy = cy < b.top + b.height / 2 ? -1 : 1;
            dx = 0;
            deep = 1;
          }
          const nx = dx / deep;
          const ny = dy / deep;
          const into = vx * nx + vy * ny;
          if (into >= 0) continue;
          x += nx * (reach - deep);
          y += ny * (reach - deep);
          if (into > -110) {
            vx -= nx * into;
            vy -= ny * into;
            return ny < -0.7;
          }
          vx -= nx * into * 1.62;
          vy -= ny * into * 1.62;
          spin = vx * 1.2;
          knock(word, nx, ny, -into);
          squash(Math.min(0.26, -into / 5200));
          return false;
        }
      return false;
    };
    const score = () => {
      if (bats) {
        let best = 0;
        try {
          best = Number(localStorage.getItem(BEST)) || 0;
          if (bats > best) localStorage.setItem(BEST, String(bats));
        } catch {
          // Private windows may refuse. Then there is just no record.
        }
        say(bats > best && best ? `${bats} in a row. That's a record!` : bats < best ? `${bats} in a row. Your best is ${best}.` : `${bats} in a row!`);
      } else if (!flicked) say(AFTER_A_THROW[throws.current++ % AFTER_A_THROW.length]);
      bats = 0;
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (mode === "hop") {
        const t = Math.min(1, Math.max(0, (now - hop.start) / hop.time));
        const to = home();
        x = hop.from.x + (to.x - hop.from.x) * t;
        y = hop.from.y + (to.y - hop.from.y) * t - hop.high * 4 * t * (1 - t);
        turn *= 1 - t * 0.2;
        if (t === 1) {
          settle();
          squash(0.2);
          return;
        }
      } else if (mode === "fly") {
        const right = document.documentElement.clientWidth - size();
        const floor = window.innerHeight - size() - 2;
        for (let i = 0; i < 2; i++) {
          const h = dt / 2;
          vy += GRAVITY * h;
          x += vx * h;
          y += vy * h;
          if (x < 0 || x > right) {
            x = x < 0 ? 0 : right;
            vx *= -BOUNCE;
            spin = vy * 0.3 * Math.sign(vx || 1);
          }
          if (y < 0) {
            y = 0;
            vy *= -BOUNCE;
          }
          if (y > floor) {
            const hit = vy;
            y = floor;
            if (!landed) {
              landed = now;
              score();
              if (hit > 1500) mood("dizzy", 1500);
              else mood("");
            }
            if (hit > 160) {
              vy = -hit * BOUNCE;
              squash(Math.min(0.32, hit / 5200));
            } else vy = 0;
            vx *= 0.86;
            spin = vx * 1.6;
          }
          flick();
          lying = strike();
          if (lying && !landed) {
            landed = now;
            score();
            mood("");
          }
        }
        const flight: Flight = { x: x + size() / 2, y: y + size() / 2, r: size() / 2, vx, vy };
        window.dispatchEvent(new CustomEvent(FLIGHT_EVENT, { detail: flight }));
        turn += spin * dt;
        if (landed && now - landed > 6000) return goHome();
        if (landed && ((vy === 0 && y === floor) || lying)) {
          vx *= 0.94;
          if (now - landed > REST) return goHome();
        }
      }
      put();
      wake();
    };
    const wake = () => {
      if (frame || (mode !== "hop" && mode !== "fly")) return;
      if (!last || performance.now() - last > 100) last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const launch = () => {
      const fast = Math.hypot(vx, vy);
      if (fast > FASTEST) {
        vx *= FASTEST / fast;
        vy *= FASTEST / fast;
      }
      mode = "fly";
      hard = solids();
      landed = 0;
      spin = vx * 0.5;
      put();
      wake();
    };

    const awake = () => {
      window.clearTimeout(nap);
      if (el.dataset.mood === "asleep") mood("");
      nap = window.setTimeout(() => {
        if (mode === "seat" || mode === "corner") mood("asleep");
      }, NAP);
    };

    /** The whole site sleeps, so Aion does too. */
    const doze = (e: Event) => {
      if (!(e as CustomEvent<boolean>).detail) return awake();
      if (mode === "seat" || mode === "corner") mood("asleep");
    };

    /** A tap in the air knocks it back up, away from the finger. */
    const bat = (from: number) => {
      if (mode !== "fly" && mode !== "hop") return false;
      if (landed || mode === "hop") bats = 0;
      flicked = false;
      bats++;
      vy = -BAT;
      vx = vx * 0.3 + (x + size() / 2 - from) * 9;
      squash(0.24);
      mood("wow");
      if (bats > 1) say(String(bats));
      launch();
      return true;
    };

    act.current = {
      bat: () => bat(x + size() / 2),
      down: (e) => {
        quiet.current = false;
        awake();
        if (still || e.button !== 0) return;
        if (bat(e.clientX)) {
          quiet.current = true;
          return;
        }
        el.setPointerCapture(e.pointerId);
        hold = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, dx: x - e.clientX, dy: y - e.clientY };
        if (mode === "seat") {
          const r = el.getBoundingClientRect();
          hold.dx = r.left - e.clientX;
          hold.dy = r.top - e.clientY;
        }
        trail = [];
      },
      move: (e) => {
        if (!hold || e.pointerId !== hold.id) return;
        if (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 7) return;
        if (!hold.moved) {
          hold.moved = true;
          quiet.current = true;
          mode = "held";
          setLine(null);
          mood("wow");
        }
        x = e.clientX + hold.dx;
        y = e.clientY + hold.dy;
        const now = performance.now();
        trail = [...trail.filter((p) => now - p.t < 90), { x, y, t: now }];
        const first = trail[0];
        turn = Math.max(-28, Math.min(28, (x - first.x) * 0.5));
        put();
      },
      up: () => {
        const held = hold;
        hold = null;
        if (!held?.moved) return;
        const now = performance.now();
        const recent = trail.filter((p) => now - p.t < 90);
        const first = recent[0];
        // Measured between moves, so the moment before letting go doesn't weaken the throw.
        const end = recent[recent.length - 1];
        const time = first ? Math.max(0.016, (end.t - first.t) / 1000) * 0.82 : 1;
        vx = first ? (end.x - first.x) / time : 0;
        vy = first ? (end.y - first.y) / time : 0;
        bats = 0;
        flicked = false;
        launch();
      },
      toss: () => {
        if (still || mode === "held") return;
        if (mode === "seat") {
          const r = el.getBoundingClientRect();
          x = r.left;
          y = r.top;
        }
        vx = x > window.innerWidth / 2 ? -260 : 260;
        vy = -1150;
        bats = 0;
        flicked = false;
        mood("wow");
        launch();
      },
    };

    const find = () => {
      seat = document.querySelector<HTMLElement>("[data-perch]");
      return !!seat;
    };
    const arrive = () => {
      waiting = false;
      // From another page it hops over. On a first visit it is simply there.
      if (place.current && !el.hasAttribute("data-away") && !still) {
        ({ x, y } = place.current);
        goHome();
      } else settle();
    };
    // A page can arrive after its address has changed.
    const wait = new MutationObserver(() => {
      if (!find()) return;
      wait.disconnect();
      arrive();
    });
    if (!waiting || find()) arrive();
    else {
      wait.observe(document.body, { childList: true, subtree: true });
      show();
    }

    const onScroll = () => {
      const now = window.scrollY;
      if (Math.abs(now - lastY) >= 12) {
        down = now > lastY && now > 120;
        lastY = now;
      }
      if (mode === "seat") {
        if (!seatAt()) {
          // The seat has scrolled away, so it jumps into the corner from below the window's edge.
          mode = "corner";
          ({ x } = corner());
          y = window.innerHeight + 20;
          show();
          goHome();
        }
      } else if (mode === "corner" && seatAt()) {
        const was = el.hasAttribute("data-away");
        if (was) settle();
        else goHome();
      }
      show();
    };
    const lay = () => {
      if (mode === "seat" || mode === "corner") settle();
    };
    /** The furniture itself moved. A seat that has left the screen is left behind. */
    const carried = () => (mode === "seat" && seatAt() ? settle() : onScroll());
    // Fonts, pictures and rotated phones all move the furniture.
    const moved = new ResizeObserver(lay);
    moved.observe(document.body);

    let looked = 0;
    const look = (e: globalThis.PointerEvent) => {
      const now = performance.now();
      if (now - looked < 40) return;
      looked = now;
      awake();
      if (e.pointerType !== "mouse" || el.hasAttribute("data-away")) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2;
      const dy = e.clientY - r.top - r.height / 2;
      const far = Math.hypot(dx, dy) || 1;
      const much = Math.min(1, far / 160);
      el.style.setProperty("--look-x", `${((dx / far) * much * 9).toFixed(1)}px`);
      el.style.setProperty("--look-y", `${((dy / far) * much * 8).toFixed(1)}px`);
    };
    awake();
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", awake, { passive: true });
    window.addEventListener("resize", lay);
    window.addEventListener(SEAT_EVENT, carried);
    window.addEventListener("keydown", awake);
    window.addEventListener(SLEEP_EVENT, doze);
    return () => {
      cancelAnimationFrame(frame);
      frame = -1;
      window.clearTimeout(nap);
      window.clearTimeout(moodTimer);
      el.dataset.mood = "";
      if (mode === "seat") {
        const r = el.getBoundingClientRect();
        place.current = { x: r.left, y: r.top };
      }
      wait.disconnect();
      moved.disconnect();
      window.removeEventListener("pointermove", look);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", awake);
      window.removeEventListener("resize", lay);
      window.removeEventListener(SEAT_EVENT, carried);
      window.removeEventListener("keydown", awake);
      window.removeEventListener(SLEEP_EVENT, doze);
    };
  }, [pathname, still, launcher, say]);

  useEffect(() => {
    // On the project pages it would talk over the toys.
    if (still || pathname.startsWith("/work")) return;
    const timer = window.setTimeout(() => {
      const el = launcher.current!;
      try {
        if (sessionStorage.getItem(TOLD) || el.matches(".is-open, [data-away]") || el.dataset.mood) return;
        sessionStorage.setItem(TOLD, "1");
      } catch {
        return;
      }
      say("Ask me, or throw me");
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [pathname, still, launcher, say]);

  // Someone touched the lights.
  const lit = useRef(theme);
  useEffect(() => {
    if (lit.current === theme) return;
    lit.current = theme;
    const el = launcher.current!;
    if (el.dataset.mood) return;
    el.dataset.mood = "wow";
    const timer = window.setTimeout(() => el.dataset.mood === "wow" && (el.dataset.mood = ""), 1100);
    return () => window.clearTimeout(timer);
  }, [theme, launcher]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowUp" || still) return;
    e.preventDefault();
    act.current.toss();
  };

  return (
    <button
      ref={launcher}
      type="button"
      className={`aion-launch ${open ? "is-open" : ""}`}
      aria-expanded={open}
      aria-label={open ? "Close Aion Lite" : "Ask Aion Lite about Varsha"}
      onPointerEnter={onNear}
      onFocus={onNear}
      onPointerDown={(e) => act.current.down(e)}
      onPointerMove={(e) => act.current.move(e)}
      onPointerUp={() => act.current.up()}
      onPointerCancel={() => act.current.up()}
      onLostPointerCapture={() => act.current.up()}
      onKeyDown={onKey}
      onClick={(e) => {
        // The end of a drag or a tap in the air is not a question. A key press always is.
        if (quiet.current && e.detail) return;
        // From the keyboard, or passed on by the wipe of the lights. In the air that is one more tap.
        if (!e.detail && act.current.bat()) return;
        onPress();
      }}
    >
      <span ref={body} className="aion-body">
        <AionFace size={62} />
      </span>
      <span className={`aion-say is-${side} ${line ? "is-on" : ""}`} aria-hidden="true">
        {line ? line.text : still ? "Ask me anything" : "Ask me, or throw me"}
      </span>
    </button>
  );
}
