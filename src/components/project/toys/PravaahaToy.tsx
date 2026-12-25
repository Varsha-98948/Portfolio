import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ToyProps } from "./index";
import { makeTown, STOPS, type Road } from "./pravaaha/plan";
import { createDay, townArt, type Day, type Line, type News } from "./pravaaha/town";
import { steer } from "./stage";
import "./pravaaha/pravaaha.css";

export const hint = "Press a road to close it, or a van to break it down";
export const means = "The deliveries are planned again around it.";
export const load = () => townArt(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

const ACROSS = ["Hill Road", "Mill Road", "Market Road", "Station Road"];
const DOWN = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th"];
const VANS = ["red", "gold", "blue"] as const;
const WHY = { room: "no room left", road: "no open road", van: "no van left" };

const roadName = ({ a, b }: Road, cols: number) => {
  const [r, c] = [Math.floor(a / cols), a % cols];
  return b === a + 1 ? `${ACROSS[r]} between ${DOWN[c]} and ${DOWN[c + 1]} Street` : `${DOWN[c]} Street between ${ACROSS[r]} and ${ACROSS[r + 1]}`;
};
const tell = (l: Line, upset: boolean) =>
  l.done ? "Delivered" : l.why ? `Can't be served, ${WHY[l.why]}` : !upset ? `On the ${l.colour} van` : l.colour === l.first ? `Kept, ${l.colour} van` : `Moved to the ${l.colour} van`;

/** A day of deliveries in a toy town. Close a road or stop a van, and what is left of the day is planned again. */
export default function PravaahaToy({ still, dark }: ToyProps) {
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
    <div ref={root} className={`town ${phone ? "is-phone" : ""}`}>
      {phone !== null && <Table key={String(phone)} phone={phone} still={still} dark={dark} />}
    </div>
  );
}

function Table({ phone, still, dark }: { phone: boolean; still: boolean; dark: boolean }) {
  const town = useMemo(() => makeTown(phone), [phone]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const roads = useRef<(HTMLElement | null)[]>([]);
  const vans = useRef<(HTMLElement | null)[]>([]);
  const day = useRef<Day | null>(null);
  const night = useRef(dark);
  const [news, setNews] = useState<News | null>(null);
  const [shut, setShut] = useState<Record<number, boolean>>({});
  const [broken, setBroken] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setShut({});
    setBroken({});
    day.current = createDay({ canvas: canvas.current!, town, phone, roads: roads.current, vans: vans.current, onNews: setNews, still, dark: night.current });
    return () => day.current?.stop();
  }, [town, phone, still]);
  useEffect(() => {
    night.current = dark;
    day.current?.setDark(dark);
  }, [dark]);

  const again = () => {
    setShut({});
    setBroken({});
    day.current?.again();
  };
  const lines = news?.lines ?? STOPS[phone ? "phone" : "wide"].map((node): Line => ({ node, colour: null, first: null, done: false }));
  const upset = news?.upset ?? false;
  const count = (f: (l: Line) => boolean) => lines.filter(f).length;

  return (
    <>
      <div className="town-map" role="group" aria-label="The town. Arrow keys move from road to road." onKeyDown={(e) => steer(e.nativeEvent, e.currentTarget, "[data-road]")}>
        <canvas ref={canvas} aria-hidden="true" />
        {town.roads.map((r, i) => (
          <button
            key={`${r.a}-${r.b}`}
            ref={(el) => void (roads.current[i] = el)}
            type="button"
            data-road
            tabIndex={i ? -1 : 0}
            aria-pressed={Boolean(shut[i])}
            aria-label={`Close ${roadName(r, town.cols)}`}
            onClick={() => setShut((s) => ({ ...s, [i]: day.current!.shut(i) }))}
            onPointerEnter={(e) => e.pointerType === "mouse" && day.current?.hint(i)}
            onPointerLeave={() => day.current?.hint(null)}
          />
        ))}
        {VANS.map((v, i) => (
          <button
            key={v}
            ref={(el) => void (vans.current[i] = el)}
            type="button"
            className="town-van"
            aria-pressed={Boolean(broken[i])}
            aria-label={`Break down the ${v} van`}
            onClick={() => setBroken((s) => ({ ...s, [i]: day.current!.breakVan(i) }))}
          />
        ))}
      </div>
      <div className="town-paper">
        <ol>
          {lines.map((l, i) => (
            <li key={l.node} data-van={l.colour ?? "none"} data-done={l.done || undefined} data-moved={(upset && !l.done && l.colour !== l.first) || undefined}>
              <span>{tell(l, upset)}</span>
              <b aria-hidden="true">{i + 1}</b>
            </li>
          ))}
        </ol>
        <button type="button" data-shown={upset || news?.over || undefined} tabIndex={upset || news?.over ? 0 : -1} onClick={again}>
          Start the day again
        </button>
        <p className="sr-only" aria-live="polite">
          {upset && `New plan. ${count((l) => !l.done && l.colour !== null && l.colour === l.first)} kept, ${count((l) => !l.done && l.colour !== null && l.colour !== l.first)} moved, ${count((l) => Boolean(l.why))} can't be served.`}
        </p>
      </div>
    </>
  );
}
