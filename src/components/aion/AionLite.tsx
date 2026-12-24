import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { useLocation } from "react-router-dom";
import { AION_EVENT } from "../../lib/aion/events";
import { AionFace } from "./AionFace";

const load = () => import("./AionPanel");
const AionPanel = lazy(() => load().then((m) => ({ default: m.AionPanel })));

/** Pages that open with a scene the button would cover. */
const SCENES = ["/", "/about"];

/**
 * True while the button would be in the way: when the footer already shows Aion,
 * and on small screens while scrolling down. In the gallery, scrolling turns the
 * spiral, so there the button stays.
 */
function useAway() {
  const { pathname } = useLocation();
  const [away, setAway] = useState(() => SCENES.includes(pathname));
  useEffect(() => {
    setAway(SCENES.includes(pathname));
    const small = window.matchMedia("(max-width: 860px)");
    const footer = document.querySelector(".footer-aion");
    let last = window.scrollY;
    let down = false;
    let atFooter = false;
    let atTop = false;
    const tell = () => setAway(atFooter || atTop || (down && small.matches && pathname !== "/work"));
    const seen = new IntersectionObserver(([entry]) => {
      atFooter = entry.isIntersecting;
      tell();
    });
    if (footer) seen.observe(footer);
    // The first scene of Home and About needs the corner the button sits in. "Half" is the middle of the screen.
    const half = new IntersectionObserver(
      ([entry]) => {
        atTop = entry.isIntersecting;
        tell();
      },
      { rootMargin: "-50% 0px 0px 0px" }
    );
    const look = () => {
      const scene = document.querySelector(".hero, .slats");
      if (scene) half.observe(scene);
      return !!scene;
    };
    // A page can arrive after its address has changed.
    const wait = new MutationObserver(() => look() && wait.disconnect());
    if (SCENES.includes(pathname) && !look()) wait.observe(document.body, { childList: true, subtree: true });
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 12) return;
      down = y > last && y > 120;
      last = y;
      tell();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      seen.disconnect();
      half.disconnect();
      wait.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);
  return away;
}

/** Only this button ships with the page. The conversation loads when someone wants one. */
export function AionLite() {
  const [open, setOpen] = useState(false);
  const away = useAway();
  const [question, setQuestion] = useState<{ text: string; at: number } | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const { detail } = e as CustomEvent<string | undefined>;
      opener.current = document.activeElement as HTMLElement | null;
      if (detail) setQuestion({ text: detail, at: Date.now() });
      setOpen(true);
    };
    window.addEventListener(AION_EVENT, onOpen);
    return () => window.removeEventListener(AION_EVENT, onOpen);
  }, []);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    setQuestion(null);
    if (!returnFocus) return;
    const back = opener.current;
    window.setTimeout(() => (back?.isConnected && back !== document.body ? back : launcher.current)?.focus({ preventScroll: true }), 30);
  }, []);

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className={`aion-launch ${open ? "is-open" : ""} ${away ? "is-away" : ""}`}
        aria-expanded={open}
        aria-label={open ? "Close Aion Lite" : "Ask Aion Lite about Varsha"}
        onPointerEnter={() => void load()}
        onFocus={() => void load()}
        onClick={() => {
          opener.current = launcher.current;
          if (open) close();
          else setOpen(true);
        }}
      >
        <span className="aion-launch-text" aria-hidden="true">
          Ask Aion Lite
        </span>
        <AionFace size={46} />
      </button>
      <Suspense fallback={null}>
        <AnimatePresence>{open && <AionPanel key="aion" onClose={close} question={question} />}</AnimatePresence>
      </Suspense>
    </>
  );
}
