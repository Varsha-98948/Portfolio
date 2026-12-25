import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { AionFace } from "../../aion/AionFace";
import type { ToyProps } from "./index";
import { art, onFlight, piece, rock, type Cut } from "./sprite";
import "./aion/aion.css";

export const hint = "Pick a question";
export const means = "Aion looks for the answer in your own notes, and shows you where it found it.";
export const load = () => art(["aion-shelf", "aion-page"]);

const SHELF: Cut = [1, 1, 1028, 194, 456, -1];
const RACK: Cut = [1, 197, 499, 191, 214, 84];
const PAGE: Cut = [1, 1, 341, 452, 151, 201];
const PIN: Cut = [344, 1, 64, 71, 22, 22];

/** Notes made up for this toy, in the order they stand in the rack. Every answer follows from the two pages it names. */
const PAGES = [
  { file: "plants.pdf", says: "Basil hates a cold draught." },
  { file: "packing.md", says: "The tent has no groundsheet." },
  { file: "cupboard.txt", says: "Rice, two onions and a lemon left." },
  { file: "hills.pdf", says: "It rains there most evenings." },
  { file: "recipes.pdf", says: "Lemon rice takes twenty minutes." },
  { file: "diary.txt", says: "Moved the basil to the open window." },
];
const ASK = [
  { ask: "Why is my basil sad?", answer: "It hates a cold draught, and it stands by the open window.", from: [0, 5] },
  { ask: "What can I cook?", answer: "Lemon rice. You have both, and it takes twenty minutes.", from: [2, 4] },
  { ask: "What should I pack?", answer: "Something for the rain, and a groundsheet for the tent.", from: [1, 3] },
];

/** Aion with a rack full of pages. A question brings out the two that answer it, tied to the answer with a thread. */
export default function AionToy({ still }: ToyProps) {
  const root = useRef<HTMLDivElement>(null);
  const me = useRef<HTMLButtonElement>(null);
  const [asked, setAsked] = useState(-1);
  /** The pages are out, so the answer may follow. */
  const [told, setTold] = useState(false);
  const [mood, setMood] = useState("wow");
  const [threads, setThreads] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  const wait = (ms: number, then: () => void) => void timers.current.push(window.setTimeout(then, still ? 0 : ms));

  const ask = (n: number) => {
    if (n === asked) return;
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setTold(false);
    setThreads([]);
    setMood("wow");
    setAsked(n);
    wait(880, () => {
      setTold(true);
      setMood("");
    });
  };

  // One question is asked as the page opens, so it shows at a glance what this is.
  useEffect(() => {
    wait(700, () => ask(0));
    return () => timers.current.forEach(window.clearTimeout);
  }, []);

  useLayoutEffect(() => {
    if (!told) return;
    const el = root.current!;
    const tie = () => {
      const box = el.getBoundingClientRect();
      const at = (one: string) => {
        const r = el.querySelector(one)!.getBoundingClientRect();
        return [r.left - box.left + r.width * 0.34, r.top - box.top + r.height * 0.31];
      };
      setThreads(
        ["a", "b"].map((side) => {
          const [x, y] = at(`[data-side="${side}"] .mind-pin`);
          const [ex, ey] = at(`.mind-pin.is-${side}`);
          return `M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + ex * 2) / 3).toFixed(1)} ${(Math.max(y, ey) + Math.abs(ex - x) * 0.1).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
        })
      );
    };
    // The answer drops in with a small bounce, and the thread goes on once it hangs still.
    const first = window.setTimeout(tie, still ? 0 : 420);
    const grow = new ResizeObserver(tie);
    if (still) grow.observe(el);
    else wait(500, () => grow.observe(el));
    return () => {
      window.clearTimeout(first);
      grow.disconnect();
    };
  }, [told, still]);

  useEffect(() => {
    if (still) return;
    let calm = 0;
    const off = onFlight(root.current!, ".mind-page > span, .mind-me", (el, f) => {
      if (el !== me.current) return void rock(el, Math.max(-12, Math.min(12, f.vx / 70)) || 5);
      setMood("wow");
      window.clearTimeout(calm);
      calm = window.setTimeout(() => setMood(""), 900);
    });
    return () => {
      off();
      window.clearTimeout(calm);
    };
  }, [still]);

  const poke = () => {
    if (still) return;
    me.current!.animate([{ translate: "0 0", scale: "1.08 0.9" }, { translate: "0 -34px", scale: "0.95 1.06", offset: 0.4 }, { translate: "0 0", scale: "1.07 0.92", offset: 0.8 }, { translate: "0 0" }], { duration: 620, easing: "ease-out" });
    root.current!.querySelectorAll(".mind-page:not([data-side]) > span").forEach((el, i) => window.setTimeout(() => rock(el, i % 2 ? 9 : -9), 260 + i * 45));
  };

  const now = ASK[asked];
  return (
    <div ref={root} className="mind" data-told={told || undefined}>
      <div className="mind-asks" role="group" aria-label="Ask Aion">
        {ASK.map((q, i) => (
          <button key={q.ask} type="button" aria-pressed={i === asked} onClick={() => ask(i)}>
            {q.ask}
          </button>
        ))}
      </div>
      <div className="mind-stage">
        <i className="mind-shelf" style={piece(SHELF, 1100)} />
        {PAGES.map((p, i) => {
          const side = now ? ["a", "b"][now.from.indexOf(i)] : undefined;
          return (
            <div key={p.file} className="mind-page" data-side={side} aria-hidden="true" style={{ "--turn": `${(i - 2.5) * 19}deg`, zIndex: side ? 5 : 1 } as CSSProperties}>
              <span>
                <i className="mind-paper" style={piece(PAGE, 480)} />
                <span className="mind-text">
                  <b>{p.file}</b>
                  <i style={{ "--n": 2 + (i % 2) } as CSSProperties} />
                  <mark>{p.says}</mark>
                  <i style={{ "--n": 5 } as CSSProperties} />
                </span>
                <i className="mind-pin" style={piece(PIN, 480)} />
              </span>
            </div>
          );
        })}
        <i className="mind-rack" style={piece(RACK, 1100)} />
        <button ref={me} type="button" className="mind-me" data-mood={mood} aria-label="Aion. Give it a poke" onClick={poke}>
          <AionFace />
        </button>
        <div className="mind-answer">
          <p aria-live="polite">
            {told && now && (
              <>
                {now.answer}
                <span className="sr-only">
                  {" "}
                  From {PAGES[now.from[0]].file}: {PAGES[now.from[0]].says} And {PAGES[now.from[1]].file}: {PAGES[now.from[1]].says}
                </span>
              </>
            )}
          </p>
          <i className="mind-pin is-a" style={piece(PIN, 480)} />
          <i className="mind-pin is-b" style={piece(PIN, 480)} />
        </div>
      </div>
      <svg className="mind-threads" aria-hidden="true">
        {threads.map((d, i) => (
          <g key={`${asked}${i}`}>
            <path d={d} pathLength={1} className="is-shade" />
            <path d={d} pathLength={1} />
          </g>
        ))}
      </svg>
    </div>
  );
}
