import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ToyProps } from "./index";
import { knockable } from "./knock";
import "./synczone/synczone.css";

export const hint = "Send a message to the class";
export const means = "Rude words are caught before anyone sees them.";

const LONGEST = 44;
/** What is written on the slip, one after the other. The last one is a poll. */
const LINES = ["Where's the darn lab?", "Heck yes, football at five", "Football after class?"];
const POLL = LINES[2];
/** The app asks a service for this. Here a short list does it, so nothing typed leaves the page. */
const RUDE = /\b(darn|heck|dang|drat|blast|crap\w*|damn\w*|f[u*]ck\w*|sh[i1!]t\w*|b[i1]tch\w*|bastard\w*|a[s$]{2}hole\w*)\b/gi;

interface Note {
  id: number;
  text: string;
  starred: boolean;
  poll: boolean;
}

/** A message goes through the word filter before it reaches the class board. */
export default function SyncZoneToy({ still }: ToyProps) {
  const root = useRef<HTMLDivElement>(null);
  const slip = useRef<HTMLFormElement>(null);
  const machine = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLUListElement>(null);
  const next = useRef(1);
  const alive = useRef(true);
  const [text, setText] = useState(LINES[0]);
  const [notes, setNotes] = useState<Note[]>([{ id: 0, text: "Lab moved to room 4", starred: false, poll: false }]);
  const [vote, setVote] = useState<"Yes" | "No" | null>(null);
  const [work, setWork] = useState<"" | "in" | "clean" | "starred">("");
  const busy = useRef(false);

  useEffect(() => knockable(root.current!, ".chat-note, .chat-machine", still), [still]);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const said = text.trim();
    if (!said || busy.current) return;
    busy.current = true;
    const clean = said.replace(RUDE, (w) => "*".repeat(w.length));
    const note: Note = { id: next.current++, text: clean, starred: clean !== said, poll: said === POLL };
    const paper = slip.current!.querySelector<HTMLElement>(".chat-paper")!;
    const middle = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    if (!still) {
      const a = middle(paper), b = middle(machine.current!);
      await paper
        .animate([{ transform: "none" }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(0.5)` }], { duration: 460, easing: "cubic-bezier(0.6, 0, 0.8, 0.6)", fill: "forwards" })
        .finished.catch(() => {});
      if (!alive.current) return;
      setWork("in");
      await new Promise((r) => setTimeout(r, 520));
      if (!alive.current) return;
    }
    setWork(note.starred ? "starred" : "clean");
    if (note.poll) setVote(null);
    setNotes((all) => [...all.filter((n) => !note.poll || !n.poll), note].slice(-3));
    setText(LINES[note.id % LINES.length]);
    paper.getAnimations().forEach((x) => x.cancel());
    if (!still) {
      paper.animate([{ opacity: 0, transform: "translateY(30px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "ease-out" });
      requestAnimationFrame(() => {
        const el = board.current?.querySelector<HTMLElement>(`[data-id="${note.id}"]`);
        if (!el) return;
        const a = middle(machine.current!), b = middle(el);
        el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(0.5)` }, { transform: "scale(1.06)", offset: 0.8 }, { transform: "none" }], { duration: 640, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" });
      });
    }
    busy.current = false;
  };

  const last = notes[notes.length - 1];
  return (
    <div ref={root} className="chat">
      <form ref={slip} className="chat-slip" onSubmit={send}>
        <div className="chat-paper">
          <label htmlFor="chat-text">My message</label>
          <input id="chat-text" value={text} maxLength={LONGEST} autoComplete="off" onChange={(e) => setText(e.target.value)} />
        </div>
        <button type="submit" className="chat-send" disabled={!text.trim()}>
          Send
        </button>
      </form>
      <div ref={machine} className="chat-machine" data-work={work || undefined} aria-hidden="true">
        <i className="chat-slot is-in" />
        <i className="chat-slot is-out" />
        <b>
          Word <br />
          filter
        </b>
        <span className="chat-lamps">
          <i />
          <i />
        </span>
      </div>
      <div className="chat-board">
        <p>Class chat</p>
        <ul ref={board}>
          {notes.map((n) => (
            <li key={n.id} data-mine={n.id > 0 || undefined}>
              <div className="chat-note" data-id={n.id}>
                <span>{n.text}</span>
                {n.poll && (
                  <span className="chat-poll" role="group" aria-label={n.text}>
                    {(["Yes", "No"] as const).map((v) => (
                      <button key={v} type="button" aria-pressed={vote === v} onClick={() => setVote(v)}>
                        {v}
                      </button>
                    ))}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="sr-only" role="status">
        {last.id > 0 ? `On the board: ${last.text}${last.starred ? ". The filter starred a word." : ""}` : ""}
      </p>
    </div>
  );
}
