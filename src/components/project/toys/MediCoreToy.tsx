import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ToyProps } from "./index";
import { knockable } from "./knock";
import "./medicore/medicore.css";

export const hint = "Press a cream word to change the question";
export const means = "The hospital's records answer it straight away.";

interface Bed {
  bed: string;
  ward: string;
  floor: number;
  status: "free" | "taken";
}
/** Made-up records, as loose documents. The question below really runs over them. */
const BEDS: Bed[] = [
  { bed: "S 204", ward: "Surgery", floor: 2, status: "free" },
  { bed: "A 101", ward: "Cardiology", floor: 1, status: "taken" },
  { bed: "C 310", ward: "Children", floor: 3, status: "free" },
  { bed: "S 201", ward: "Surgery", floor: 2, status: "taken" },
  { bed: "A 104", ward: "Cardiology", floor: 1, status: "free" },
  { bed: "M 115", ward: "Maternity", floor: 1, status: "free" },
  { bed: "C 302", ward: "Children", floor: 3, status: "taken" },
  { bed: "S 207", ward: "Surgery", floor: 2, status: "free" },
  { bed: "A 102", ward: "Cardiology", floor: 1, status: "free" },
];
const WHERE: [keyof Bed, string | number][] = [["status", "free"], ["ward", "Surgery"], ["floor", 1], ["status", "taken"]];
const ORDER: (keyof Bed)[] = ["ward", "bed", "floor"];
const LIMIT = [3, 4, 2];

const quoted = (v: string | number) => (typeof v === "number" ? String(v) : `'${v}'`);

/** A drawer of cards and a question made of wooden words. The cards that answer it rise, in its order. */
export default function MediCoreToy({ still }: ToyProps) {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState([0, 0, 0]);
  useEffect(() => knockable(root.current!, ".record-card, .record-word", still), [still]);

  const [field, value] = WHERE[at[0]];
  const by = ORDER[at[1]];
  const limit = LIMIT[at[2]];
  const found = BEDS.map((b, i) => ({ b, i })).filter(({ b }) => b[field] === value);
  found.sort((x, y) => (x.b[by] < y.b[by] ? -1 : x.b[by] > y.b[by] ? 1 : 0));
  const shown = found.slice(0, limit);
  const turn = (n: number, of: number) => setAt((all) => all.map((v, i) => (i === n ? (v + 1) % of : v)));

  /** The same question in plain words. */
  const what = value === "free" ? "free beds" : value === "taken" ? "taken beds" : field === "ward" ? `beds in ${String(value).toLowerCase()}` : `beds on floor ${value}`;
  const plain = `Show me ${what}, sorted by ${by === "bed" ? "number" : by}, ${limit} at most.${found.length < limit ? ` There are only ${found.length}.` : ""}`;

  const word = (n: number, of: number, before: string, text: string) => (
    <span className="record-part">
      <span className="record-key">{before}</span>
      <button type="button" className="record-word" aria-label={`${before} ${text}. Press to change.`} onClick={() => turn(n, of)}>
        <span key={still ? 0 : text}>{text}</span>
        <i aria-hidden="true" />
      </button>
    </span>
  );

  return (
    <div ref={root} className="record">
      <p className="record-plain">{plain}</p>
      <div className="record-line">
        <span className="record-part">
          <span className="record-key">
            SELECT <i>*</i> FROM beds
          </span>
        </span>
        {word(0, WHERE.length, "WHERE", `${field} = ${quoted(value)}`)}
        {word(1, ORDER.length, "ORDER BY", by)}
        {word(2, LIMIT.length, "LIMIT", String(limit))}
      </div>
      <ul className="record-cards" aria-hidden="true">
        {BEDS.map((b, i) => {
          const place = shown.findIndex((s) => s.i === i);
          return (
            <li
              key={b.bed}
              data-up={place >= 0 || undefined}
              data-ward={b.ward}
              style={{ "--i": i, "--p": place, "--n": shown.length, "--of": BEDS.length, zIndex: place >= 0 ? 20 + place : i } as CSSProperties}
            >
              <div className="record-card">
                <b>{b.bed}</b>
                <span>{b.ward}</span>
                <span>Floor {b.floor}</span>
                <em data-status={b.status}>{b.status === "free" ? "Free" : "Taken"}</em>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="record-drawer" aria-hidden="true">
        <span>beds</span>
        <i />
      </div>
      <p className="sr-only" role="status">
        {found.length} {found.length === 1 ? "bed matches" : "beds match"}. Showing {shown.map(({ b }) => `${b.bed}, ${b.ward}, floor ${b.floor}, ${b.status}`).join("; ")}.
      </p>
    </div>
  );
}
