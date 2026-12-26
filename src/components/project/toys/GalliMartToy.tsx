import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { createMarket, marketArt, ROLES, SHOP_NAMES, shopsOf, type Market, type News, type Role } from "./gallimart/market";
import { pickUp } from "./hold";
import "./gallimart/gallimart.css";

export const hint = "Press an open shop to order";
export const means = "Only the shops inside your ring can deliver. Drag yourself about and others open.";
export const load = () => marketArt(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

const STEPS: Record<Role, string> = { buyer: "You order", keeper: "The shopkeeper packs it", rider: "A delivery partner brings it" };
const WAYS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
const tell = ({ count, step, shop }: News) =>
  [`${count} ${count === 1 ? "shop" : "shops"} can deliver to you`, `The ${SHOP_NAMES[shop]} is packing it`, "It's on its way", "It's here"][step];

/** You, on a street map with little shops. Order from one, and watch the three kinds of people who use the app do their part. */
export default function GalliMartToy({ still, dark }: ToyProps) {
  const root = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    const look = () => setPhone(el.clientWidth < (window.innerHeight > 500 ? 900 : 700));
    look();
    const grow = new ResizeObserver(look);
    grow.observe(el);
    return () => grow.disconnect();
  }, []);
  return (
    <div ref={root} className={`market ${phone ? "is-phone" : ""}`}>
      {phone !== null && <Street key={String(phone)} phone={phone} still={still} dark={dark} />}
    </div>
  );
}

function Street({ phone, still, dark }: { phone: boolean; still: boolean; dark: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const you = useRef<HTMLButtonElement>(null);
  const km = useRef<HTMLSpanElement>(null);
  const tags = useRef<(HTMLElement | null)[]>([]);
  const stands = useRef({} as Record<Role, HTMLElement>);
  const market = useRef<Market | null>(null);
  const night = useRef(dark);
  const drag = useRef<{ id: number; x: number; y: number; on: boolean } | null>(null);
  const [news, setNews] = useState<News>({ count: 0, step: 0, shop: "fruit" });
  const [open, setOpen] = useState<boolean[]>([]);
  /** Someone pressed a shop that is too far away. */
  const [far, setFar] = useState(false);
  const finger = useRef<ReturnType<typeof pickUp> | null>(null);
  useEffect(() => {
    finger.current = pickUp(canvas.current!.parentElement!);
    return () => finger.current?.end();
  }, []);

  useEffect(() => {
    market.current = createMarket({ canvas: canvas.current!, phone, you: you.current!, km: km.current!, tags: tags.current, stands: { ...stands.current }, onNews: setNews, onOpen: setOpen, still, dark: night.current });
    return () => market.current?.stop();
  }, [phone, still]);
  useEffect(() => {
    night.current = dark;
    market.current?.setDark(dark);
  }, [dark]);

  useEffect(() => {
    if (!far) return;
    const t = window.setTimeout(() => setFar(false), 2600);
    return () => window.clearTimeout(t);
  }, [far]);

  const shops = shopsOf(phone);
  const order = (i: number) => {
    if (market.current?.order(i)) setFar(false);
    else if (!open[i]) {
      market.current?.clear();
      setFar(true);
    }
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || drag.current) return;
    // A finger on you takes you along, whichever way it goes. Anywhere else it may be scrolling.
    const taken = e.pointerType === "touch" && !!market.current?.onYou(e.clientX, e.clientY);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: taken };
    if (taken) {
      finger.current?.take();
      market.current?.hold(true);
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) {
      if (e.pointerType !== "mouse") return;
      const at = market.current?.shopAt(e.clientX, e.clientY) ?? -1;
      market.current?.hot(open[at] ? at : -1);
      e.currentTarget.style.cursor = open[at] ? "pointer" : "";
      return;
    }
    if (d.id !== e.pointerId) return;
    if (!d.on) {
      // A finger may be about to scroll, so it waits to see which way it goes.
      if (Math.abs(e.clientX - d.x) < 8 && (e.pointerType === "touch" || Math.abs(e.clientY - d.y) < 8)) return;
      d.on = true;
      market.current?.hot(-1);
      market.current?.hold(true);
    }
    market.current?.goTo(e.clientX, e.clientY);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    finger.current?.stop();
    if (d.on) market.current?.hold(false);
    else if (e.type === "pointerup") {
      const at = market.current?.shopAt(e.clientX, e.clientY) ?? -1;
      if (at < 0) market.current?.goTo(e.clientX, e.clientY);
      else order(at);
    }
  };
  const key = (e: KeyboardEvent) => {
    const way = WAYS[e.key];
    if (!way) return;
    e.preventDefault();
    market.current?.step(way[0] * 1.2, way[1] * 1.2);
  };

  const words = far ? "That shop is too far away" : tell(news);
  const at = Math.min(news.step, 2);
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="market-map" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => market.current?.hot(-1)} />
      <div className="market-tags">
        {shops.map(([kind, x, y], i) => (
          <button key={`${kind}${x}${y}`} type="button" aria-label={`Order from the ${SHOP_NAMES[kind]}`} tabIndex={open[i] ? 0 : -1} aria-disabled={!open[i]} onClick={() => order(i)} ref={(el) => void (tags.current[i] = el)} />
        ))}
        <span ref={km} className="market-km" aria-hidden="true">
          7 km
        </span>
      </div>
      <button ref={you} type="button" className="market-you" aria-label="You. Arrow keys move you about" onKeyDown={key}>
        You
      </button>
      <div className="market-side">
        <p aria-live="polite">{words}</p>
        <ol>
          {ROLES.map((r, i) => (
            <li key={r} data-now={i === at || undefined}>
              <i ref={(el) => void (el && (stands.current[r] = el))} />
              <span>{STEPS[r]}</span>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
