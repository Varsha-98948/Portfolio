import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { art, onFlight, piece, rock, type Cut } from "./sprite";
import { pickUp } from "./hold";
import "./wanderwave/wanderwave.css";

const SPRITES = "/assets/images/web/toys/wanderwave";
export const hint = "Turn over a postcard, then put it on the map";
export const means = "WanderWave was for reading about places and planning a trip.";
export const load = () =>
  art(["wanderwave-case", "wanderwave-bits"], ["wanderwave-map", ...CARDS.map((c) => `wanderwave-${c.id}`)]);

const TRAY: Cut = [1, 1, 718, 588, 321, 246];
const BITS = {
  hinge: [1, 446, 162, 136, 47, 31],
  handle: [1, 1, 124, 266, 14, 110],
  latch: [165, 446, 91, 125, 10, 28],
  pin: [258, 446, 47, 54, 13, 13],
  punch: [1, 269, 436, 175, 226, 70],
} satisfies Record<string, Cut>;
const Bit = ({ name, at }: { name: keyof typeof BITS; at: string }) => <i className={`trip-bit ${at}`} style={piece(BITS[name], 560)} />;

/** Made-up places on a made-up island. x and y are where the pin goes, on a map of 740 by 540, unless a card is dropped somewhere else. */
const CARDS = [
  { id: "lighthouse", name: "The lighthouse", says: "212 steps, and the whole island below.", x: 104, y: 104, tilt: -5 },
  { id: "viaduct", name: "The viaduct", says: "The slow train crosses it twice a day.", x: 322, y: 62, tilt: 4 },
  { id: "harbour", name: "The harbour", says: "Boats leave at nine. Come early.", x: 618, y: 108, tilt: -4 },
  { id: "dunes", name: "The dunes", says: "No shade for an hour. Take water.", x: 494, y: 322, tilt: 6 },
  { id: "hills", name: "The cold hills", says: "Snow until April. Take a coat.", x: 262, y: 290, tilt: -6 },
];

