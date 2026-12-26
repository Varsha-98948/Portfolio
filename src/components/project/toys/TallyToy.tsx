import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { knockable } from "./knock";
import "./tally/tally.css";

export const hint = "Pull the roller down the bank statement";
export const means = "It hides the private numbers and adds up what you spent.";

const GROUPS = ["Food", "Travel", "Bills", "Shopping"] as const;
interface Row {
  day: string;
  before: string;
  /** What must not be kept. */
  secret: string;
  place: string;
  amount: number;
  group: (typeof GROUPS)[number];
}
/** A made-up statement. None of these numbers or addresses belong to anyone. */
const ROWS: Row[] = [
  { day: "2 Jul", before: "UPI", secret: "sample@upi", place: "Corner cafe", amount: 180, group: "Food" },
  { day: "5 Jul", before: "Card", secret: "0000 0000 0000", place: "Bus pass", amount: 500, group: "Travel" },
  { day: "9 Jul", before: "A/c", secret: "00011122233", place: "Electricity", amount: 900, group: "Bills" },
  { day: "14 Jul", before: "Phone", secret: "00000 00000", place: "Recharge", amount: 300, group: "Bills" },
  { day: "18 Jul", before: "Email", secret: "me@example.com", place: "Bookshop", amount: 600, group: "Shopping" },
  { day: "21 Jul", before: "UPI", secret: "shop@upi", place: "Vegetables", amount: 320, group: "Food" },
];
const N = ROWS.length;
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** A roller that inks over the private parts of a statement and drops each amount on its pile. */
export default function TallyToy({ still }: ToyProps) {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const roller = useRef<HTMLDivElement>(null);
  const at = useRef(0);
  const hold = useRef<{ id: number; y: number; from: number } | null>(null);
  const [done, setDone] = useState(0);
  const finished = done === N;
  const total = ROWS.slice(0, done).reduce((n, r) => n + r.amount, 0);

  useEffect(() => knockable(root.current!, ".sums-pile", still), [still]);

  /** The roller never goes back up: what is inked over stays that way. */
  const roll = (to: number) => {
    at.current = Math.max(at.current, Math.min(1, to));
    roller.current!.style.setProperty("--at", at.current.toFixed(4));
    list.current!.style.setProperty("--at", at.current.toFixed(4));
    setDone(Math.min(N, Math.floor(at.current * N + 0.25)));
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || hold.current) return;
    hold.current = { id: e.pointerId, y: e.clientY, from: at.current };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.held = "";
  };
  const move = (e: PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    roll(h.from + (e.clientY - h.y) / list.current!.offsetHeight);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (hold.current?.id !== e.pointerId) return;
    hold.current = null;
    delete e.currentTarget.dataset.held;
    if (at.current > 0.93) roll(1);
  };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowDown: done + 1, ArrowRight: done + 1, PageDown: N, End: N }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    roll(Math.min(1, to / N));
  };
  // The first line goes by itself, so it is clear what the roller is for.
  useEffect(() => {
    if (still) return roll(1 / N);
    let frame = 0;
    const wait = window.setTimeout(() => {
      const from = performance.now();
      const step = (t: number) => {
        if (hold.current) return;
        const k = Math.min(1, (t - from) / 800);
        roll((k * k * (3 - 2 * k)) / N);
        if (k < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, 1000);
    return () => {
      window.clearTimeout(wait);
      cancelAnimationFrame(frame);
    };
  }, [still]);
  const again = () => {
    at.current = 0;
    setDone(0);
    roll(0);
    roller.current!.focus({ preventScroll: true });
  };

  return (
    <div ref={root} className="sums">
      <div className="sums-paper" data-finished={finished || undefined}>
        <p className="sums-head">
          <b>Statement</b>
          <span data-finished={finished || undefined}>{finished ? "Safe to keep" : "July, sample"}</span>
        </p>
        <div ref={list} className="sums-rows">
          <ul>
            {ROWS.map((r, i) => (
              <li key={r.day} data-done={i < done || undefined}>
                <span>{r.day}</span>
                <span className="sums-what">
                  <b>{r.place}</b>
                  <small>
                    {r.before}{" "}
                    <span className="sums-secret">
                      <span aria-hidden="true">{i < done ? "c".repeat(r.secret.length) : r.secret}</span>
                      <span className="sr-only">{i < done ? "removed" : r.secret}</span>
                    </span>
                  </small>
                </span>
                <span className="sums-amount">{rupees(r.amount)}</span>
              </li>
            ))}
          </ul>
          <div
            ref={roller}
            className="sums-roller"
            role="slider"
            tabIndex={0}
            aria-label="Roller"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={N}
            aria-valuenow={done}
            aria-valuetext={finished ? "Every private detail is removed" : `${done} of ${N} rows cleaned`}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={key}
          >
            <i />
          </div>
        </div>
      </div>
      <div className="sums-side">
        <p className="sums-total">
          <b>{rupees(total)}</b> {finished ? "spent in July" : "added up so far"}
        </p>
        <ul className="sums-piles">
          {GROUPS.map((g) => {
            const sum = ROWS.reduce((n, r, i) => (r.group === g && i < done ? n + r.amount : n), 0);
            return (
              <li key={g} className="sums-pile" data-group={g}>
                <span className="sums-coins" aria-hidden="true">
                  {Array.from({ length: Math.round(sum / 100) }, (_, i) => (
                    <i key={i} style={{ "--i": i } as CSSProperties} />
                  ))}
                </span>
                <span className="sums-plate">
                  <b>{g}</b>
                  <span>{rupees(sum)}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <button type="button" className="btn btn-solid sums-again" data-shown={finished || undefined} tabIndex={finished ? 0 : -1} aria-hidden={!finished} onClick={again}>
          Start again
        </button>
      </div>
      <p className="sr-only" role="status">
        {finished ? "Every private detail is removed and the amounts are sorted." : ""}
      </p>
    </div>
  );
}
