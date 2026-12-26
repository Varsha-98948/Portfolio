import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useCoarsePointer } from "../hooks/useCapabilities";
import { SLEEP_EVENT } from "../lib/song";
import "./asleep.css";

/** Nobody has moved for this long, or has been in another tab for this long. */
const AFTER = 45000;
const AWAY = 15000;
const STIRS = ["pointermove", "pointerdown", "keydown", "scroll", "wheel", "touchstart"] as const;

/**
 * Left alone, the site falls asleep. The lights go out around Aion, the letters nod off one by one and the
 * pictures sway. Any move wakes it with a start. The resume stays awake, because people read it for longer.
 */
export function Asleep() {
  const { pathname } = useLocation();
  const touch = useCoarsePointer();
  const [on, setOn] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pathname === "/resume") return;
    const root = document.documentElement;
    const title = document.title;
    let asleep = false;
    let timer = 0, left = 0, since = 0;
    const set = (next: boolean) => {
      asleep = next;
      if (next) {
        // The last light in the room is Aion, wherever it sits.
        const r = document.querySelector(".aion-launch")!.getBoundingClientRect();
        box.current!.style.setProperty("--ax", `${r.left + r.width / 2}px`);
        box.current!.style.setProperty("--ay", `${r.top + r.height / 2}px`);
        since = performance.now();
      }
      root.toggleAttribute("data-asleep", next);
      setOn(next);
      window.dispatchEvent(new CustomEvent(SLEEP_EVENT, { detail: next }));
    };
    const busy = () => document.activeElement?.matches("input, textarea") || document.querySelector("[role='dialog'], .is-holding");
    const wait = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => (document.hidden || busy() ? wait() : set(true)), AFTER);
    };
    const stir = () => {
      // The page itself still settles for a moment after someone comes back to it.
      if (asleep && performance.now() - since < 500) return;
      wait();
      if (asleep) set(false);
    };
    const tab = () => {
      if (document.hidden) {
        left = Date.now();
        document.title = "Zzz… come back";
        return;
      }
      document.title = title;
      if (!asleep && left && Date.now() - left > AWAY && !busy()) set(true);
    };
    wait();
    STIRS.forEach((e) => window.addEventListener(e, stir, { passive: true }));
    document.addEventListener("visibilitychange", tab);
    return () => {
      window.clearTimeout(timer);
      if (asleep) set(false);
      STIRS.forEach((e) => window.removeEventListener(e, stir));
      document.removeEventListener("visibilitychange", tab);
    };
  }, [pathname]);

  return (
    <div ref={box} className={`asleep ${on ? "is-on" : ""}`}>
      <span className="asleep-z" aria-hidden="true">
        <i>z</i>
        <i>z</i>
        <i>z</i>
      </span>
      <p role="status">
        {on && (
          <>
            <strong>Shh. This site fell asleep.</strong> <span>{touch ? "Tap" : "Move your mouse"} to wake it up.</span>
          </>
        )}
      </p>
    </div>
  );
}