/** An open suitcase: old postcards in one half, a map in the other. A card is turned over, then pinned where it came from. */
export default function WanderWaveToy({ still }: ToyProps) {
  const root = useRef<HTMLDivElement>(null);
  const ticket = useRef<HTMLButtonElement>(null);
  /** The pinned ones, in the order of the journey. */
  const [trip, setTrip] = useState<string[]>([]);
  const [pile, setPile] = useState(() => CARDS.map((c) => c.id));
  const [spots, setSpots] = useState<Record<string, { x: number; y: number }>>({});
  const [turned, setTurned] = useState(false);
  const [punched, setPunched] = useState(false);
  const later = useRef(0);
  const map = useRef<HTMLDivElement>(null);
  const held = useRef<{ id: number; x: number; y: number; far: boolean; ready: boolean } | null>(null);
  const dragged = useRef(false);
  const finger = useRef<ReturnType<typeof pickUp> | null>(null);
  const place = (id: string) => spots[id] ?? CARDS.find((c) => c.id === id)!;

  useEffect(() => {
    const off = onFlight(root.current!, ".trip-card > span, .trip-ticket", (el, f) => !still && rock(el, Math.max(-9, Math.min(9, f.vx / 90)) || 4));
    finger.current = pickUp(root.current!);
    return () => {
      off();
      finger.current?.end();
      window.clearTimeout(later.current);
    };
  }, [still]);

  /** Moves the focus to a card, or to the ticket when none is left. Both take a moment to be there. */
  const reach = (id?: string) => {
    window.setTimeout(() => (id ? root.current?.querySelector<HTMLElement>(`[data-id="${id}"]`) : ticket.current)?.focus({ preventScroll: true }), 60);
  };
  /** Where a point of the window is on the map, or nothing when it is beside it. */
  const spotOf = (e: { clientX: number; clientY: number }) => {
    const box = map.current!.getBoundingClientRect();
    const [x, y] = [((e.clientX - box.left) / box.width) * 740, ((e.clientY - box.top) / box.height) * 540];
    return x < 0 || x > 740 || y < 0 || y > 540 ? null : { x: Math.max(56, Math.min(684, x)), y: Math.max(24, Math.min(420, y)) };
  };
  const pin = (id: string, spot?: { x: number; y: number }) => {
    if (spot) setSpots({ ...spots, [id]: spot });
    setTrip([...trip, id]);
    setPile(pile.slice(1));
    setTurned(false);
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (e.button || held.current) return;
    const card = e.currentTarget;
    const touch = e.pointerType === "touch";
    held.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false, ready: !touch };
    // A finger that goes up or down at once is scrolling. One that rests picks the card up.
    if (touch)
      finger.current?.start(() => {
        if (!held.current) return;
        held.current.ready = true;
        card.dataset.held = "";
      });
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const h = held.current;
    if (!h || h.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - h.x, e.clientY - h.y];
    if (!h.far) {
      if (Math.hypot(dx, dy) < 7) return;
      // Sideways there is nothing to scroll, so a finger can take it along right away.
      if (!h.ready && Math.abs(dx) < Math.abs(dy)) {
        finger.current?.stop();
        held.current = null;
        return;
      }
      h.far = dragged.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    e.currentTarget.dataset.held = "";
    e.currentTarget.style.translate = `${dx}px ${dy}px`;
  };
  const up = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    const h = held.current;
    if (!h || h.id !== e.pointerId) return;
    held.current = null;
    finger.current?.stop();
    const el = e.currentTarget;
    delete el.dataset.held;
    if (!h.far) return;
    const from = el.style.translate;
    el.style.translate = "";
    if (!still) el.animate([{ translate: from }, { translate: "0px 0px" }], { duration: 560, easing: "cubic-bezier(0.3, 0.1, 0.2, 1)" });
    const spot = spotOf(e);
    if (spot && e.type === "pointerup") pin(id, spot);
  };
  const press = (e: MouseEvent<HTMLButtonElement>, id: string) => {
    // Letting go of a dragged card is not a press.
    if (dragged.current && e.detail) return void (dragged.current = false);
    if (trip.includes(id)) {
      setTrip(trip.filter((t) => t !== id));
      setPile([id, ...pile]);
      const { [id]: _, ...rest } = spots;
      setSpots(rest);
      setTurned(false);
      return;
    }
    if (!turned) return setTurned(true);
    pin(id);
    // With the keyboard the next card is under the finger, not the one that has left.
    if (e.detail === 0) reach(pile[1]);
  };
  const punch = () => {
    if (punched) return;
    setPunched(true);
    later.current = window.setTimeout(
      () => {
        setPunched(false);
        if (document.activeElement === ticket.current) reach(CARDS[0].id);
        setPile(CARDS.map((c) => c.id));
        setTrip([]);
        setSpots({});
      },
      still ? 900 : 1700
    );
  };

  return (
    <div ref={root} className="trip">
      <div className="trip-case">
        <i className="trip-tray" style={piece(TRAY, 820)} />
        <i className="trip-tray is-lid" style={piece(TRAY, 820)} />
        <Bit name="hinge" at="is-hinge-a" />
        <Bit name="hinge" at="is-hinge-b" />
        <Bit name="handle" at="is-handle" />
        <Bit name="latch" at="is-latch-a" />
        <Bit name="latch" at="is-latch-b" />
        <div
          ref={map}
          className="trip-map"
          onClick={(e) => {
            const spot = spotOf(e);
            if (turned && pile.length && spot) pin(pile[0], spot);
          }}
        >
          <img src={`${SPRITES}-map.webp`} alt="" />
          <svg viewBox="0 0 740 540" aria-hidden="true">
            {trip.slice(1).map((id, i) => {
              const a = place(trip[i]), b = place(id);
              const d = `M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + 34} ${b.x} ${b.y}`;
              return (
                <g key={`${trip[i]}${id}`}>
                  <path d={d} pathLength={1} className="is-shade" />
                  <path d={d} pathLength={1} />
                </g>
              );
            })}
          </svg>
        </div>
        <button ref={ticket} type="button" className="trip-ticket" data-punched={punched || undefined} tabIndex={pile.length ? -1 : 0} aria-hidden={pile.length > 0} onClick={punch}>
          <span className="trip-wm">WanderWave</span>
          <span className="trip-stub">2024</span>
          <span className="trip-again">Start again</span>
          <i className="trip-hole" />
          <Bit name="punch" at="is-punch" />
        </button>
        {CARDS.map((c) => {
          const leg = trip.indexOf(c.id);
          const depth = pile.indexOf(c.id);
          const top = depth === 0;
          const back = top && turned;
          const at = place(c.id);
          const spot = { "--px": at.x - 370, "--py": at.y - 270, "--tilt": `${c.tilt}deg`, "--deep": depth, zIndex: leg >= 0 ? 20 + leg : 10 - depth } as CSSProperties;
          return (
            <button
              key={c.id}
              type="button"
              data-id={c.id}
              className="trip-card"
              data-at={leg >= 0 ? "map" : "pile"}
              data-turned={back || undefined}
              style={spot}
              tabIndex={leg >= 0 || top ? 0 : -1}
              aria-hidden={leg < 0 && !top}
              aria-label={leg >= 0 ? `${c.name}, stop ${leg + 1} on the map. Take it back` : back ? `The back of ${c.name.toLowerCase()}: ${c.says} Pin it to the map` : `Postcard of ${c.name.toLowerCase()}. Turn it over`}
              onPointerDown={top ? down : undefined}
              onPointerMove={top ? move : undefined}
              onPointerUp={top ? (e) => up(e, c.id) : undefined}
              onPointerCancel={top ? (e) => up(e, c.id) : undefined}
              onDragStart={(e) => e.preventDefault()}
              onClick={(e) => press(e, c.id)}
            >
              <span>
                <span className="trip-turn">
                  <span className="trip-front">
                    <img src={`${SPRITES}-${c.id}.webp`} alt="" />
                    <b>{c.name}</b>
                  </span>
                  <span className="trip-back">
                    <b>{c.says}</b>
                    <i className="trip-stamp" style={{ backgroundImage: `url(${SPRITES}-${c.id}.webp)` }} />
                    <svg viewBox="0 0 120 60" aria-hidden="true">
                      <circle cx="30" cy="30" r="24" />
                      <circle cx="30" cy="30" r="15" />
                      <path d="M56 18q8-6 16 0t16 0 16 0 16 0M56 30q8-6 16 0t16 0 16 0 16 0M56 42q8-6 16 0t16 0 16 0 16 0" />
                      <text x="30" y="34.5">2024</text>
                    </svg>
                  </span>
                </span>
              </span>
              <i className="trip-pin" style={piece(BITS.pin, 560)} />
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {trip.length > 0 && `${trip.length} of ${CARDS.length} on the map`}
      </p>
    </div>
  );
}
