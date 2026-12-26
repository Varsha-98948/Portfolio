import { useEffect, useRef, useState, type RefObject } from "react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

/** How much paper one line takes, in pixels, and how many lines a second the head can do. */
const LINE = 46;
const FASTEST = 4.5;
/** The head stops this many times on its way across. */
const STOPS = 26;

interface PrinterProps {
  /** The sheet. Its parts carry data-part with their name. */
  paper: RefObject<HTMLElement | null>;
  /** Counts the downloads. Each one feeds out a slip. */
  copies: number;
  /** Set while the PDF is showing. The button then brings the printed sheet back. */
  onBack?: () => void;
}

/**
 * The printer stands at the bottom of the window and the page scrolls out of it. The scrolling is the browser's own.
 * This only moves the head, the wheels and the lamp along with it.
 */
export function Printer({ paper, copies, onBack }: PrinterProps) {
  const still = useReducedMotionPref();
  const box = useRef<HTMLDivElement>(null);
  const [next, setNext] = useState("");

  /** The first part that begins on or below the screen and isn't all there yet. */
  const upcoming = () => {
    const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 24;
    const slot = box.current!.querySelector(".printer")!.getBoundingClientRect().top;
    return [...(paper.current?.querySelectorAll<HTMLElement>("[data-part]") ?? [])].find((p) => {
      const { top, bottom } = p.getBoundingClientRect();
      return top > line && bottom > slot;
    });
  };

  useEffect(() => {
    const el = box.current!;
    let frame = 0, last = 0, lastY = window.scrollY, line = 1, wheel = 0, moved = 0;
    const end = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    const place = () => {
      const lap = line % 2;
      el.style.setProperty("--head", String(Math.round((lap < 1 ? lap : 2 - lap) * STOPS) / STOPS));
      el.style.setProperty("--tooth", String(((Math.floor(wheel) % 4) + 4) % 4));
    };
    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const y = window.scrollY, by = y - lastY;
      lastY = y;
      if (by) moved = now;
      wheel += by / 7;
      const printing = now - moved < 140;
      const speed = Math.min(FASTEST, Math.max(1.6, Math.abs(by) / dt / LINE));
      const before = line;
      line += speed * dt;
      // When the paper stops, the head goes on to the right edge and waits there, away from where the lines begin.
      const done = !printing && Math.floor((line + 1) / 2) > Math.floor((before + 1) / 2);
      if (done) line = 1;
      place();
      el.classList.toggle("is-printing", !done);
      if (!done) frame = requestAnimationFrame(tick);
    };
    const run = () => {
      if (frame || still) return;
      last = moved = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const say = () => setNext(end() ? "" : (upcoming()?.dataset.part ?? ""));
    const onScroll = () => {
      say();
      run();
    };
    place();
    say();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", say);
    if (copies || !window.scrollY) run();
    return () => {
      cancelAnimationFrame(frame);
      frame = -1;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", say);
    };
  }, [still, onBack, copies]); // eslint-disable-line react-hooks/exhaustive-deps

  const feed = () => {
    const target = upcoming();
    const top = next && target ? target.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) : 0;
    window.scrollTo({ top, behavior: still ? "instant" : "smooth" });
  };

  return (
    <div ref={box} className="printer-desk">
      <div className="printer" data-solid="">
        <div className="printer-body" aria-hidden="true" />
        <div className="printer-rail" aria-hidden="true">
          <i className="printer-head" />
        </div>
        <i className="printer-knob is-left" aria-hidden="true" />
        <i className="printer-knob is-right" aria-hidden="true" />
        <i className="printer-lamp" aria-hidden="true" />
        <button type="button" className="printer-button" aria-label={onBack ? "Back to the printed sheet" : next ? `Next part: ${next}` : "Top of the sheet"} onClick={onBack ?? feed}>
          <i aria-hidden="true" />
          <span aria-hidden="true">{onBack ? "Back" : next ? "Next" : "Top"}</span>
        </button>
        {copies > 0 && !still && (
          <div className="printer-mouth" key={copies} aria-hidden="true">
            <p>
              One copy,
              <br />
              for you.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
