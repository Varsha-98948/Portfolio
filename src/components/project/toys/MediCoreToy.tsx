import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ToyProps } from "./index";
import { knockable } from "./knock";
import "./medicore/medicore.css";

export const hint = "Ask the hospital a question";
export const means = "MediCore runs it as SQL over the hospital's records.";

interface Card {
  title: string;
  lines: [string, string];
  stamp: string;
  tab: string;
}
interface Question {
  asks: string;
  /** Said when it is answered, after the number of cards. */
  found: string;
  drawer: string;
  sql: string;
  want: string;
  cards: Card[];
}
const [CLARET, BLUE, GOLD, PLUM] = ["#9c2443", "#a9cde2", "#e5a02c", "#7a6cc0"];
const card = (title: string, one: string, two: string, stamp: string, tab: string): Card => ({ title, lines: [one, two], stamp, tab });

/** Made-up records. A question brings up the cards with the stamp it wants. */
const QUESTIONS: Question[] = [
  {
    asks: "Which beds are free?",
    found: "free beds",
    drawer: "Beds",
    sql: "SELECT * FROM beds WHERE status = 'free'",
    want: "Free",
    cards: [
      card("S 204", "Surgery", "Floor 2", "Taken", CLARET),
      card("A 101", "Cardiology", "Floor 1", "Taken", BLUE),
      card("C 310", "Children", "Floor 3", "Free", GOLD),
      card("S 201", "Surgery", "Floor 2", "Taken", CLARET),
      card("A 104", "Cardiology", "Floor 1", "Free", BLUE),
      card("M 115", "Maternity", "Floor 1", "Taken", PLUM),
      card("C 302", "Children", "Floor 3", "Taken", GOLD),
      card("S 207", "Surgery", "Floor 2", "Free", CLARET),
    ],
  },
  {
    asks: "Who is waiting for a bed?",
    found: "people waiting",
    drawer: "Patients",
    sql: "SELECT * FROM patients WHERE status = 'waiting'",
    want: "Waiting",
    cards: [
      card("Meera", "Age 34", "Maternity", "Waiting", PLUM),
      card("Arjun", "Age 9", "Children", "In bed", GOLD),
      card("Farah", "Age 51", "Cardiology", "In bed", BLUE),
      card("Joseph", "Age 62", "Cardiology", "Waiting", BLUE),
      card("Leela", "Age 27", "Surgery", "In bed", CLARET),
      card("Kabir", "Age 45", "Surgery", "In bed", CLARET),
      card("Tara", "Age 7", "Children", "In bed", GOLD),
      card("Nikhil", "Age 38", "Surgery", "In bed", CLARET),
    ],
  },
  {
    asks: "Which bills are unpaid?",
    found: "unpaid bills",
    drawer: "Bills",
    sql: "SELECT * FROM bills WHERE status = 'unpaid'",
    want: "Unpaid",
    cards: [
      card("₹1,200", "Arjun", "X-ray", "Paid", GOLD),
      card("₹8,500", "Leela", "Operation", "Unpaid", CLARET),
      card("₹640", "Tara", "Medicine", "Paid", GOLD),
      card("₹2,300", "Farah", "Heart scan", "Unpaid", BLUE),
      card("₹900", "Kabir", "Blood test", "Paid", CLARET),
      card("₹1,750", "Nikhil", "Two nights", "Unpaid", CLARET),
      card("₹480", "Joseph", "Check-up", "Paid", BLUE),
      card("₹3,100", "Meera", "Scan", "Paid", PLUM),
    ],
  },
];

/** Three questions and a drawer of cards. The cards that answer the question rise out of it. */
export default function MediCoreToy({ still }: ToyProps) {
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => knockable(root.current!, ".record-card, .record-ask", still), [still]);

  const { cards, want, sql, drawer, found } = QUESTIONS[at];
  const up = cards.filter((c) => c.stamp === want);

  return (
    <div ref={root} className="record">
      <div className="record-asks" role="group" aria-label="Questions">
        {QUESTIONS.map((q, i) => (
          <button key={q.asks} type="button" className="record-ask" aria-pressed={i === at} onClick={() => setAt(i)}>
            {q.asks}
          </button>
        ))}
      </div>
      <p className="record-sql">
        <code key={at}>{sql}</code>
      </p>
      <ul key={at} className="record-cards" aria-hidden="true">
        {cards.map((c, i) => {
          const place = up.indexOf(c);
          return (
            <li
              key={c.title}
              data-up={place >= 0 || undefined}
              style={{ "--i": i, "--p": place, "--n": up.length, "--of": cards.length, zIndex: place >= 0 ? 20 + place : i } as CSSProperties}
            >
              <div className="record-card" style={{ "--tab": c.tab } as CSSProperties}>
                <b>{c.title}</b>
                <span>{c.lines[0]}</span>
                <span>{c.lines[1]}</span>
                <em data-good={["Free", "Paid", "In bed"].includes(c.stamp) || undefined}>{c.stamp}</em>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="record-drawer" aria-hidden="true">
        <span>{drawer}</span>
        <i />
      </div>
      <p className="sr-only" role="status">
        {up.length} {found}: {up.map((c) => `${c.title}, ${c.lines.join(", ")}`).join("; ")}.
      </p>
    </div>
  );
}
