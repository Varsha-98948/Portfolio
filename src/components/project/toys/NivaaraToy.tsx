import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { createPanel, MIDDLE, ORDER, panelArt, SIGNS, type Panel, type SignName } from "./nivaara/panel";
import "./nivaara/nivaara.css";

export const hint = "Say what's wrong";
export const means = "Nivaara works out how urgent it is and what to do first.";
export const load = () => panelArt(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

const LEVELS = ["Low", "Moderate", "High", "Emergency"];
/** Made-up examples, one for each level. */
const SYMPTOMS = ["A mild headache", "Three days of fever", "A deep cut", "Chest pain"];
const words = (name: SignName, level: number) =>
  ({ call: "Call 112", care: level === 3 ? "Emergency care" : "Care nearby", notes: "Self-care notes", warning: "Warning signs" })[name];
const ICONS: Record<SignName, string> = {
  call: "M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z",
  care: "M12 1.8a7.4 7.4 0 0 0-7.4 7.4c0 5.5 7.4 13 7.4 13s7.4-7.5 7.4-13A7.4 7.4 0 0 0 12 1.8zM10.7 5.6h2.6v2.3h2.3v2.6h-2.3v2.3h-2.6v-2.3H8.4V7.9h2.3z",
  notes: "M6 2h9l4.5 4.5V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM7.4 8.6v1.9h8.8V8.6zM7.4 12.6v1.9h8.8v-1.9zM7.4 16.6v1.9h5.6v-1.9z",
  warning: "M10.2 3.3a2.1 2.1 0 0 1 3.6 0l8 14.2a2.1 2.1 0 0 1-1.8 3.1H4a2.1 2.1 0 0 1-1.8-3.1zM10.8 8.2l.4 6.2h1.6l.4-6.2zM12 15.9a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z",
};

/** A point on the dial, in units from its middle. 0 degrees is straight up. */
const on = (deg: number, r: number) => `${(Math.sin((deg * Math.PI) / 180) * r).toFixed(4)} ${(-Math.cos((deg * Math.PI) / 180) * r).toFixed(4)}`;

/** Four things that can be wrong, and a dial that turns to how urgent each one is. The signs beside it say what comes first. */
export default function NivaaraToy({ still, dark }: ToyProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const signs = useRef({} as Record<SignName, HTMLElement>);
  const panel = useRef<Panel | null>(null);
  const night = useRef(dark);
  const now = useRef(1);
  const [level, setLevel] = useState(1);
  const hold = useRef<{ id: number; last: number; far: number; x: number; y: number; from: number; on: boolean } | null>(null);

  useEffect(() => {
    panel.current = createPanel({
      canvas: canvas.current!,
      signs: { ...signs.current },
      level: now.current,
      onLevel: (n) => {
        now.current = n;
        setLevel(n);
      },
      still,
      dark: night.current,
    });
    return () => panel.current?.stop();
  }, [still]);
  useEffect(() => {
    night.current = dark;
    panel.current?.setDark(dark);
  }, [dark]);

  const facing = (e: PointerEvent) => {
    const m = panel.current!.middle();
    const box = canvas.current!.getBoundingClientRect();
    return (Math.atan2(e.clientX - box.left - m.x, -(e.clientY - box.top - m.y)) * 180) / Math.PI;
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || hold.current) return;
    hold.current = { id: e.pointerId, last: facing(e), far: 0, x: e.clientX, y: e.clientY, from: level, on: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    const a = facing(e);
    const by = ((a - h.last + 540) % 360) - 180;
    h.last = a;
    h.far += Math.abs(by);
    if (!h.on) {
      // A finger that moves up or down is scrolling, not turning.
      const [dx, dy] = [Math.abs(e.clientX - h.x), Math.abs(e.clientY - h.y)];
      if (e.pointerType === "touch" ? dx < 8 || dx < dy : h.far < 5) return;
      h.on = true;
      panel.current?.grab();
    }
    panel.current?.drag(by);
  };
  const up = (e: PointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    hold.current = null;
    if (h.on) panel.current?.drop();
    if (e.type === "pointercancel") panel.current?.turnTo(h.from);
    else if (!h.on && Math.abs(h.last) < 142) panel.current?.turnTo(MIDDLE.reduce((best, m, i) => (Math.abs(m - h.last) < Math.abs(MIDDLE[best] - h.last) ? i : best), 0));
  };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowRight: level + 1, ArrowUp: level + 1, ArrowLeft: level - 1, ArrowDown: level - 1, Home: 0, End: 3 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to >= 0 && to < 4) panel.current?.turnTo(to);
  };

  const order = [...ORDER[level], ...SIGNS.filter((n) => !ORDER[level].includes(n))];
  return (
    <div className="care-all">
      <div className="care-ask" role="group" aria-label="What's wrong?">
        {SYMPTOMS.map((s, i) => (
          <button key={s} type="button" aria-pressed={i === level} onClick={() => panel.current?.turnTo(i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="care">
        <canvas ref={canvas} aria-hidden="true" />
        <div
          className="care-dial"
          role="slider"
          tabIndex={0}
          aria-label="How urgent"
          aria-valuemin={0}
          aria-valuemax={3}
          aria-valuenow={level}
          aria-valuetext={`${SYMPTOMS[level]}: ${LEVELS[level].toLowerCase()}. First comes ${words(ORDER[level][0], level).toLowerCase()}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={key}
        >
          <svg viewBox="-1.6 -1.6 3.2 3.2" aria-hidden="true">
            {LEVELS.map((name, i) => (
              <g key={name} data-on={i === level || undefined}>
                <path id={`care-${i}`} d={`M${on(MIDDLE[i] - 32, 1.085)}A1.085 1.085 0 0 1 ${on(MIDDLE[i] + 32, 1.085)}`} fill="none" />
                <text>
                  <textPath href={`#care-${i}`} startOffset="50%">
                    {name}
                  </textPath>
                </text>
              </g>
            ))}
          </svg>
        </div>
        <p className="care-says" aria-hidden="true">
          <span key={level}>Do this first</span>
        </p>
        <ol className="care-signs" aria-label={`What comes first when it is ${LEVELS[level].toLowerCase()}`}>
          {order.map((name) => (
            <li
              key={name}
              ref={(el) => void (el && (signs.current[name] = el))}
              className={`care-sign is-${name}`}
              onPointerEnter={(e) => e.pointerType === "mouse" && panel.current?.poke(name, -e.movementX / 14)}
              onPointerDown={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                panel.current?.poke(name, e.clientX < box.left + box.width / 2 ? 1.7 : -1.7);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[name]} fillRule="evenodd" />
              </svg>
              <span>{words(name, level)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
