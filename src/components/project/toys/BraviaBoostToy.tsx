import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { createSet, PLUGS, type Television } from "./braviaboost/set";
import { art } from "./sprite";
import "./braviaboost/braviaboost.css";

export const hint = "Pull out a few plugs";
export const load = () => art(["braviaboost-tv", "braviaboost-plugs"]);

/** A television and everything that is plugged into it. Four plugs can go, and it gets quicker. Three are bolted down. */
export default function BraviaBoostToy({ still, dark }: ToyProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const spots = useRef<(HTMLButtonElement | null)[]>([]);
  const set = useRef<Television | null>(null);
  const night = useRef(dark);
  const pulling = useRef<{ y: number; done: boolean } | null>(null);
  const [out, setOut] = useState<boolean[]>(PLUGS.map(() => false));
  const [says, setSays] = useState("");
  const now = useRef(out);

  useEffect(() => {
    set.current = createSet({ canvas: canvas.current!, spots: spots.current as HTMLElement[], out: now.current, still, dark: night.current });
    return () => set.current?.stop();
  }, [still]);
  useEffect(() => {
    night.current = dark;
    set.current?.setDark(dark);
  }, [dark]);

  const pull = (i: number) => {
    const { stays } = PLUGS[i];
    if (stays) {
      set.current?.tug(i);
      setSays(`${stays === "Tuner" ? "The tuner" : stays} stays in`);
      return;
    }
    const next = now.current.map((o, k) => (k === i ? !o : o));
    now.current = next;
    setOut(next);
    set.current?.pull(i, next[i]);
    const gone = next.filter(Boolean).length;
    setSays(gone === 4 ? "Quicker. And it can all go back" : gone ? "" : "Back as it was");
  };
  const move = (e: PointerEvent, i: number) => {
    const p = pulling.current;
    if (!p || p.done || e.pointerType !== "mouse" || Math.abs(e.clientY - p.y) < 18) return;
    p.done = true;
    pull(i);
  };

  return (
    <div className="sockets">
      <canvas ref={canvas} aria-hidden="true" />
      <button type="button" className="sockets-screen" aria-label="The television. Move along its home screen" onClick={() => set.current?.browse()}>
        <span aria-live="polite">{says}</span>
      </button>
      {PLUGS.map((p, i) => (
        <button
          key={i}
          ref={(el) => void (spots.current[i] = el)}
          type="button"
          className="sockets-plug"
          aria-pressed={p.stays ? undefined : !out[i]}
          aria-label={p.stays ? `${p.stays}, bolted in` : `Plug ${i + 1}, not needed`}
          onPointerDown={(e) => void (pulling.current = { y: e.clientY, done: false })}
          onPointerMove={(e) => move(e, i)}
          onPointerUp={() => void (pulling.current &&= pulling.current.done ? pulling.current : null)}
          onPointerLeave={() => void (pulling.current &&= pulling.current.done ? pulling.current : null)}
          onClick={() => (pulling.current?.done ? void (pulling.current = null) : pull(i))}
        />
      ))}
      <p className="sockets-tag is-spare" aria-hidden="true">
        Not needed
      </p>
      {PLUGS.map((p, i) => p.stays && (
        <p key={i} className="sockets-tag" style={{ left: `var(--x${i})` }} aria-hidden="true">
          {p.stays}
        </p>
      ))}
    </div>
  );
}
