import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { createSet, PLUGS, type Television } from "./braviaboost/set";
import { art } from "./sprite";
import "./braviaboost/braviaboost.css";

export const hint = "Unplug what this TV doesn't need";
export const means = "Ads and tracking slow it down all day. Without them the menu is quick, and nothing is deleted.";

const SPEED = ["So slow", "A bit quicker", "Getting there", "Nearly there", "Now it's quick"];
export const load = () => art(["braviaboost-tv", "braviaboost-plugs"]);

/** A slow television and what runs on it. Four things can go, and it gets quicker with each. Three are bolted down. */
export default function BraviaBoostToy({ still, dark }: ToyProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const spots = useRef<(HTMLButtonElement | null)[]>([]);
  const set = useRef<Television | null>(null);
  const night = useRef(dark);
  const pulling = useRef<{ y: number; done: boolean } | null>(null);
  const [out, setOut] = useState<boolean[]>(PLUGS.map(() => false));
  /** What someone just tried to pull out, although the television needs it. */
  const [stuck, setStuck] = useState("");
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
    const { name, stays } = PLUGS[i];
    if (stays) {
      set.current?.tug(i);
      setStuck(`${name} has to stay`);
      return;
    }
    const next = now.current.map((o, k) => (k === i ? !o : o));
    now.current = next;
    setOut(next);
    set.current?.pull(i, next[i]);
    setStuck("");
  };
  useEffect(() => {
    if (!stuck) return;
    const t = window.setTimeout(() => setStuck(""), 2600);
    return () => window.clearTimeout(t);
  }, [stuck]);
  const gone = out.filter(Boolean).length;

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
        <span aria-live="polite">{stuck || SPEED[gone]}</span>
        <i className="sockets-speed" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((n) => (
            <b key={n} data-on={n <= gone || undefined} />
          ))}
        </i>
      </button>
      {PLUGS.map((p, i) => (
        <button
          key={i}
          ref={(el) => void (spots.current[i] = el)}
          type="button"
          className="sockets-plug"
          aria-pressed={p.stays ? undefined : !out[i]}
          aria-label={p.stays ? `${p.name}, bolted in` : p.name}
          onPointerDown={(e) => void (pulling.current = { y: e.clientY, done: false })}
          onPointerMove={(e) => move(e, i)}
          onPointerUp={() => void (pulling.current &&= pulling.current.done ? pulling.current : null)}
          onPointerLeave={() => void (pulling.current &&= pulling.current.done ? pulling.current : null)}
          onClick={() => (pulling.current?.done ? void (pulling.current = null) : pull(i))}
        />
      ))}
      {PLUGS.map((p, i) => (
        <p key={p.name} className={`sockets-tag ${p.stays ? "" : "is-spare"}`} style={{ left: `var(--x${i})` }} aria-hidden="true">
          {p.name}
        </p>
      ))}
    </div>
  );
}
