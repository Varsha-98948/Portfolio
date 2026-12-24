import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import type { Project } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { FLIGHT_EVENT, type Flight } from "../../lib/aion/flight";
import { LiquidHeart } from "../motion/LiquidHeart";
import { VenomButton } from "../motion/VenomButton";
import { ProjectCover, projectVars } from "../ProjectCover";
import { Status } from "../Status";
import { Wordmark } from "../Wordmark";
import { LINES } from "./lines";
import { CARD, EYE, NEARER, REACH, spot, TURN, type Pose } from "./stand/rail";
import type { Stand } from "./stand/scene";

interface SpiralGalleryProps {
  /** Every card stays mounted, so filtering can glide instead of popping. */
  all: Project[];
  visible: Project[];
  initialSlug: string | null;
  onSettle: (slug: string) => void;
  /** Remembered on the project page, so "back" returns to the same view. */
  from?: "saved";
  /** Shown in place of the words and the names while the stand is still being filled. The page doesn't scroll through it then. */
  children?: ReactNode;
}

interface Hung extends Pose {
  slot: number;
  /** 1 on the stand, 0 off it. */
  show: number;
  vshow: number;
  vswing: number;
  vroll: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const LOW = CARD.drop + CARD.h / 2;

/**
 * A brass stand with every project hanging on it. It is turned by the page's own scroll position: scrolling, arrow
 * keys, dragging, swiping, the side cards and the names all just move that one number, so they can never
 * disagree about which project is in front.
 */
export function SpiralGallery({ all, visible, initialSlug, onSettle, from, children }: SpiralGalleryProps) {
  const root = useRef<HTMLElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pool = useRef<HTMLDivElement>(null);
  const helix = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLOListElement>(null);
  const cards = useRef(new Map<string, HTMLAnchorElement>());
  const stand = useRef<Stand | null>(null);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotionPref();
  const dark = useTheme().theme === "dark";
  const night = useRef(dark);
  night.current = dark;
  const filling = Boolean(children);

  const slugs = useMemo(() => visible.map((p) => p.slug), [visible]);
  const [focus, setFocus] = useState(() => Math.max(0, initialSlug ? slugs.indexOf(initialSlug) : 0));
  const safe = clamp(focus, 0, Math.max(0, visible.length - 1));
  const project = visible[safe] as Project | undefined;

  const settled = useRef(onSettle);
  settled.current = onSettle;

  const live = useRef({
    pos: focus,
    vel: 0,
    raf: 0,
    last: 0,
    hung: new Map<string, Hung>(),
    slugs,
    focus,
    /** The place in front while the stand is being filled, when there is nothing to scroll. */
    held: filling ? 0 : (null as number | null),
    unit: 1,
    squeeze: 1,
    /** Where the pointer is, from -1 to 1. The lamp leans that way. */
    px: 0,
    py: 0,
    tx: 0,
    ty: 0,
    drag: null as null | { id: number; x: number; y: number; from: number; moved: boolean; at: number; when: number; speed: number },
    snap: 0,
    /** Where a jump is heading, so snapping never cuts it short. */
    aim: null as number | null,
    byKeyboard: false,
    /** Scroll distance between projects, measured from the layout. */
    step: 1,
    hitAt: 0,
  });
  live.current.slugs = slugs;

  const step = () => live.current.step;
  const end = () => Math.max(0, live.current.slugs.length - 1);
  const measure = () => {
    const s = live.current;
    if (!root.current || !stick.current || !helix.current || !stage.current) return;
    s.step = Math.max(1, (root.current.offsetHeight - stick.current.offsetHeight) / Math.max(1, end()));
    s.unit = helix.current.offsetWidth || 1;
    // The cards at the sides stay on a narrow screen.
    s.squeeze = clamp(stage.current.clientWidth / 2 / s.unit / 1.08, 0.8, 1);
  };
  const top = () => (root.current?.getBoundingClientRect().top ?? 0) + window.scrollY;
  const read = () => live.current.held ?? clamp((window.scrollY - top()) / step(), 0, end());

  const place = useCallback(() => {
    const s = live.current;
    const u = s.unit;
    const poses: Pose[] = [];
    for (const p of all) {
      const at = s.hung.get(p.slug);
      const el = cards.current.get(p.slug);
      if (!at || !el) continue;
      const d = at.slot - s.pos;
      Object.assign(at, spot(clamp(d, -REACH, REACH), s.squeeze));
      at.size = at.show * clamp((REACH - Math.abs(d)) / 0.3, 0, 1);
      poses.push(at);
      // From behind only its board can be seen, and that is not on the page.
      const seen = at.size > 0.01 && Math.cos(at.yaw) > -0.15;
      el.style.visibility = seen ? "visible" : "hidden";
      if (!seen) continue;
      el.style.transform = `translate(-50%, -50%) translate3d(${(at.x * u).toFixed(2)}px, ${((EYE - at.y) * u).toFixed(2)}px, ${(at.z * u).toFixed(2)}px) rotateY(${at.yaw.toFixed(4)}rad) rotateX(${(-at.swing).toFixed(4)}rad) rotateZ(${(-at.roll).toFixed(4)}rad) scale(${at.size.toFixed(4)}) translate3d(0, ${(LOW * u).toFixed(2)}px, ${((CARD.thick / 2) * u).toFixed(2)}px) scale(${(1 / NEARER).toFixed(5)})`;
      if (!stand.current) el.style.setProperty("--dim", clamp(Math.abs(d) * 0.4, 0, 0.6).toFixed(3));
    }
    const lamp = `translate(${(s.px * 0.3 * u).toFixed(1)}px, ${(s.py * 0.16 * u).toFixed(1)}px)`;
    if (pool.current && pool.current.style.transform !== lamp) pool.current.style.transform = lamp;
    stand.current?.squeeze(s.squeeze);
    stand.current?.aim(s.px, s.py);
    stand.current?.draw(s.pos, poses);
  }, [all]);

  const run = useCallback(() => {
    const s = live.current;
    if (s.raf) return;
    s.last = performance.now();
    const tick = (now: number) => {
      s.raf = 0;
      if (!root.current) return;
      const dt = clamp((now - s.last) / 1000, 0.001, 0.05);
      s.last = now;
      const target = read();
      let moving = false;

      if (reduced) {
        s.pos = Math.round(target);
        s.vel = 0;
      } else {
        // The stand is heavy: it is pulled along, and runs a little past the place before it clicks in.
        const parts = Math.ceil(dt / 0.009);
        const h = dt / parts;
        for (let i = 0; i < parts; i++) {
          const pull = (target - s.pos) * 95 - s.vel * 14.5;
          s.vel += pull * h;
          s.pos += s.vel * h;
          const spin = s.vel * TURN;
          const out = -Math.min(0.5, spin * spin * 0.011);
          for (const at of s.hung.values()) {
            at.vswing += ((out - at.swing) * 85 - at.vswing * 5.5) * h;
            at.swing += at.vswing * h;
            at.vroll += (at.roll * -75 - at.vroll * 5 + clamp(pull * TURN, -45, 45) * 0.24) * h;
            at.roll = clamp(at.roll + at.vroll * h, -0.34, 0.34);
          }
        }
        if (Math.abs(target - s.pos) + Math.abs(s.vel) * 0.1 < 0.0012) {
          s.pos = target;
          s.vel = 0;
        } else moving = true;
      }

      s.px += (s.tx - s.px) * 0.1;
      s.py += (s.ty - s.py) * 0.1;
      if (Math.abs(s.tx - s.px) + Math.abs(s.ty - s.py) > 0.004) moving = true;

      const k = reduced ? 1 : 1 - Math.exp(-dt * 9);
      all.forEach((p) => {
        const want = s.slugs.indexOf(p.slug);
        const at = s.hung.get(p.slug)!;
        const show = want < 0 ? 0 : 1;
        if (reduced) at.show = show;
        else {
          // A new card jumps onto its clip and swings there.
          if (show && at.show < 0.02 && at.vshow === 0) Object.assign(at, { slot: want, vswing: -3.4, vroll: want % 2 ? 1.1 : -1.1 });
          at.vshow += ((show - at.show) * 190 - at.vshow * 20) * dt;
          at.show = Math.max(0, at.show + at.vshow * dt);
          if (Math.abs(show - at.show) + Math.abs(at.vshow) * 0.05 < 0.004) {
            at.show = show;
            at.vshow = 0;
          } else moving = true;
        }
        // Leaving cards go where they are; the others move up along the rail.
        if (want >= 0) {
          at.slot += (want - at.slot) * (at.show < 0.05 ? 1 : k);
          if (Math.abs(want - at.slot) < 0.002) at.slot = want;
          else moving = true;
        }
        if (Math.abs(at.swing) + Math.abs(at.roll) + (Math.abs(at.vswing) + Math.abs(at.vroll)) * 0.12 > 0.002) moving = true;
        else at.swing = at.roll = at.vswing = at.vroll = 0;
      });

      // While it whirls round, the words wait for the project it ends on.
      const next = clamp(Math.round(target), 0, end());
      if (next !== s.focus && (reduced || Math.abs(target - s.pos) < 0.9)) {
        s.focus = next;
        setFocus(next);
      }
      place();
      if (moving) s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  }, [all, place, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = useCallback(
    (index: number, smooth = true) => {
      const s = live.current;
      const i = clamp(index, 0, end());
      if (s.held !== null) {
        s.held = i;
        return run();
      }
      const to = top() + i * step();
      // Already there: nothing to wait for, and nothing to pull a later scroll back to.
      s.aim = Math.abs(to - window.scrollY) > 2 ? i : null;
      window.scrollTo({ top: to, behavior: smooth && !reduced ? "smooth" : "instant" });
    },
    [reduced, run] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // First placement, before paint.
  useLayoutEffect(() => {
    const s = live.current;
    all.forEach((p) => {
      const i = s.slugs.indexOf(p.slug);
      s.hung.set(p.slug, { slot: Math.max(0, i), show: i < 0 ? 0 : 1, vshow: 0, swing: 0, vswing: 0, roll: 0, vroll: 0, size: 0, ...spot(0) });
    });
    measure();
    if (initialSlug && s.focus > 0) goTo(s.focus, false);
    place();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Filter Reflow: keep the same project in front if it survives the filter.
  const shown = useRef({ slugs, filling });
  useLayoutEffect(() => {
    const was = shown.current;
    if (was.slugs === slugs && was.filling === filling) return;
    shown.current = { slugs, filling };
    const s = live.current;
    const slug = was.slugs[Math.min(s.focus, was.slugs.length - 1)];
    // While the stand is being filled, the newest one comes to the front.
    const added = filling && was.filling ? slugs.find((x) => !was.slugs.includes(x)) : undefined;
    let next = slugs.indexOf(added ?? slug);
    if (next < 0 && slugs.length) {
      const order = all.map((p) => p.slug);
      const i = order.indexOf(slug);
      next = slugs.reduce((best, x, j) => (Math.abs(order.indexOf(x) - i) < Math.abs(order.indexOf(slugs[best]) - i) ? j : best), 0);
    }
    next = Math.max(0, next);
    s.held = filling ? next : null;
    s.focus = next;
    setFocus(next);
    measure();
    if (was.filling !== filling) stand.current?.measure();
    goTo(next, false);
    run();
  }, [slugs, filling, all, goTo, run]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- the 3D stand ---------- */
  useEffect(() => {
    let gone = false;
    let mine: Stand | null = null;
    const parts = {
      holder: holder.current!,
      origin: helix.current!,
      colors: all.map((p) => p.colors),
      dark: night.current,
      onLost: () => setReady(false),
      onBack: () => {
        place();
        setReady(true);
      },
    };
    // The page change and a closing menu get to finish before that work begins.
    const timer = window.setTimeout(async () => {
      try {
        const { openStand } = await import("./stand/scene");
        if (gone) return;
        const made = await openStand(parts);
        if (gone) return made.close();
        mine = stand.current = made;
        made.light(night.current);
        place();
        setReady(true);
        if (reduced) return;
        live.current.hung.forEach((at) => (at.vswing -= 1.1));
        run();
      } catch {
        // Without it the cards hang on the plain stand that is already on the page.
      }
    }, 620);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      mine?.close();
      if (stand.current === mine) stand.current = null;
      setReady(false);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    stand.current?.light(dark);
    place();
  }, [dark, place]);

  useEffect(() => {
    const s = live.current;
    const settle = () => {
      if (!root.current) return;
      const at = (window.scrollY - top()) / step();
      const near = Math.round(at);
      if (s.drag || s.held !== null) return;
      if (s.aim !== null) {
        if (Math.abs(at - s.aim) <= 0.02) s.aim = null;
        else {
          // Slow devices can pause mid-jump. Only step in once it has really stopped.
          const y = window.scrollY;
          s.snap = window.setTimeout(() => (window.scrollY === y && s.aim !== null ? goTo(s.aim) : settle()), 260);
        }
        return;
      }
      if (at < 0 || at > end()) return;
      if (!reduced && Math.abs(at - near) > 0.02) goTo(near);
    };
    // Nothing passes under the header while the stand stays put, so it lets the wall show.
    const page = document.documentElement;
    const long = () => (root.current && stick.current ? root.current.offsetHeight - stick.current.offsetHeight : 0);
    const clear = () => page.classList.toggle("is-in-room", window.scrollY <= top() + long() + 4);
    clear();
    const onScroll = () => {
      // The next page already scrolls while this one is being taken down.
      if (!root.current) return;
      clear();
      run();
      window.clearTimeout(s.snap);
      s.snap = window.setTimeout(settle, 170);
    };
    // The visitor taking over always wins against a jump in progress.
    const release = () => (s.aim = null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "PageDown" || e.key === "PageUp" || e.key === " ") release();
    };
    const onPress = (e: globalThis.PointerEvent) => {
      if (!(e.target instanceof Element && e.target.closest("a, button"))) release();
    };
    // Aion can be thrown at the stand: the cards sway, and a hard throw turns it.
    const onFly = (e: Event) => {
      const f = (e as CustomEvent<Flight>).detail;
      const now = performance.now();
      const speed = Math.hypot(f.vx, f.vy);
      if (reduced || now - s.hitAt < 380 || speed < 90) return;
      const o = helix.current?.getBoundingClientRect();
      if (!o) return;
      const x = (f.x - o.left) / s.unit, y = EYE - (f.y - o.top) / s.unit, r = f.r / s.unit;
      if (Math.abs(x) > 1.15 * s.squeeze + r || y > 1.75 + r || y < -r) return;
      s.hitAt = now;
      const way = Math.abs(f.vx) > 40 ? Math.sign(f.vx) : x < 0 ? 1 : -1;
      const much = Math.min(1, speed / 1400);
      for (const at of s.hung.values()) {
        const near = 1 / (1 + Math.abs(at.x - x) * 1.6);
        at.vroll += way * much * 4.2 * near;
        at.vswing += (Math.random() - 0.3) * much * 5 * near;
      }
      const turn = way * (speed > 1500 ? -2 : -1);
      if (speed > 620 && read() + turn >= 0 && read() + turn <= end()) goTo((s.aim ?? s.focus) + turn);
      else s.vel -= way * much * 5;
      run();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchstart", release, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    window.addEventListener(FLIGHT_EVENT, onFly);
    run();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchstart", release);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
      window.removeEventListener(FLIGHT_EVENT, onFly);
      window.clearTimeout(s.snap);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      page.classList.remove("is-in-room");
    };
  }, [goTo, run, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  // The window, the browser's own bars, a font arriving or larger text can all change the room there is.
  useEffect(() => {
    const seen = new ResizeObserver(() => {
      if (!root.current) return;
      const s = live.current;
      const was = s.step;
      measure();
      stand.current?.measure();
      if (s.held === null && Math.abs(s.step - was) > 0.5) goTo(s.aim ?? s.focus, false);
      place();
      run();
    });
    seen.observe(stick.current!);
    seen.observe(stage.current!);
    seen.observe(helix.current!);
    return () => seen.disconnect();
  }, [goTo, place, run]); // eslint-disable-line react-hooks/exhaustive-deps

  // Remember the project in the address, and keep its name in view.
  const slug = project?.slug;
  useEffect(() => {
    if (!slug || filling) return;
    const id = window.setTimeout(() => settled.current(slug), 320);
    const list = rail.current;
    const name = list?.children[safe] as HTMLElement | undefined;
    if (name) list!.scrollTo({ left: name.offsetLeft - list!.clientWidth / 2 + name.offsetWidth / 2, behavior: reduced ? "instant" : "smooth" });
    return () => window.clearTimeout(id);
  }, [slug, safe, filling]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = live.current;
    // On a long jump, wait for the card it ends on: the ones passed are about to hide.
    if (!slug || !s.byKeyboard || (s.aim !== null && s.aim !== s.focus)) return;
    s.byKeyboard = false;
    cards.current.get(slug)?.focus({ preventScroll: true });
  }, [slug]);

  // Arrow keys work as soon as the gallery is on screen, unless focus is somewhere that needs them.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = live.current;
      const at = s.aim ?? s.focus;
      const go: Record<string, number> = {
        ArrowRight: at + 1,
        ArrowDown: at + 1,
        ArrowLeft: at - 1,
        ArrowUp: at - 1,
        Home: 0,
        End: end(),
      };
      if (s.held !== null || !(e.key in go) || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = root.current;
      const active = document.activeElement;
      const idle = !active || active === document.body || active.id === "main";
      if (!el || (!idle && !el.contains(active))) return;
      const box = el.getBoundingClientRect();
      if (box.top > window.innerHeight * 0.4 || box.bottom < window.innerHeight * 0.6) return;
      // Past the last project, let the page scroll on to the footer.
      if (idle && go[e.key] >= s.slugs.length) return;
      e.preventDefault();
      if (clamp(go[e.key], 0, end()) !== s.focus) s.byKeyboard ||= Boolean(active?.classList.contains("spiral-card"));
      goTo(go[e.key]);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- turning it by hand ---------- */
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    live.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: read(), moved: false, at: e.clientX, when: e.timeStamp, speed: 0 };
  };
  const move = (e: PointerEvent) => {
    const s = live.current;
    if (e.pointerType === "mouse" && !reduced && stand.current) {
      const r = stage.current!.getBoundingClientRect();
      s.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      s.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      run();
    }
    const g = s.drag;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved) {
      const dx = Math.abs(e.clientX - g.x);
      if (dx < 7 || (e.pointerType !== "mouse" && Math.abs(e.clientY - g.y) > dx)) return;
      g.moved = true;
      stage.current!.setPointerCapture(e.pointerId);
    }
    // One card is about this far from the next.
    const far = s.unit * NEARER * 0.62;
    const time = Math.max(1, e.timeStamp - g.when) / 1000;
    g.speed = g.speed * 0.6 + ((g.at - e.clientX) / far / time) * 0.4;
    g.at = e.clientX;
    g.when = e.timeStamp;
    const to = clamp(g.from + (g.x - e.clientX) / far, 0, end());
    if (s.held !== null) s.held = to;
    else window.scrollTo({ top: top() + to * step(), behavior: "instant" });
    run();
  };
  const up = (e: PointerEvent) => {
    const s = live.current;
    const g = s.drag;
    if (!g || g.id !== e.pointerId) return;
    // Let the click that follows see that it was a drag.
    window.setTimeout(() => (s.drag = null), 0);
    if (!g.moved) return;
    const thrown = e.timeStamp - g.when > 90 ? 0 : clamp(g.speed * 0.22, -4, 4);
    // An ordinary swipe on a touch screen is one project, and only a hard one spins further.
    const further = e.pointerType === "mouse" ? thrown : Math.sign(thrown) * Math.max(0, Math.abs(thrown) - 2.4);
    let to = Math.round(read() + further);
    // Even a short flick turns it by one.
    if (to === Math.round(g.from) && Math.abs(thrown) > 0.16) to += Math.sign(thrown);
    s.drag = null;
    goTo(to);
  };

  const open = useCallback((e: { preventDefault: () => void }, slug: string) => {
    const s = live.current;
    if (s.drag?.moved) return e.preventDefault();
    const i = s.slugs.indexOf(slug);
    if (i === s.focus) return;
    e.preventDefault();
    goTo(i);
  }, [goTo]);
  const brush = useCallback((slug: string) => {
    const at = live.current.hung.get(slug);
    if (!at || reduced || live.current.drag?.moved) return;
    at.vswing -= 0.75;
    run();
  }, [reduced, run]);
  const keep = useCallback((slug: string, el: HTMLAnchorElement | null) => {
    if (el) cards.current.set(slug, el);
    else cards.current.delete(slug);
  }, []);

  return (
    <section
      ref={root}
      className={`spiral ${ready ? "is-live" : ""} ${filling ? "is-filling" : ""}`}
      style={{ ["--count" as string]: filling ? 1 : visible.length }}
      aria-label="Project gallery"
    >
      <div ref={stick} className="spiral-stick" style={project && projectVars(project)}>
        <div
          ref={stage}
          className="spiral-stage"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={(e) => {
            if (live.current.drag?.moved) up(e);
            live.current.drag = null;
          }}
          onPointerLeave={() => {
            live.current.tx = live.current.ty = 0;
            run();
          }}
        >
          <div className="spiral-scene">
            <div ref={pool} className="spiral-pool" aria-hidden="true" />
            <div className="spiral-skirting" aria-hidden="true" />
            <div className="spiral-floor" aria-hidden="true">
              <i />
            </div>
            <div className="spiral-plain" aria-hidden="true" />
            <div ref={helix} className="spiral-helix">
              {all.map((p) => {
                const i = slugs.indexOf(p.slug);
                return (
                  <Card
                    key={p.slug}
                    project={p}
                    current={i > -1 && i === safe}
                    near={i > -1 && Math.abs(i - safe) < 3}
                    place={i + 1}
                    count={visible.length}
                    from={from}
                    keep={keep}
                    onOpen={open}
                    onBrush={brush}
                  />
                );
              })}
            </div>
            {/* What Aion bounces off: the card in front. */}
            {project && <i className="spiral-solid" data-solid aria-hidden="true" />}
          </div>
        </div>
        <div ref={holder} className="spiral-live" aria-hidden="true" />

        {children ||
          (project && (
            <>
              <div className="wrap spiral-info">
                {/* Remounting restarts the entrance, so a fast flick always ends on the right words. */}
                <div key={project.slug} className="spiral-text">
                  <h2>
                    <Wordmark project={project} />
                  </h2>
                  <p className="spiral-say">{LINES[project.slug] ?? `${project.noun}.`}</p>
                  <p className="spiral-state">
                    <Status project={project} />
                    <span>{project.year}</span>
                  </p>
                </div>
                <div className="spiral-do">
                  <VenomButton to={`/work/${project.slug}`} state={{ from }} label={`Open ${project.name}`}>
                    Open <ArrowRight size={18} className="nudge" aria-hidden="true" />
                  </VenomButton>
                  <LiquidHeart slug={project.slug} name={project.name} />
                </div>
              </div>

              <div className="spiral-rail">
                <ol ref={rail} aria-label="Jump to a project">
                  {visible.map((p, i) => (
                    <li key={p.slug} style={projectVars(p)}>
                      <button type="button" aria-current={i === safe ? "true" : undefined} onClick={() => goTo(i)}>
                        <span>{p.name}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
              <p className="sr-only" role="status">
                {project.name}, {safe + 1} of {visible.length}
              </p>
            </>
          ))}
      </div>
    </section>
  );
}

interface CardProps {
  project: Project;
  current: boolean;
  near: boolean;
  place: number;
  count: number;
  from?: "saved";
  keep: (slug: string, el: HTMLAnchorElement | null) => void;
  onOpen: (e: { preventDefault: () => void }, slug: string) => void;
  onBrush: (slug: string) => void;
}

const Card = memo(function Card({ project: p, current, near, place, count, from, keep, onOpen, onBrush }: CardProps) {
  const hold = useCallback((el: HTMLAnchorElement | null) => keep(p.slug, el), [keep, p.slug]);
  return (
    <Link
      ref={hold}
      to={`/work/${p.slug}`}
      state={{ from }}
      className={`spiral-card ${current ? "is-current" : ""}`}
      tabIndex={current ? 0 : -1}
      aria-hidden={!current}
      aria-label={`Open ${p.name}, ${p.noun}. Project ${place} of ${count}. Use the arrow keys to browse.`}
      draggable={false}
      onClick={(e) => onOpen(e, p.slug)}
      onPointerEnter={(e) => e.pointerType === "mouse" && onBrush(p.slug)}
    >
      <ProjectCover project={p} eager={near} />
    </Link>
  );
});
