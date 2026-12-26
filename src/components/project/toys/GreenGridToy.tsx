import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { createWall, RUN, wallArt, type Run, type Wall } from "./greengrid/wall";
import "./greengrid/greengrid.css";

export const hint = "Press a dark square to solve a coding problem";
export const means = "Each solution is saved to your GitHub, and longer streaks turn brighter.";
export const load = () => wallArt(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

const STEPS: Record<string, number> = { ArrowLeft: 7, ArrowRight: -7, ArrowUp: 1, ArrowDown: -1 };
const when = (day: number) => (day === 0 ? "Today" : day === 1 ? "Yesterday" : `${day} days ago`);

/** A year of days as a wall of tiles. Turning one over puts a commit in the box beside it. */
export default function GreenGridToy({ still, dark }: ToyProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tile = useRef<HTMLButtonElement>(null);
  const wall = useRef<Wall | null>(null);
  const night = useRef(dark);
  const sweep = useRef<{ id: number; x: number; y: number; last: number; on: boolean } | null>(null);
  const [commits, setCommits] = useState(0);
  const [run, setRun] = useState<Run | null>(null);
  const [full, setFull] = useState(false);
  const [day, setDay] = useState(0);
  const [, redraw] = useState(0);

  useEffect(() => {
    wall.current = createWall({ canvas: canvas.current!, still, dark: night.current, onCount: setCommits, onRun: setRun, onFull: setFull });
    return () => wall.current?.stop();
  }, [still]);
  useEffect(() => {
    night.current = dark;
    wall.current?.setDark(dark);
  }, [dark]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || sweep.current || !wall.current) return;
    const at = wall.current.at(e.clientX, e.clientY);
    if (at < 0) return;
    // A finger may be about to scroll, so it waits to see which way it goes.
    const on = e.pointerType !== "touch";
    sweep.current = { id: e.pointerId, x: e.clientX, y: e.clientY, last: at, on };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (on) wall.current.solve(at);
  };
  const move = (e: PointerEvent) => {
    const w = wall.current;
    const s = sweep.current;
    if (!w) return;
    if (e.pointerType === "mouse") w.hover(w.at(e.clientX, e.clientY));
    if (!s || s.id !== e.pointerId) return;
    if (!s.on) {
      if (Math.abs(e.clientX - s.x) < 9) return;
      s.on = true;
      w.solve(s.last);
    }
    // A quick sweep skips squares between two events, so walk the line between them.
    const far = Math.hypot(e.clientX - s.x, e.clientY - s.y);
    for (let d = 0; d <= far; d += 12) {
      const k = far ? d / far : 1;
      const at = w.at(s.x + (e.clientX - s.x) * k, s.y + (e.clientY - s.y) * k);
      if (at < 0 || at === s.last) continue;
      s.last = at;
      if (!w.solved(at)) w.solve(at);
    }
    s.x = e.clientX;
    s.y = e.clientY;
  };
  const up = (e: PointerEvent) => {
    const s = sweep.current;
    if (!s || s.id !== e.pointerId) return;
    sweep.current = null;
    if (!s.on && e.type === "pointerup") wall.current?.solve(s.last);
  };
  const place = (to: number) => {
    const p = wall.current!.place(to);
    tile.current!.style.transform = `translate(${p.x - p.size / 2}px, ${p.y - p.size / 2}px)`;
  };
  const key = (e: KeyboardEvent) => {
    const step = STEPS[e.key];
    if (!step || !wall.current) return;
    e.preventDefault();
    const to = day + step;
    if (to < 0 || to >= wall.current.weeks() * 7) return;
    place(to);
    setDay(to);
  };
  const press = () => {
    wall.current?.solve(day);
    redraw((n) => n + 1);
  };

  return (
    <div className="days">
      <div className="days-wall" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => wall.current?.hover(-1)}>
        <canvas ref={canvas} aria-hidden="true" />
        <button
          ref={tile}
          type="button"
          className="days-tile"
          aria-label={`${when(day)}, ${wall.current?.solved(day) ? "solved" : "nothing solved yet"}`}
          onFocus={() => place(day)}
          onKeyDown={key}
          onClick={press}
        />
      </div>
      {run && (
        <p key={run.id} className={`days-run ${run.days >= RUN ? "is-gold" : ""} ${run.y < 70 ? "is-under" : ""}`} style={{ left: `clamp(128px, ${run.x}px, min(100%, var(--ex)) - 128px)`, top: run.y }}>
          {run.what} solved
          {run.days >= RUN && <span>{run.days} days in a row</span>}
        </p>
      )}
      <ol className="days-names" aria-hidden="true">
        {[6, 5, 4, 3, 2, 1, 0].map((d) => (
          <li key={d}>{when(d)}</li>
        ))}
      </ol>
      <p className="days-label">
        <b>{commits} solved</b>
        <span>GitHub</span>
      </p>
      {full && (
        <button type="button" className="btn btn-solid days-again" onClick={() => wall.current?.again()}>
          Start again
        </button>
      )}
      <p className="sr-only" aria-live="polite">
        {run && `${run.what} solved, ${run.days} ${run.days === 1 ? "day" : "days"} in a row`}
      </p>
    </div>
  );
}
