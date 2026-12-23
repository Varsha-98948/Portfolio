import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { motion, useDragControls, useIsPresent } from "motion/react";
import { ArrowUp, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { AION_STARTERS } from "../../data/aion-knowledge";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { aion } from "../../lib/aion/provider";
import type { AionMessage } from "../../lib/aion/types";
import { HoldToConfirm } from "../motion/HoldToConfirm";
import { AionFace } from "./AionFace";

const STORE = "portfolio-aion-chat";
const MAX = 240;

function restore(): AionMessage[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

const isSheet = () => window.matchMedia("(max-width: 600px)").matches;

interface AionPanelProps {
  onClose: (returnFocus?: boolean) => void;
  question: { text: string; at: number } | null;
}

export function AionPanel({ onClose, question }: AionPanelProps) {
  const reduced = useReducedMotionPref();
  const [sheet, setSheet] = useState(isSheet);
  const [log, setLog] = useState<AionMessage[]>(restore);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const running = useRef<AbortController | null>(null);
  const logRef = useRef(log);
  logRef.current = log;
  const drag = useDragControls();
  const present = useIsPresent();
  const [cleared, setCleared] = useState(false);

  /** For controls that disappear once pressed. Focusing the field on a phone would raise the keyboard. */
  const holdFocus = () => (isSheet() ? panel.current : input.current)?.focus({ preventScroll: true });

  // As a sheet it covers the page, so the page behind it is out of reach.
  useLayoutEffect(() => {
    if (!sheet || !present) return;
    const behind = document.querySelectorAll(".skip-link, .site-header, #main, .site-footer");
    behind.forEach((el) => el.setAttribute("inert", ""));
    return () => behind.forEach((el) => el.removeAttribute("inert"));
  }, [sheet, present]);

  const ask = useCallback(async (raw: string) => {
    const text = raw.trim().slice(0, MAX);
    if (!text || running.current) return;
    const control = new AbortController();
    running.current = control;
    const history = logRef.current;
    const id = (history.at(-1)?.id ?? 0) + 1;
    setLog((l) => [...l, { id, from: "visitor", text }]);
    setDraft("");
    setCleared(false);
    setBusy(true);
    try {
      const reply = await aion.ask(text, history, control.signal);
      setLog((l) => [...l, { id: id + 1, from: "aion", text: reply.text, reply }]);
    } catch {
      if (!control.signal.aborted) setLog((l) => [...l, { id: id + 1, from: "aion", text: "Something went wrong on my side. Please try again." }]);
    } finally {
      if (running.current === control) {
        running.current = null;
        setBusy(false);
      }
    }
  }, []);

  useEffect(
    () => () => {
      running.current?.abort();
      running.current = null;
    },
    []
  );

  useEffect(() => {
    if (question) void ask(question.text);
  }, [question, ask]);

  useEffect(() => {
    // Opening the keyboard uninvited on a phone hides half the panel.
    (isSheet() ? panel.current : input.current)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".lightbox, .search")) onClose();
    };
    const mq = window.matchMedia("(max-width: 600px)");
    const onSize = () => setSheet(mq.matches);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onSize);
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onSize);
    };
  }, [onClose]);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(log.slice(-40)));
    } catch {
      /* Private windows may refuse storage. The chat still works. */
    }
    feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: reduced ? "instant" : "smooth" });
  }, [log, busy, reduced]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  const closed = reduced ? { opacity: 0 } : sheet ? { y: "104%" } : { opacity: 0, scale: 0.72, y: 26 };
  const enter = reduced ? { opacity: 0 } : { opacity: 0, y: 14 };

  return (
    <>
      {sheet && (
        <motion.div className="aion-shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => onClose()} />
      )}
      <motion.div
        ref={panel}
        className="aion-panel"
        role="dialog"
        aria-label="Aion Lite, portfolio assistant"
        aria-modal={sheet || undefined}
        tabIndex={-1}
        initial={closed}
        animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
        exit={{ ...closed, transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
        transition={{ type: "spring", stiffness: 330, damping: 32 }}
        drag={sheet && !reduced ? "y" : false}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.85 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 600) onClose();
        }}
      >
        <header className="aion-top" onPointerDown={(e) => sheet && drag.start(e)}>
          <i className="aion-grip" aria-hidden="true" />
          <AionFace size={42} />
          <div>
            <h2>Aion Lite</h2>
            <p>Answers from this portfolio only</p>
          </div>
          <button type="button" className="icon-btn" aria-label="Close Aion Lite" onPointerDown={(e) => e.stopPropagation()} onClick={() => onClose()}>
            <X size={19} aria-hidden="true" />
          </button>
        </header>

        <div ref={feed} className="aion-feed" tabIndex={log.length ? 0 : -1} role="log" aria-label="Conversation">
          {!log.length && (
            <div className="aion-empty">
              <p>Ask me about Varsha's projects, skills, studies or internships. If it isn't on this site, I'll say so.</p>
              <ul>
                {AION_STARTERS.map((s, i) => (
                  <motion.li key={s} initial={enter} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.08 + i * 0.05 }}>
                    <button
                      type="button"
                      onClick={() => {
                        void ask(s);
                        holdFocus();
                      }}
                    >
                      {s}
                    </button>
                  </motion.li>
                ))}
              </ul>
            </div>
          )}
          {log.map((m) => (
            <motion.div
              key={m.id}
              className={`aion-msg from-${m.from} ${m.reply?.known === false ? "is-unsure" : ""}`}
              initial={enter}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            >
              <span className="sr-only">{m.from === "aion" ? "Aion Lite: " : "You: "}</span>
              <p>{m.text}</p>
              {m.reply?.list?.length ? (
                <ul>
                  {m.reply.list.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              ) : null}
              {m.reply?.links?.length ? (
                <div className="aion-links">
                  {m.reply.links.map((l) => (
                    <Link key={l.to} to={l.to} className="chip" onClick={() => sheet && onClose(false)}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </motion.div>
          ))}
          {busy && (
            <div className="aion-typing">
              <span className="sr-only">Aion Lite is looking that up</span>
              <i />
              <i />
              <i />
            </div>
          )}
        </div>

        <p className="sr-only" role="status">
          {cleared ? "Chat cleared" : ""}
        </p>
        <form className="aion-ask" onSubmit={submit}>
          <input
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about a project or skill"
            aria-label="Your question"
            maxLength={MAX}
            enterKeyHint="send"
            autoComplete="off"
          />
          <button type="submit" className="icon-btn" aria-label="Send" aria-disabled={!draft.trim() || busy}>
            <ArrowUp size={20} aria-hidden="true" />
          </button>
        </form>
        {log.length > 0 && (
          <div className="aion-foot">
            <HoldToConfirm
              label="Hold to clear the chat"
              confirmedLabel="Cleared"
              icon={<Trash2 size={14} aria-hidden="true" />}
              onConfirm={() => {
                running.current?.abort();
                running.current = null;
                setBusy(false);
                setLog([]);
                setCleared(true);
                holdFocus();
              }}
            />
          </div>
        )}
      </motion.div>
    </>
  );
}
