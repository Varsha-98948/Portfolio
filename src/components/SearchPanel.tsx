import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CornerDownLeft, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { openAion } from "../lib/aion/events";
import { searchPortfolio } from "../lib/search";
import { useReducedMotionPref } from "../hooks/useCapabilities";

interface SearchPanelProps {
  open: boolean;
  onClose: () => void;
  anchor: RefObject<HTMLButtonElement | null>;
}

const IDEAS = ["Android", "React", "Three.js", "Internship", "GitHub"];

/** Search Expand: the field grows out of the search button. */
export function SearchPanel({ open, onClose, anchor }: SearchPanelProps) {
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPref();
  const navigate = useNavigate();
  const hits = useMemo(() => searchPortfolio(query), [query]);
  const asked = query.trim();

  useEffect(() => {
    if (!open) {
      setQuery("");
      setAt(0);
      return;
    }
    input.current?.focus();
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !anchor.current?.contains(t)) onClose();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (to: string) => {
    onClose();
    navigate(to);
  };
  const ask = () => {
    onClose();
    openAion(asked);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (hits.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setAt((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length);
    } else if (e.key === "Enter" && asked && e.target === input.current) {
      e.preventDefault();
      if (hits[at]) go(hits[at].to);
      else ask();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panel}
          className="search"
          role="dialog"
          aria-label="Search the portfolio"
          onKeyDown={onKeyDown}
          initial={reduced ? { opacity: 0 } : { opacity: 0, clipPath: "inset(0 0 78% 82% round 28px)" }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, clipPath: "inset(0 0 0% 0% round 22px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, clipPath: "inset(0 0 78% 82% round 28px)" }}
          transition={{ duration: reduced ? 0.1 : 0.34, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <div className="search-row">
            <Search size={20} aria-hidden="true" />
            <input
              ref={input}
              type="text"
              role="combobox"
              aria-expanded={hits.length > 0}
              aria-controls="search-hits"
              aria-activedescendant={hits[at] ? `hit-${at}` : undefined}
              aria-label="Search projects, skills and certificates"
              placeholder="Projects, skills, certificates"
              autoComplete="off"
              maxLength={80}
              enterKeyHint="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setAt(0);
              }}
            />
            <button type="button" className="icon-btn" aria-label="Close search" onClick={onClose}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {!asked && (
            <div className="search-ideas">
              <span>Try</span>
              {IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  className="chip"
                  onClick={() => {
                    setQuery(idea);
                    input.current?.focus();
                  }}
                >
                  {idea}
                </button>
              ))}
            </div>
          )}

          {asked && (
            <ul id="search-hits" role="listbox" aria-label="Results" className="search-hits">
              {hits.map((hit, i) => (
                <li
                  key={hit.id}
                  id={`hit-${i}`}
                  role="option"
                  aria-selected={i === at}
                  className={i === at ? "is-at" : ""}
                  onPointerMove={() => setAt(i)}
                  onClick={() => go(hit.to)}
                >
                  <span>
                    <strong>{hit.title}</strong>
                    <small>{hit.meta}</small>
                  </span>
                  {i === at ? <CornerDownLeft size={16} aria-hidden="true" /> : <em>{hit.kind}</em>}
                </li>
              ))}
            </ul>
          )}
          {asked && !hits.length && (
            <div className="search-none">
              <p>Nothing here matches “{asked.length > 32 ? `${asked.slice(0, 30).trim()}…` : asked}”.</p>
              <button type="button" className="btn btn-line btn-sm" onClick={ask}>
                Ask Aion Lite instead
              </button>
            </div>
          )}
          <p className="sr-only" role="status">
            {asked ? `${hits.length || "No"} result${hits.length === 1 ? "" : "s"}` : ""}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
