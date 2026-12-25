import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { knockable } from "./knock";
import "./orbyt/orbyt.css";

export const hint = "Switch the tabs, or drag a tile";
export const means = "Every part of your day gets its own page, laid out the way you like it.";

type Tile = "tasks" | "milestones" | "recent" | "pinned" | "automations" | "blueprints";
const MODES = ["Work", "Personal", "Study", "Projects"] as const;
type Mode = (typeof MODES)[number];

const WIDE: Tile[] = ["tasks", "pinned"];
const NAMES: Record<Tile, string> = { tasks: "Tasks", milestones: "Milestones", recent: "Recent pages", pinned: "Pinned pages", automations: "Automations", blueprints: "Blueprints" };
/** Sample words for each mode, and the layout it starts with. Moving a tile changes that mode only. */
const SAMPLE: Record<Mode, { tasks: string[]; pinned: string[]; day: string; order: Tile[] }> = {
  Study: { tasks: ["Revise paging", "Lab write-up", "Practise joins"], pinned: ["Operating systems", "Database notes"], day: "11 Jan", order: ["tasks", "milestones", "recent", "automations", "blueprints", "pinned"] },
  Work: { tasks: ["Fix the login bug", "Review a change", "Plan the week"], pinned: ["Meeting notes", "How to deploy"], day: "8 Jan", order: ["milestones", "automations", "tasks", "pinned", "recent", "blueprints"] },
  Personal: { tasks: ["Water the plants", "Call home", "Return a book"], pinned: ["Reading list", "Packing list"], day: "14 Jan", order: ["pinned", "recent", "milestones", "tasks", "blueprints", "automations"] },
  Projects: { tasks: ["Sketch the screens", "Name the thing", "Ship a demo"], pinned: ["Ideas", "Launch plan"], day: "5 Jan", order: ["recent", "tasks", "blueprints", "automations", "milestones", "pinned"] },
};

const ICONS: Record<Tile, string> = {
  tasks: "M4 5h16v14H4zM8 12l3 3 5-6",
  milestones: "M6 21V4M6 5h11l-3 4 3 4H6",
  recent: "M12 4a8 8 0 1 0 .01 0zM12 8v4.500l3 2",
  pinned: "M9 4h6l-1 6 3 3H7l3-3zM12 13v7",
  automations: "M13 3L6 13h5l-1 8 7-10h-5z",
  blueprints: "M4 20V5l15 15zM8 16v-2.500l2.500 2.500z",
};

interface Spot {
  col: number;
  row: number;
}
/** Puts the tiles in order into the first gap they fit in. */
function pack(order: Tile[], cols: number): Record<Tile, Spot> {
  const taken = new Set<number>();
  const spots = {} as Record<Tile, Spot>;
  for (const t of order) {
    const span = WIDE.includes(t) ? 2 : 1;
    for (let i = 0; ; i++) {
      if ((i % cols) + span > cols || taken.has(i) || (span > 1 && taken.has(i + 1))) continue;
      for (let n = 0; n < span; n++) taken.add(i + n);
      spots[t] = { col: i % cols, row: Math.floor(i / cols) };
      break;
    }
  }
  return spots;
}

