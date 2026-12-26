import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { SITE } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { SEAT_EVENT } from "../../lib/aion/flight";
import type { Shelf } from "./shelf/scene";
import { PLACES, type ThingId } from "./shelf/spots";

const photo = "/assets/images/web/profile/varsha-framed.webp";
const stills = "/assets/images/web/shelf";
/** A phone or tablet held upright shows part of the shelf, and the rest is reached by dragging it. */
const UPRIGHT = "(max-width: 860px) and (max-aspect-ratio: 1/1)";

const THINGS: { id: ThingId; name: string; says: string; to?: string; see?: string }[] = [
  { id: "photo", name: "Framed photo of Varsha", says: "This is me. Give me a spin." },
  { id: "books", name: "Stack of books", says: "It started with a diploma and a curiosity to understand how things work." },
  { id: "trophy", name: "Gold trophy", says: "First place at Render Day, a two-day animation event." },
  { id: "mic", name: "Microphone", says: "I volunteered at TEDx Lonavala in 2023." },
  { id: "plant", name: "Potted plant with square leaves", says: "GreenGrid turns every coding problem I solve into a commit.", to: "/work/greengrid", see: "See GreenGrid" },
  { id: "rover", name: "Little moon rover", says: "My rover from LunaOps, a lunar rover simulator.", to: "/work/lunaops", see: "See LunaOps" },
  { id: "lamp", name: "Desk lamp", says: "The lamp is the light switch." },
];

/**
 * One shelf on the wall from the home page, with the things on it that made Varsha who they are.
 * A still picture of it is there at once. The 3D shelf takes its place when it is ready, and everything
 * on it can then be poked, picked up or driven.
 */
