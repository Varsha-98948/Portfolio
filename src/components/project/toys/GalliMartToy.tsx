import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ToyProps } from "./index";
import { createMarket, marketArt, ROLES, SHOP_NAMES, shopsOf, type Market, type News, type Role } from "./gallimart/market";
import "./gallimart/gallimart.css";

export const hint = "Drag yourself about";
export const load = () => marketArt(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

const NAMES: Record<Role, string> = { buyer: "Buyer", keeper: "Shopkeeper", rider: "Delivery partner" };
const WAYS: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
const tell = ({ role, count, shop, loaded, done }: News) =>
  role === "buyer"
    ? `${count} ${count === 1 ? "shop" : "shops"} near me`
    : role === "keeper"
      ? `${count} ${count === 1 ? "home" : "homes"} can find my shop`
      : loaded
        ? "Take it to the lit window"
        : `${done ? "Delivered. Next, the" : "Pick up at the"} ${SHOP_NAMES[shop]}`;

/** A street map with little shops, seen by three kinds of people. */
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
  const [role, setRole] = useState<Role>("buyer");
  const [news, setNews] = useState<News>({ role: "buyer", count: 0, shop: "fruit", loaded: false, done: 0 });
  const now = useRef(role);

  useEffect(() => {
    market.current = createMarket({ canvas: canvas.current!, phone, you: you.current!, km: km.current!, tags: tags.current, stands: { ...stands.current }, onNews: setNews, still, dark: night.current });
    market.current.be(now.current);
    return () => market.current?.stop();
  }, [phone, still]);
  useEffect(() => {
    night.current = dark;
    market.current?.setDark(dark);
  }, [dark]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || drag.current) return;
    // A finger may be about to scroll, so it waits to see which way it goes.
    const on = e.pointerType !== "touch";
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!on) return;
    market.current?.hold(true);
    market.current?.goTo(e.clientX, e.clientY);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) < 8) return;
      d.on = true;
      market.current?.hold(true);
    }
    market.current?.goTo(e.clientX, e.clientY);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.on) market.current?.hold(false);
    else if (e.type === "pointerup") market.current?.goTo(e.clientX, e.clientY);
  };
  const key = (e: KeyboardEvent) => {
    const way = WAYS[e.key];
    if (!way) return;
    e.preventDefault();
    market.current?.step(way[0] * 1.2, way[1] * 1.2);
  };

  const words = tell(news);
  return (
    <>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="market-map" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div className="market-tags" aria-hidden="true">
        {shopsOf(phone).map(([kind, x, y], i) => (
          <span key={`${kind}${x}${y}`} ref={(el) => void (tags.current[i] = el)} />
        ))}
        <span ref={km} className="market-km">
          7 km
        </span>
      </div>
      <button ref={you} type="button" className="market-you" aria-label={`Me, the ${NAMES[role].toLowerCase()}. Arrow keys move me about. ${words}.`} onKeyDown={key} />
      <div className="market-side">
        <p aria-live="polite">{words}</p>
        <fieldset>
          <legend className="sr-only">Who am I?</legend>
          {ROLES.map((r) => (
            <label key={r}>
              <input
                type="radio"
                name="market-role"
                checked={role === r}
                onChange={() => {
                  now.current = r;
                  setRole(r);
                  market.current?.be(r);
                }}
              />
              <i ref={(el) => void (el && (stands.current[r] = el))} />
              <span>{NAMES[r]}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </>
  );
}
