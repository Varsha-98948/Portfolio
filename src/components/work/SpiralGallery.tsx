import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { Link } from "react-router-dom";
import type { Project } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { LiquidHeart } from "../motion/LiquidHeart";
import { ProjectCover, projectVars } from "../ProjectCover";
import { Wordmark } from "../Wordmark";
import { Status } from "../Status";
import { VenomButton } from "../motion/VenomButton";

interface SpiralGalleryProps {
  /** Every card stays mounted, so filtering can glide instead of popping. */
  all: Project[];
  visible: Project[];
  initialSlug: string | null;
  onSettle: (slug: string) => void;
  /** Remembered on the project page, so "back" returns to the same view. */
  from?: "saved";
}

const TURN = 0.88; // radians between neighbours
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * The spiral is driven by the page's own scroll position. Scrolling, arrow
 * keys, dragging, swiping, the buttons and the name rail all just move that
 * one number, so they can never disagree about which project is in front.
 */
export function SpiralGallery({ all, visible, initialSlug, onSettle, from }: SpiralGalleryProps) {
  const root = useRef<HTMLElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const helix = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLOListElement>(null);
  const cards = useRef(new Map<string, HTMLAnchorElement>());
  const reduced = useReducedMotionPref();

  const slugs = useMemo(() => visible.map((p) => p.slug), [visible]);
  const [focus, setFocus] = useState(() => Math.max(0, initialSlug ? slugs.indexOf(initialSlug) : 0));
  const safe = Math.min(focus, visible.length - 1);
  const project = visible[safe];

  const settled = useRef(onSettle);
  settled.current = onSettle;

  const live = useRef({
    pos: focus,
    vel: 0,
    raf: 0,
    last: 0,
    slots: new Map<string, { slot: number; show: number }>(),
    slugs,
    focus,
    px: 0,
    py: 0,
    tx: 0,
    ty: 0,
    drag: null as null | { x: number; y: number; from: number; moved: boolean; touch: boolean },
    snap: 0,
    /** Where a jump is heading, so snapping never cuts it short. */
    aim: null as number | null,
    byKeyboard: false,
    /** Scroll distance between projects, measured from the layout. */
    step: 1,
  });
  live.current.slugs = slugs;

  const step = () => live.current.step;
  const measure = () => {
    const gaps = Math.max(1, live.current.slugs.length - 1);
    live.current.step = Math.max(1, (root.current!.offsetHeight - stick.current!.offsetHeight) / gaps);
  };
  const top = () => root.current!.getBoundingClientRect().top + window.scrollY;
  const read = () => clamp((window.scrollY - top()) / step(), 0, live.current.slugs.length - 1);

  const goTo = useCallback(
    (index: number, smooth = true) => {
      const i = clamp(index, 0, live.current.slugs.length - 1);
      const to = top() + i * step();
      // Already there: nothing to wait for, and nothing to pull a later scroll back to.
      live.current.aim = Math.abs(to - window.scrollY) > 2 ? i : null;
      window.scrollTo({ top: to, behavior: smooth && !reduced ? "smooth" : "instant" });
    },
    [reduced]
  );

  const place = useCallback(() => {
    const s = live.current;
    const box = stage.current;
    if (!box) return;
    // On a phone held sideways the words sit left and the spiral right, as on desktop.
    const low = window.innerHeight < 600 && window.innerWidth >= 560;
    const small = window.innerWidth < 861 && !low;
    const w = box.clientWidth;
    // On phones the stylesheet sizes the card to the room there is, and the spiral follows the card.
    const card = small ? (cards.current.values().next().value?.offsetWidth ?? 0) : 0;
    const radius = small ? card * 0.54 : low ? clamp(w * 0.2, 130, 300) : clamp(w * 0.255, 230, 400);
    const pitch = low ? box.clientHeight * 0.24 : small ? Math.min(card * 0.19, box.clientHeight * 0.3 - card * 0.16) : clamp(box.clientHeight * 0.185, 120, 190);
    // Without the turn, or with little height, cards further back would only end up behind the words.
    const reach = reduced || low ? 2 : 3.6;
    const speed = clamp(s.vel, -5, 5);
    all.forEach((p) => {
      const el = cards.current.get(p.slug);
      const at = s.slots.get(p.slug);
      if (!el || !at) return;
      const d = at.slot - s.pos;
      const far = Math.abs(d);
      const show = at.show * clamp(reach - far, 0, 1);
      if (show < 0.01) {
        el.style.visibility = "hidden";
        return;
      }
      const a = d * TURN;
      const x = Math.sin(a) * radius * (small ? 1.25 : low ? 1.05 : 1.2);
      // The extra step back keeps neighbours from cutting through the front card.
      const z = (Math.cos(a) - 1) * radius * 1.15 - Math.min(far, 1) * radius * (small ? 0.95 : low ? 1.1 : 0.8);
      const y = d * pitch;
      const face = clamp(a * 46, -74, 74);
      el.style.visibility = "visible";
      el.style.opacity = String(show);
      el.style.zIndex = String(1000 + Math.round(z));
      el.style.transform = reduced
        ? `translate(-50%, -50%) translate3d(${d * radius * 0.42}px, ${d * pitch}px, ${-far * 180}px)`
        : `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) rotateY(${face}deg) rotateZ(${speed * -0.9}deg) scale(${0.7 + 0.3 * at.show})`;
      el.style.setProperty("--dim", String(clamp(far * 0.3, 0, 0.62)));
    });
    // Seen from above, cards further back ride higher. On phones that would push them out of the stage.
    if (helix.current && !reduced)
      helix.current.style.transform = `rotateX(${(small ? -2 : -5) - speed * 2.2 - s.py * 4}deg) rotateY(${s.px * 7}deg)`;
  }, [all, reduced]);

  const run = useCallback(() => {
    const s = live.current;
    if (s.raf) return;
    s.last = performance.now();
    const tick = (now: number) => {
      const dt = clamp((now - s.last) / 1000, 0.001, 0.05);
      s.last = now;
      const target = root.current ? read() : s.pos;
      const k = reduced ? 1 : 1 - Math.exp(-dt * 11);
      const before = s.pos;
      s.pos += ((reduced ? Math.round(target) : target) - s.pos) * k;
      s.vel += ((s.pos - before) / dt - s.vel) * 0.25;
      s.px += (s.tx - s.px) * 0.09;
      s.py += (s.ty - s.py) * 0.09;
      let moving = Math.abs(target - s.pos) > 0.001 && !reduced;
      all.forEach((p) => {
        const want = s.slugs.indexOf(p.slug);
        const at = s.slots.get(p.slug)!;
        const show = want < 0 ? 0 : 1;
        at.show += (show - at.show) * k;
        // Leaving cards sink where they are; returning ones rejoin in order.
        if (want >= 0) at.slot += (want - at.slot) * (at.show < 0.05 ? 1 : k);
        if (Math.abs(show - at.show) > 0.004 || (want >= 0 && Math.abs(want - at.slot) > 0.002)) moving = true;
      });
      const next = clamp(Math.round(target), 0, s.slugs.length - 1);
      if (next !== s.focus) {
        s.focus = next;
        setFocus(next);
      }
      place();
      if (moving || Math.abs(s.vel) > 0.01 || Math.abs(s.tx - s.px) > 0.002 || Math.abs(s.ty - s.py) > 0.002)
        s.raf = requestAnimationFrame(tick);
      else s.raf = 0;
    };
    s.raf = requestAnimationFrame(tick);
  }, [all, place, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  // First placement, before paint.
  useLayoutEffect(() => {
    const s = live.current;
    all.forEach((p) => {
      const i = s.slugs.indexOf(p.slug);
      s.slots.set(p.slug, { slot: Math.max(0, i), show: i < 0 ? 0 : 1 });
    });
    measure();
    if (initialSlug && s.focus > 0) goTo(s.focus, false);
    place();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Filter Reflow: keep the same project in front if it survives the filter.
  const shown = useRef(slugs);
  useLayoutEffect(() => {
    const was = shown.current;
    if (was === slugs) return;
    shown.current = slugs;
    const s = live.current;
    const slug = was[Math.min(s.focus, was.length - 1)];
    let next = slugs.indexOf(slug);
    if (next < 0) {
      const order = all.map((p) => p.slug);
      const i = order.indexOf(slug);
      next = slugs.reduce((best, x, j) => (Math.abs(order.indexOf(x) - i) < Math.abs(order.indexOf(slugs[best]) - i) ? j : best), 0);
    }
    s.focus = next;
    setFocus(next);
    measure();
    goTo(next, false);
    run();
  }, [slugs, all, goTo, run]);

  useEffect(() => {
    const s = live.current;
    const settle = () => {
      const at = (window.scrollY - top()) / step();
      const near = Math.round(at);
      if (s.drag) return;
      if (s.aim !== null) {
        if (Math.abs(at - s.aim) <= 0.02) s.aim = null;
        else {
          // Slow devices can pause mid-jump. Only step in once it has really stopped.
          const y = window.scrollY;
          s.snap = window.setTimeout(() => (window.scrollY === y && s.aim !== null ? goTo(s.aim) : settle()), 260);
        }
        return;
      }
      if (at < 0 || at > s.slugs.length - 1) return;
      if (!reduced && Math.abs(at - near) > 0.02) goTo(near);
    };
    const onScroll = () => {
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
    const resized = () => {
      // Mobile browser bars don't change the distances, so the scroll stays put for them.
      const was = s.step;
      measure();
      if (Math.abs(s.step - was) > 0.5) goTo(s.aim ?? s.focus, false);
      place();
      run();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resized);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchstart", release, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPress);
    run();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resized);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchstart", release);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPress);
      window.clearTimeout(s.snap);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [goTo, place, run, reduced]);

  // The stage also changes size without the window doing so: fonts arriving, or larger text.
  useEffect(() => {
    const seen = new ResizeObserver(place);
    seen.observe(stage.current!);
    return () => seen.disconnect();
  }, [place]);

  // Remember the project in the address, and keep the rail in view.
  useEffect(() => {
    const id = window.setTimeout(() => settled.current(project.slug), 320);
    const chip = rail.current?.children[safe] as HTMLElement | undefined;
    if (chip && rail.current)
      rail.current.scrollTo({ left: chip.offsetLeft - rail.current.clientWidth / 2 + chip.offsetWidth / 2, behavior: reduced ? "instant" : "smooth" });
    return () => window.clearTimeout(id);
  }, [project.slug, safe]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = live.current;
    // On a long jump, wait for the card it ends on: the ones passed are about to hide.
    if (!s.byKeyboard || (s.aim !== null && s.aim !== s.focus)) return;
    s.byKeyboard = false;
    cards.current.get(project.slug)?.focus({ preventScroll: true });
  }, [project.slug]);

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
        End: s.slugs.length - 1,
      };
      if (!(e.key in go) || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const active = document.activeElement;
      const idle = !active || active === document.body || active.id === "main";
      if (!idle && !root.current?.contains(active)) return;
      const box = root.current!.getBoundingClientRect();
      if (box.top > window.innerHeight * 0.4 || box.bottom < window.innerHeight * 0.6) return;
      // Past the last project, let the page scroll on to the footer.
      if (idle && go[e.key] >= s.slugs.length) return;
      e.preventDefault();
      if (clamp(go[e.key], 0, s.slugs.length - 1) !== s.focus) s.byKeyboard ||= Boolean(active?.classList.contains("spiral-card"));
      goTo(go[e.key]);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo]);

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    live.current.drag = { x: e.clientX, y: e.clientY, from: window.scrollY, moved: false, touch: e.pointerType !== "mouse" };
  };
  const onPointerMove = (e: PointerEvent) => {
    const s = live.current;
    if (e.pointerType === "mouse" && stage.current) {
      const r = stage.current.getBoundingClientRect();
      s.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      s.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      run();
    }
    if (!s.drag) return;
    const dx = e.clientX - s.drag.x;
    if (Math.abs(dx) > 7) s.drag.moved = true;
    if (!s.drag.touch && s.drag.moved) window.scrollTo({ top: s.drag.from - dx * 1.7, behavior: "instant" });
  };
  const onPointerEnd = (e: PointerEvent) => {
    const s = live.current;
    const drag = s.drag;
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (drag.touch && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - drag.y) * 1.2) goTo(s.focus + (dx < 0 ? 1 : -1));
    // Let the click that follows a drag see that it was a drag.
    window.setTimeout(() => {
      s.drag = null;
      if (!drag.touch && drag.moved) goTo(Math.round(read()));
    }, 0);
  };

  return (
    <section
      ref={root}
      className="spiral"
      style={{ ["--count" as string]: visible.length }}
      aria-label="Project gallery"
    >
      <div ref={stick} className="spiral-stick" style={projectVars(project)}>
        <div
          ref={stage}
          className="spiral-stage"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={() => (live.current.drag = null)}
          onPointerLeave={(e) => {
            live.current.tx = live.current.ty = 0;
            if (e.pointerType === "mouse" && live.current.drag) onPointerEnd(e);
            run();
          }}
        >
          <div className="spiral-disc" aria-hidden="true">
            <i key={project.slug} />
          </div>
          <div ref={helix} className="spiral-helix">
            {all.map((p) => {
              const i = slugs.indexOf(p.slug);
              const current = i === safe;
              return (
                <Link
                  key={p.slug}
                  ref={(el) => {
                    if (el) cards.current.set(p.slug, el);
                    else cards.current.delete(p.slug);
                  }}
                  to={`/work/${p.slug}`}
                  state={{ from }}
                  className={`spiral-card ${current ? "is-current" : ""}`}
                  tabIndex={current ? 0 : -1}
                  aria-hidden={!current}
                  aria-label={`Open ${p.name}, ${p.noun}. Project ${i + 1} of ${visible.length}. Use the arrow keys to browse.`}
                  draggable={false}
                  onClick={(e) => {
                    if (live.current.drag?.moved) return e.preventDefault();
                    if (!current) {
                      e.preventDefault();
                      goTo(i);
                    }
                  }}
                >
                  <ProjectCover project={p} eager={i > -1 && Math.abs(i - safe) < 3} />
                  <span className="spiral-tag">{p.name}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="wrap spiral-info">
          {/* Remounting restarts the entrance, so a fast flick always ends on the right words. */}
          <div key={project.slug} className="spiral-text">
              <p className="spiral-kind">
                {project.noun}, {project.year}
              </p>
              <h2>
                <Wordmark project={project} />
              </h2>
              <p className="spiral-say">{project.description}</p>
              <Status project={project} />
              <ul className="chips" aria-label="Main technologies">
                {project.stack.slice(0, 4).map((t) => (
                  <li key={t} className="chip">
                    {t}
                  </li>
                ))}
              </ul>
          </div>
          <div className="spiral-do">
            <VenomButton to={`/work/${project.slug}`} state={{ from }} label={`Open ${project.name}`}>
              {/* Narrow screens show "Open" alone: the name is right above it. */}
              <span>
                Open<span className="spiral-open-name"> {project.name}</span>
              </span>
              <ArrowRight size={18} className="nudge" aria-hidden="true" />
            </VenomButton>
            <LiquidHeart slug={project.slug} name={project.name} />
            <button type="button" className="icon-btn" aria-label="Previous project" aria-disabled={safe === 0} onClick={() => goTo(safe - 1)}>
              <ArrowUp size={18} aria-hidden="true" />
            </button>
            <button type="button" className="icon-btn" aria-label="Next project" aria-disabled={safe === visible.length - 1} onClick={() => goTo(safe + 1)}>
              <ArrowDown size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="wrap spiral-rail">
          <ol ref={rail} aria-label="Jump to a project">
            {visible.map((p, i) => (
              <li key={p.slug}>
                <button type="button" aria-current={i === safe ? "true" : undefined} onClick={() => goTo(i)}>
                  <span className={`sweep ${i === safe ? "is-on" : ""}`}>{p.name}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <p className="sr-only" role="status">
          {project.name}, {safe + 1} of {visible.length}
        </p>
      </div>
    </section>
  );
}