/** A tray of tiles, one layout for each mode. Pull a tile and the others make room. */
export default function OrbytToy({ still }: ToyProps) {
  const root = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLUListElement>(null);
  const [mode, setMode] = useState<Mode>("Study");
  const [layouts, setLayouts] = useState(() => Object.fromEntries(MODES.map((m) => [m, SAMPLE[m].order])) as Record<Mode, Tile[]>);
  const [cols, setCols] = useState(() => (window.innerWidth < 700 ? 2 : 4));
  const [held, setHeld] = useState<Tile | null>(null);
  const [taps, setTaps] = useState<Partial<Record<Tile, number>>>({});
  const [said, setSaid] = useState("");
  const drag = useRef<{ id: number; tile: Tile; x: number; y: number; left: number; top: number; on: boolean } | null>(null);
  const quiet = useRef(false);
  const recipe = useRef(0);
  useEffect(() => () => window.clearInterval(recipe.current), []);

  useEffect(() => knockable(root.current!, ".tile-face", still), [still]);
  useLayoutEffect(() => {
    const fit = () => setCols(root.current!.clientWidth < 700 ? 2 : 4);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, []);

  const order = layouts[mode];
  const spots = pack(order, cols);
  const rows = 8 / cols;
  const say = SAMPLE[mode];
  const arrange = (next: Tile[]) => setLayouts((all) => (all[mode].join() === next.join() ? all : { ...all, [mode]: next }));

  const down = (e: PointerEvent<HTMLButtonElement>, tile: Tile) => {
    if (e.button || drag.current) return;
    // A finger on the tile scrolls the page. The brass knob is what it pulls by.
    if (e.pointerType === "touch" && !(e.target as Element).closest(".tile-knob")) return;
    const box = tray.current!.getBoundingClientRect();
    const spot = spots[tile];
    drag.current = { id: e.pointerId, tile, x: e.clientX, y: e.clientY, left: (spot.col / cols) * box.width, top: (spot.row / rows) * box.height, on: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.on && Math.hypot(dx, dy) < 6) return;
    if (!d.on) {
      d.on = true;
      setHeld(d.tile);
    }
    const box = tray.current!.getBoundingClientRect();
    const span = WIDE.includes(d.tile) ? 2 : 1;
    const x = Math.max(-20, Math.min(box.width * (1 - span / cols) + 20, d.left + dx));
    const y = Math.max(-20, Math.min(box.height * (1 - 1 / rows) + 20, d.top + dy));
    const li = e.currentTarget.parentElement!;
    li.style.transform = `translate(${x}px, ${y}px)`;
    // Of all the places it could take in the order, the one that ends up nearest to the hand.
    const rest = order.filter((t) => t !== d.tile);
    let best = order;
    let least = Infinity;
    for (let i = 0; i <= rest.length; i++) {
      const next = [...rest.slice(0, i), d.tile, ...rest.slice(i)];
      const all = pack(next, cols);
      if (Object.values(all).some((s) => s.row >= rows)) continue;
      const s = all[d.tile];
      const far = Math.hypot((s.col / cols) * box.width - x, (s.row / rows) * box.height - y);
      if (far < least - 4) [least, best] = [far, next];
    }
    arrange(best);
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    quiet.current = true;
    window.setTimeout(() => (quiet.current = false), 60);
    e.currentTarget.parentElement!.style.transform = "";
    setHeld(null);
  };
  const key = (e: KeyboardEvent, tile: Tile) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const from = order.indexOf(tile);
    for (let to = from + by; to >= 0 && to < order.length; to += by) {
      const next = order.filter((t) => t !== tile);
      next.splice(to, 0, tile);
      if (Object.values(pack(next, cols)).some((s) => s.row >= rows)) continue;
      arrange(next);
      setSaid(`${NAMES[tile]}, place ${to + 1} of ${order.length}`);
      return;
    }
  };

  const tap = (t: Tile) => {
    if (quiet.current) return;
    if (t === "blueprints") {
      // A saved layout goes on, and off again.
      const own = SAMPLE[mode].order;
      const other = SAMPLE[MODES[(MODES.indexOf(mode) + 1) % MODES.length]].order;
      arrange(order.join() === own.join() ? other : own);
      return setSaid("Another layout");
    }
    setTaps((all) => ({ ...all, [t]: (all[t] ?? 0) + 1 }));
    if (t !== "automations") return;
    // Switched on, it works through the tasks by itself.
    window.clearInterval(recipe.current);
    if ((taps.automations ?? 0) % 2) return;
    let left = 3;
    setTaps((all) => ({ ...all, tasks: 0 }));
    recipe.current = window.setInterval(() => {
      setTaps((all) => ({ ...all, tasks: 4 - left }));
      if (--left === 0) {
        window.clearInterval(recipe.current);
        setSaid("The tasks are done");
      }
    }, still ? 30 : 450);
  };

  const inside = (t: Tile) => {
    const n = taps[t] ?? 0;
    if (t === "tasks")
      return say.tasks.map((x, i) => (
        <span key={x} className="tile-task" data-done={i < n % 4 || undefined}>
          <i />
          {x}
        </span>
      ));
    if (t === "pinned") return say.pinned.map((x) => <span key={x} className="tile-page">{x}</span>);
    if (t === "milestones") return <b className="tile-day">{say.day}</b>;
    if (t === "automations") return <i className="tile-lever" data-on={n % 2 === 1 || undefined} />;
    if (t === "blueprints") return <i className="tile-plan" />;
    return <i className="tile-sheets" data-on={n % 2 === 1 || undefined} />;
  };

  return (
    <div ref={root} className="orbit">
      <div className="orbit-modes" role="group" aria-label="Mode">
        {MODES.map((m) => (
          <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}>
            {m}
          </button>
        ))}
      </div>
      <div className="orbit-tray">
        <ul ref={tray} style={{ "--cols": cols, "--rows": rows } as React.CSSProperties}>
          {(Object.keys(NAMES) as Tile[]).map((t) => {
            const span = WIDE.includes(t) ? 2 : 1;
            return (
              <li
                key={t}
                className={`tile is-${t}`}
                data-held={held === t || undefined}
                style={{ width: `${(span / cols) * 100}%`, height: `${100 / rows}%`, ...(held === t ? null : { transform: `translate(${(spots[t].col / span) * 100}%, ${spots[t].row * 100}%)` }) }}
              >
                <button
                  type="button"
                  className="tile-face"
                  aria-label={`${NAMES[t]}. Arrow keys move it.`}
                  onPointerDown={(e) => down(e, t)}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={up}
                  onKeyDown={(e) => key(e, t)}
                  onClick={() => tap(t)}
                >
                  <span className="tile-name">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d={ICONS[t]} />
                    </svg>
                    {NAMES[t]}
                  </span>
                  <span className="tile-in" aria-hidden="true">
                    {inside(t)}
                  </span>
                  <i className="tile-knob" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="sr-only" role="status">
        {said}
      </p>
    </div>
  );
}
