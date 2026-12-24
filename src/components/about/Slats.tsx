import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { RefreshCw } from "lucide-react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

const PHOTO = "/assets/images/web/profile/about-photo.webp";
const HELLO = "/assets/images/web/profile/about-hi.webp";
const ALT = "Varsha, smiling, with long dark wavy hair and a navy, sand and mustard sweater";

const COUNT = 14;
const SLATS = Array.from({ length: COUNT }, (_, i) => i);
/** How far each slat is from its neighbour in time when the whole panel turns. */
const WAVE = 52;
/** How long the hello stays before it turns into the photo. */
const HELLO_FOR = 950;
/** How far the whole picture tilts towards the pointer, in degrees. It never comes apart under it. */
const TILT = 5;

/** How much light a face loses when it turns, with the lamp up and to the left. */
const shade = (degrees: number) => {
  const lit = Math.cos(((degrees + 24) * Math.PI) / 180) / Math.cos((24 * Math.PI) / 180);
  return Math.max(0, Math.min(0.7, (1 - lit) * 0.66));
};

/**
 * A panel of slats, like a rotating billboard. It opens on a hello and turns, slat by slat, into Varsha.
 * After that the picture tilts as one piece under the pointer, and a press turns it over.
 */
export function Slats() {
  const still = useReducedMotionPref();
  const [side, setSide] = useState<"photo" | "hello">(still ? "photo" : "hello");
  const stage = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const flip = useRef<(from: number) => void>(() => {});
  const downAt = useRef(0);

  useEffect(() => {
    if (still) {
      setSide("photo");
      return;
    }
    const box = stage.current!;
    const slats = [...row.current!.children].map((el) => {
      const [front, back] = el.querySelectorAll<HTMLElement>("i");
      return { el: el as HTMLElement, front, back };
    });
    /** 0 is the photo and 1 is the hello. */
    const base = SLATS.map(() => 1);
    const due = SLATS.map(() => 0);
    const angle = SLATS.map(() => 180);
    const speed = SLATS.map(() => 0);
    let want = 1;
    let frame = 0;
    let last = 0;
    let seen = false;
    let greeted = false;
    let loaded = false;
    let gone = false;
    let timer = 0;

    const tick = (now: number) => {
      frame = 0;
      const gap = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 0.016;
      last = now;
      let busy = false;
      for (const i of SLATS) {
        if (base[i] !== want) {
          if (now >= due[i]) base[i] = want;
          else busy = true;
        }
        const goal = 180 * base[i];
        for (let step = 0; step < 3; step++) {
          speed[i] += ((goal - angle[i]) * 80 - speed[i] * 12.5) * (gap / 3);
          angle[i] += speed[i] * (gap / 3);
        }
        if (Math.abs(goal - angle[i]) < 0.12 && Math.abs(speed[i]) < 0.8) {
          angle[i] = goal;
          speed[i] = 0;
        } else busy = true;

        const { el, front, back } = slats[i];
        el.style.transform = `translateZ(-4px) rotateY(${angle[i].toFixed(2)}deg)`;
        front.style.opacity = shade(angle[i]).toFixed(3);
        back.style.opacity = shade(angle[i] - 180).toFixed(3);
      }

      // Once every slat lies flat, the whole picture takes over, so no seams show.
      const flat = !busy && angle.every((a) => a === angle[0]) && angle[0] % 180 === 0;
      const rest = flat ? (angle[0] ? "hello" : "photo") : "";
      if (box.dataset.rest !== rest) box.dataset.rest = rest;
      if (busy && seen) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!frame && seen) frame = requestAnimationFrame(tick);
    };

    const turn = (to: number, from: number) => {
      const now = performance.now();
      want = to;
      for (const i of SLATS) due[i] = now + Math.abs(i - from) * WAVE;
      setSide(to ? "hello" : "photo");
      wake();
    };
    const greet = () => {
      if (gone || greeted || !seen || !loaded || timer) return;
      timer = window.setTimeout(() => {
        greeted = true;
        turn(0, 0);
      }, HELLO_FOR);
    };

    flip.current = (from) => {
      if (!loaded) return;
      window.clearTimeout(timer);
      greeted = true;
      turn(want ? 0 : 1, from);
    };

    const watch = new IntersectionObserver(
      (entries) => {
        seen = entries[entries.length - 1].isIntersecting;
        greet();
        wake();
      },
      { threshold: 0.2 }
    );
    watch.observe(box);

    // Nothing turns until the photo has arrived, or the back of the hello would be empty.
    const photo = new Image();
    photo.src = PHOTO;
    photo
      .decode()
      .catch(() => {})
      .then(() => {
        loaded = true;
        greet();
      });

    return () => {
      gone = true;
      flip.current = () => {};
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      watch.disconnect();
    };
  }, [still]);

  const tilt = (x: number, y: number) => {
    stage.current!.style.setProperty("--tilt-x", `${(-y * TILT).toFixed(2)}deg`);
    stage.current!.style.setProperty("--tilt-y", `${(x * TILT).toFixed(2)}deg`);
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    if (still || e.pointerType !== "mouse") return;
    // The frame around the picture doesn't tilt, so the measurement holds still.
    const r = e.currentTarget.getBoundingClientRect();
    tilt(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const press = (e: MouseEvent<HTMLElement>) => {
    if (Math.abs(e.clientX - downAt.current) > 8) return;
    const r = e.currentTarget.getBoundingClientRect();
    flip.current(Math.floor(((e.clientX - r.left) / r.width) * COUNT));
  };

  return (
    <figure className="slats">
      <div
        className="slats-frame"
        onPointerDown={(e) => (downAt.current = e.clientX)}
        onPointerMove={move}
        onPointerLeave={() => tilt(0, 0)}
        onClick={press}
      >
        <div ref={stage} className="slats-stage" data-rest={still ? "photo" : "hello"}>
          <img className="slats-photo" src={PHOTO} alt={ALT} width={688} height={860} fetchPriority="high" draggable={false} />
          {!still && (
            <>
              <img className="slats-hello" src={HELLO} alt="" width={1376} height={1720} draggable={false} />
              <div ref={row} className="slats-row" aria-hidden="true" style={{ "--front": `url(${PHOTO})`, "--back": `url(${HELLO})` } as CSSProperties}>
                {SLATS.map((i) => (
                  <span key={i} className="slat" style={{ "--i": i } as CSSProperties}>
                    <span className="slat-front">
                      <i />
                    </span>
                    <span className="slat-back">
                      <i />
                    </span>
                    <b />
                    <b />
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      {!still && (
        <figcaption>
          <button type="button" className="slats-turn" onClick={() => flip.current(0)}>
            <RefreshCw size={18} aria-hidden="true" />
            <span className="sweep is-on">{side === "photo" ? "Turn me over" : "Turn me back"}</span>
          </button>
        </figcaption>
      )}
    </figure>
  );
}