export function AboutHero() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const calm = useReducedMotionPref();
  const [upright, setUpright] = useState(() => window.matchMedia(UPRIGHT).matches);
  /** "still" while the picture stands in, "live" when the scene does, "flat" when there will be no scene. */
  const [mode, setMode] = useState<"still" | "live" | "flat">("still");
  const [last, setLast] = useState<ThingId | null>(null);
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const perch = useRef<HTMLElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const buttons = useRef<Partial<Record<ThingId, HTMLButtonElement>>>({});
  const shelf = useRef<Shelf | null>(null);
  const night = useRef(dark);
  night.current = dark;

  const flip = useCallback(() => {
    const r = buttons.current.lamp!.getBoundingClientRect();
    toggleTheme({ x: r.left + r.width * 0.3, y: r.top + r.height * 0.25 });
  }, [toggleTheme]);

  useEffect(() => {
    const mq = window.matchMedia(UPRIGHT);
    const onChange = () => setUpright(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    let gone = false;
    let mine: Shelf | null = null;
    const parts = {
      root: root.current!, holder: holder.current!, stage: stage.current!, buttons: buttons.current, perch: perch.current!,
      photo, view: upright ? ("tall" as const) : ("wide" as const), dark: night.current, calm,
      onLight: flip,
      onLost: () => setMode("still"),
      onBack: () => setMode("live"),
      onSeat: () => window.dispatchEvent(new Event(SEAT_EVENT)),
    };
    const start = async () => {
      try {
        // The page and the picture are on screen first, then the shelf is built.
        await picture.current!.decode().catch(() => {});
        // A closing menu gets to finish before that work begins.
        await new Promise((go) => requestAnimationFrame(() => setTimeout(go, 750)));
        const { openShelf } = await import("./shelf/scene");
        if (gone) return;
        const made = await openShelf(parts);
        if (gone) return made.close();
        mine = shelf.current = made;
        made.light(night.current);
        setMode("live");
        made.greet();
      } catch {
        if (!gone) setMode("flat");
      }
    };
    void start();
    return () => {
      gone = true;
      mine?.close();
      if (shelf.current === mine) shelf.current = null;
      setMode("still");
    };
  }, [upright, calm, flip]);

  useLayoutEffect(() => shelf.current?.light(dark), [dark]);

  // The words stand under the thing they are about.
  useLayoutEffect(() => {
    const el = words.current!;
    const thing = last && buttons.current[last];
    if (!thing || upright) return void el.style.removeProperty("left");
    const r = root.current!.getBoundingClientRect();
    const t = thing.getBoundingClientRect();
    const half = el.offsetWidth / 2, edge = parseFloat(getComputedStyle(root.current!).paddingLeft);
    el.style.left = `${Math.max(edge + half, Math.min(r.width - edge - half, t.left - r.left + t.width / 2)).toFixed(0)}px`;
  }, [last, upright, mode]);

  /* What the pointer is doing: nothing yet, carrying a thing, or walking along the shelf. */
  const grip = useRef<{ id: number; thing: ThingId | null; x: number; y: number; does: "" | "carry" | "walk"; lastX: number; when: number; speed: number } | null>(null);
  const moved = useRef(false);
  const flatPan = useRef(0);

  const inRoot = (e: PointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const down = (e: PointerEvent) => {
    // A second finger must not take over from the one that is holding something.
    if (grip.current?.does) return;
    moved.current = false;
    if (e.button !== 0) return;
    const thing = ((e.target as HTMLElement).closest<HTMLElement>("[data-thing]")?.dataset.thing ?? null) as ThingId | null;
    grip.current = { id: e.pointerId, thing, x: e.clientX, y: e.clientY, does: "", lastX: e.clientX, when: e.timeStamp, speed: 0 };
  };
  const move = (e: PointerEvent) => {
    const at = inRoot(e);
    if (shelf.current) shelf.current.aim(...at);
    else {
      root.current!.style.setProperty("--x", `${at[0]}px`);
      root.current!.style.setProperty("--y", `${at[1]}px`);
    }
    const g = grip.current;
    if (!g || g.id !== e.pointerId) {
      const over = (e.target as HTMLElement).closest<HTMLElement>("[data-thing]")?.dataset.thing;
      if (over && e.pointerType === "mouse") shelf.current?.brush(over as ThingId, e.movementX);
      return;
    }
    if (!g.does) {
      const dx = Math.abs(e.clientX - g.x), dy = Math.abs(e.clientY - g.y);
      if (Math.hypot(dx, dy) < 7) return;
      // A finger going up or down is scrolling the page.
      if (e.pointerType !== "mouse" && dy > dx) return void (grip.current = null);
      if (g.thing && (!upright || g.thing === "rover")) {
        g.does = "carry";
        shelf.current?.pick(g.thing, g.x - (e.clientX - at[0]), g.y - (e.clientY - at[1]));
        setLast(g.thing);
      } else if (upright) g.does = "walk";
      else return void (grip.current = null);
      moved.current = true;
      stage.current!.setPointerCapture(e.pointerId);
    }
    if (g.does === "carry") shelf.current?.carry(...at);
    else {
      const by = e.clientX - g.lastX;
      const time = Math.max(1, e.timeStamp - g.when) / 1000;
      g.speed = g.speed * 0.6 + (by / time) * 0.4;
      if (shelf.current) shelf.current.walk(by);
      else {
        const far = stage.current!.offsetWidth * 0.42;
        flatPan.current = Math.max(-far, Math.min(0, flatPan.current + by));
        stage.current!.style.setProperty("--pan", `${flatPan.current}px`);
        window.dispatchEvent(new Event(SEAT_EVENT));
      }
    }
    g.lastX = e.clientX;
    g.when = e.timeStamp;
  };
  const up = (e: PointerEvent) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    if (g.does === "carry") shelf.current?.drop();
    if (g.does === "walk") shelf.current?.letGo(e.timeStamp - g.when > 90 ? 0 : g.speed);
  };

  const press = (id: ThingId) => {
    setLast(id);
    if (shelf.current) shelf.current.poke(id);
    else if (id === "lamp") flip();
  };

  const view = upright && mode !== "flat" ? "tall" : "wide";
  const thing = THINGS.find((t) => t.id === last);
  const file = `${stills}/${view}-${dark ? "dark" : "light"}`;

  return (
    <section
      ref={root}
      className={`me is-${mode}`}
      aria-labelledby="me-title"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div className="me-pool" aria-hidden="true" />

      <div className="me-say">
        <h1 id="me-title">
          <span>I care about how something works</span> <em>and how it feels to use.</em>
        </h1>
        <p>
          I'm {SITE.name}, a computer engineering student in {SITE.location.split(",")[0]}. Somewhere along the way I
          moved from writing code to building things people can use.
        </p>
      </div>

      <div className="me-room">
        <div ref={stage} className="me-stage">
          <img
            ref={picture}
            src={`${file}.webp`}
            srcSet={`${file}-1x.webp 1x, ${file}.webp 2x`}
            alt="A wooden shelf on a wall. From left to right: a gold frame with a photo of Varsha, smiling, with long dark hair, in a black and red printed drape over a gold patterned blouse, a stack of books, a trophy, a microphone, a potted plant, a toy moon rover and a desk lamp."
            fetchPriority="high"
            draggable={false}
          />
          {/* These places are for the picture. The live scene writes its own over them, and React leaves those alone. */}
          {THINGS.map(({ id, name }) => {
            const [l, t, w, h] = PLACES[view][id];
            return (
              <button
                key={id}
                ref={(el) => {
                  if (el) buttons.current[id] = el;
                  else delete buttons.current[id];
                }}
                type="button"
                data-thing={id}
                aria-label={id === "lamp" ? "Desk lamp, turns the lights on or off" : name}
                style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` }}
                onPointerEnter={(e) => e.pointerType === "mouse" && !grip.current && setLast(id)}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  setLast(id);
                  shelf.current?.show(id);
                }}
                onKeyDown={(e) => {
                  // The link under the shelf comes next after the thing it belongs to.
                  const link = last === id && words.current?.querySelector("a");
                  if (e.key !== "Tab" || e.shiftKey || !link) return;
                  e.preventDefault();
                  link.focus();
                }}
                onClick={(e) => {
                  if (moved.current && e.detail) return;
                  press(id);
                }}
              />
            );
          })}
          <i data-solid />
          <i ref={perch} data-perch style={{ left: `${PLACES[view].perch[0]}%`, top: `${PLACES[view].perch[1]}%` }} />
        </div>
      </div>
      <div ref={holder} className="me-live" aria-hidden="true" />

      <div ref={words} className="me-words" role="status">
        <p key={last}>
          {thing ? thing.says : upright ? "Tap anything, or drag the shelf." : "Go on, pick something up."}{" "}
          {thing?.to && (
            <Link
              to={thing.to}
              className="sweep is-on"
              onKeyDown={(e) => {
                if (e.key !== "Tab") return;
                const next = THINGS[THINGS.indexOf(thing) + (e.shiftKey ? 0 : 1)];
                e.preventDefault();
                buttons.current[next.id]?.focus();
              }}
            >
              {thing.see}
            </Link>
          )}
        </p>
      </div>
    </section>
  );
}
