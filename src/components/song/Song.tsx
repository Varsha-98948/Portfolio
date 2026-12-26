import { useCallback, useEffect, useRef, useState } from "react";
import { Circle, Play, Square, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useCoarsePointer, useReducedMotionPref } from "../../hooks/useCapabilities";
import { LETTER_EVENT, SLEEP_EVENT, audio } from "../../lib/song";
import { makeBand } from "./sound";
import { sameNote, show, soundAt, type Note } from "./touch";
import { keepTune, lastTune, type Tune } from "./tune";
import "./song.css";

/** A tune can be this long, in seconds. */
const LONGEST = 30;
const KEYS = "asdfghjk";

type Doing = "play" | "record" | "replay";
/** What the page hums in its sleep when nobody has taught it a tune: a note and how many beats it lasts. */
const LULLABY = [[5, 2], [3, 1], [5, 2], [3, 1], [6, 1], [5, 1], [3, 1], [2, 3], [3, 2], [2, 1], [3, 2], [1, 1], [2, 1], [1, 1], [0, 1], [0, 3]];

/** While this is open, whatever the pointer or a finger runs over makes a sound, on every page. */
export default function Song({ onEnd }: { onEnd: () => void }) {
  const { pathname } = useLocation();
  const touch = useCoarsePointer();
  const still = useReducedMotionPref();
  const bar = useRef<HTMLDivElement>(null);
  const [doing, setDoing] = useState<Doing>("play");
  const [tune, setTune] = useState<Tune>(lastTune);
  const [seconds, setSeconds] = useState(0);
  const [played, setPlayed] = useState(false);
  const act = useRef({ hit: (_: Note, _press: boolean) => {}, stop: () => {}, record: () => {}, replay: (_: Tune) => {} });

  useEffect(() => {
    const ctx = audio();
    if (!ctx) return onEnd();
    const band = makeBand(ctx);
    let state: Doing = "play";
    let taken: Tune = [];
    let since = 0;
    let clock = 0;
    let timers: number[] = [];
    const go = (next: Doing) => setDoing((state = next));

    const sound = (n: Note) => {
      band.play(n.voice, n.note, n.pan);
      if (!still) show(n, (i) => window.dispatchEvent(new CustomEvent(LETTER_EVENT, { detail: i })));
    };
    const stop = () => {
      window.clearInterval(clock);
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
      if (state === "record") {
        setTune(taken);
        keepTune(taken);
      }
      go("play");
    };
    act.current = {
      stop,
      hit(n, press) {
        // During a replay a pointer that only passes by stays silent. A press or a key plays along.
        if (state === "replay" && !press) return;
        sound(n);
        setPlayed(true);
        if (state !== "record") return;
        // The tune starts with its first note, not with the silence before it.
        if (!taken.length) since = performance.now();
        taken.push({ t: performance.now() - since, n });
      },
      record() {
        stop();
        taken = [];
        since = performance.now();
        setSeconds(0);
        go("record");
        clock = window.setInterval(() => {
          const s = taken.length ? (performance.now() - since) / 1000 : 0;
          setSeconds(Math.floor(s));
          if (s >= LONGEST) stop();
        }, 200);
      },
      replay(of) {
        stop();
        go("replay");
        timers = of.map(({ t, n }) => window.setTimeout(() => sound(n), t + 120));
        timers.push(window.setTimeout(stop, (of[of.length - 1]?.t ?? 0) + 1100));
      },
    };

    // It introduces itself: a run up the headline, or up the scale when that isn't in sight.
    const first = document.querySelector("#hero-title")?.getBoundingClientRect();
    const heading = !!first && first.bottom > 80;
    for (let i = 0; i < 10; i++)
      timers.push(window.setTimeout(() => sound({ kind: -1, at: heading ? 0 : 999, letter: i, voice: "kalimba", note: i, pan: i / 9 - 0.5 }), 180 + i * 85));

    // Asleep, it hums the visitor's own tune back to itself, slowly and quietly.
    const sleep = (e: Event) => {
      stop();
      band.loud((e as CustomEvent<boolean>).detail ? 0.2 : 0.5, 0.6);
      if (!(e as CustomEvent<boolean>).detail) return;
      const own = lastTune();
      let at = 3000;
      for (let round = 0; round < 3; round++) {
        if (own.length) {
          for (const { t, n } of own) timers.push(window.setTimeout(() => band.play(n.voice, n.note, n.pan), at + t * 2.2));
          at += own[own.length - 1].t * 2.2 + 3500;
        } else
          for (const [note, beats] of LULLABY) {
            timers.push(window.setTimeout(() => band.play("kalimba", note), at));
            at += beats * 620;
          }
      }
    };
    window.addEventListener(SLEEP_EVENT, sleep);

    return () => {
      window.removeEventListener(SLEEP_EVENT, sleep);
      window.clearInterval(clock);
      timers.forEach((t) => window.clearTimeout(t));
      band.close();
      act.current = { hit: () => {}, stop: () => {}, record: () => {}, replay: () => {} };
    };
  }, [still, onEnd]);

  useEffect(() => {
    let last: Note | null = null;
    const at = (x: number, y: number, under: Element | null, press: boolean) => {
      const n = soundAt(x, y, under);
      if (n && (press || !sameNote(n, last))) act.current.hit(n, press);
      last = n;
    };
    const down = (e: PointerEvent) => at(e.clientX, e.clientY, e.target as Element, true);
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        at(e.clientX, e.clientY, document.elementFromPoint(e.clientX, e.clientY), false);
      });
    };
    const slide = (e: TouchEvent) => {
      const f = e.touches[0];
      if (f) at(f.clientX, f.clientY, document.elementFromPoint(f.clientX, f.clientY), false);
    };
    /** What is being played doesn't lead away. The menu, the buttons and a new tab still work. */
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLElement>("main a");
      if (!a || !e.detail || e.ctrlKey || e.metaKey || e.shiftKey || !a.matches(".door, .hung a, .spiral-card")) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onEnd();
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.("input, textarea, [role='dialog']")) return;
      const i = KEYS.indexOf(e.key.toLowerCase());
      if (i < 0 || e.key.length > 1) return;
      act.current.hit({ kind: -1, at: document.querySelector("#hero-title") ? 0 : 999, letter: i, voice: "kalimba", note: i + 2, pan: i / 7 - 0.5 }, true);
    };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("touchmove", slide, { passive: true });
    window.addEventListener("click", click, true);
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("touchmove", slide);
      window.removeEventListener("click", click, true);
      window.removeEventListener("keydown", key);
    };
  }, [onEnd]);

  useEffect(() => bar.current?.focus({ preventScroll: true }), []);

  const again = useCallback(() => act.current.replay(tune), [tune]);
  const recording = doing === "record";
  const has = tune.length > 0;
  return (
    <div ref={bar} className={`song is-${doing}`} role="region" aria-label="Play the page" tabIndex={-1}>
      <p role="status">
        {recording
          ? "Recording. Play something."
          : doing === "replay"
            ? "Your tune."
            : has
              ? "Got your tune."
              : played
                ? pathname === "/" ? "Record a tune. The frames and the door play too." : "Every page has its own sounds."
                : touch ? "Run a finger over the words." : "Run your pointer over the words."}
        {!touch && !played && <span className="sr-only"> The keys A to K play notes too.</span>}
      </p>
      <button type="button" className="song-rec" onClick={() => (recording ? act.current.stop() : act.current.record())}>
        {recording ? <Square size={14} fill="currentColor" aria-hidden="true" /> : <Circle size={14} fill="currentColor" aria-hidden="true" />}
        {recording ? <>Done <span aria-hidden="true">0:{String(seconds).padStart(2, "0")}</span></> : "Record"}
      </button>
      {has && !recording && (
        <button type="button" onClick={again}>
          <Play size={15} fill="currentColor" aria-hidden="true" /> Play it back
        </button>
      )}
      <button type="button" className="song-end" onClick={onEnd}>
        <X size={18} aria-hidden="true" /> Stop playing
      </button>
    </div>
  );
}
