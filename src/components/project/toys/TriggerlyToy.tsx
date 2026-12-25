import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ToyProps } from "./index";
import { art, piece } from "./sprite";
import { createMachine, CUTS, JOBS, SHEET, type Machine } from "./triggerly/machine";
import "./triggerly/triggerly.css";

export const hint = "Press one of these to say it just happened";
export const means = "Triggerly notices, does the job by itself and writes down how it went.";
export const load = () => art(["triggerly-parts"]);

interface Run {
  id: number;
  job: number;
  state: "received" | "completed" | "failed";
  why?: string;
}

/** Three small automations: when this happens, do that. Pressing one makes it happen. A ball runs down, the job gets done, and the log says how it went. */
export default function TriggerlyToy({ still, dark }: ToyProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const paper = useRef<HTMLOListElement>(null);
  const printer = useRef<HTMLElement>(null);
  const machine = useRef<Machine | null>(null);
  const night = useRef(dark);
  const count = useRef(0);
  const [log, setLog] = useState<Run[]>([]);

  useEffect(() => {
    machine.current = createMachine({
      canvas: canvas.current!,
      buttons: buttons.current as HTMLElement[],
      still,
      dark: night.current,
      onEnd: (id, why) => setLog((l) => l.map((r) => (r.id === id ? { ...r, state: why ? "failed" : "completed", why } : r))),
    });
    return () => machine.current?.stop();
  }, [still]);
  useEffect(() => {
    night.current = dark;
    machine.current?.setDark(dark);
  }, [dark]);

  const call = (job: number) => {
    const id = ++count.current;
    if (!machine.current?.call(job, id)) return;
    setLog((l) => [...l.slice(-9), { id, job, state: "received" }]);
  };
  // One call comes in by itself, so it is plain what the thing does.
  useEffect(() => {
    const first = window.setTimeout(() => count.current || call(2), 800);
    return () => window.clearTimeout(first);
  }, []);

  // Every new line pushes the paper up out of the printer.
  const last = log[log.length - 1];
  useLayoutEffect(() => {
    // Lines that no longer fit have gone round the back.
    const list = paper.current!;
    const lines = [...list.children].slice(1) as HTMLElement[];
    lines.forEach((li) => (li.hidden = false));
    for (const li of lines) {
      if (list.offsetHeight <= list.parentElement!.clientHeight) break;
      li.hidden = true;
    }
  }, [log]);
  useLayoutEffect(() => {
    if (still || !last) return;
    const line = paper.current!.lastElementChild!.getBoundingClientRect().height;
    paper.current!.animate([{ translate: `0 ${line}px` }, { translate: "0 0" }], { duration: 340, easing: "steps(7)" });
    printer.current!.animate([{ translate: "0 0" }, { translate: "1px -1px" }, { translate: "-1px 0" }, { translate: "0 0" }], { duration: 110, iterations: 3 });
  }, [last?.id, still]);

  const SAYS = { received: "started", completed: "done", failed: "failed" };
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  const words = ({ job, state, why }: Run) => `${cap(JOBS[job].does)}: ${SAYS[state]}${why ? `. ${why}` : ""}`;
  const ended = [...log].reverse().find((r) => r.state !== "received");
  return (
    <div className="chute">
      <canvas ref={canvas} aria-hidden="true" />
      {JOBS.map((j, i) => (
        <button key={j.when} ref={(el) => void (buttons.current[i] = el)} type="button" className="chute-call" aria-label={`When ${j.when}, ${j.does}`} onClick={() => call(i)}>
          <span>
            <small>When</small> {j.when}
          </span>
        </button>
      ))}
      {JOBS.map((j, i) => (
        <p key={j.does} className="chute-does" style={{ left: `var(--x${i})` }} aria-hidden="true">
          {j.does}
        </p>
      ))}
      <div className="chute-paper" role="group" aria-label="Log">
        <ol ref={paper}>
          <li className="chute-title" aria-hidden="true">
            What happened
          </li>
          {log.map((r) => (
            <li key={r.id} data-state={r.state}>
              <b>{cap(JOBS[r.job].does)}</b> <span>{SAYS[r.state]}</span>
              {r.why && <em>{r.why}</em>}
            </li>
          ))}
        </ol>
      </div>
      <i ref={printer} className="chute-printer" style={piece(CUTS.printer, SHEET)} />
      <i className="chute-mouth" style={piece(CUTS.mouth, SHEET)} />
      <p className="sr-only" aria-live="polite">
        {ended && words(ended)}
      </p>
    </div>
  );
}
