import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Radiation, Thermometer } from "lucide-react";
import type { ToyProps } from "./index";
import { createDrive, luna, type Drive } from "./lunaops/drive";
import "./lunaops/lunaops.css";

export const hint = "Press the ground to send the rover there";
export const means = "It drives there by itself, and climbing costs it power.";
export const load = luna;

const PLACES = [
  { id: "maintenance", name: "Maintenance", done: "Battery charged" },
  { id: "research", name: "Research", done: "Rock sample taken" },
  { id: "inspection", name: "Inspection", done: "Module inspected" },
];

/** A rover on a strip of moon. Slopes tilt it, slow it down and cost it battery. */
export default function LunaOpsToy({ still, dark }: ToyProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rover = useRef<HTMLButtonElement>(null);
  const signs = useRef(new Map<string, HTMLButtonElement>());
  const drive = useRef<Drive | null>(null);
  const night = useRef(dark);
  const [battery, setBattery] = useState(100);
  const [weather, setWeather] = useState([0, 0]);
  const [been, setBeen] = useState<string[]>([]);
  /** The station it is parked at. */
  const [at, setAt] = useState<string | null>(null);

  useEffect(() => {
    drive.current = createDrive({
      canvas: canvas.current!,
      rover: rover.current!,
      signs: signs.current,
      onBattery: setBattery,
      onArrive: (id) => {
        setAt(id);
        if (id) setBeen((b) => (b.includes(id) ? b : [...b, id]));
      },
      onWeather: (heat, rays) => setWeather([heat, rays]),
      still,
      dark: night.current,
    });
    return () => drive.current?.stop();
  }, [still]);
  useEffect(() => {
    night.current = dark;
    drive.current?.setDark(dark);
  }, [dark]);

  // The arrow keys drive from anywhere in the picture, also right after a station was pressed.
  const key = (e: KeyboardEvent, on: boolean) => {
    if (e.key === "Enter" || e.key === " ") return;
    if (drive.current?.key(e.key, on)) e.preventDefault();
  };

  return (
    <div className="luna" onKeyDown={(e) => key(e, true)} onKeyUp={(e) => key(e, false)}>
      <canvas ref={canvas} aria-hidden="true" />
      <button
        ref={rover}
        type="button"
        className="luna-rover"
        aria-label="Rover. Drive it with the left and right arrow keys. Up makes it hop."
        onClick={(e) => e.detail > 0 && drive.current?.hop()}
      />
      {PLACES.map((p) => (
        <button
          key={p.id}
          ref={(el) => void (el ? signs.current.set(p.id, el) : signs.current.delete(p.id))}
          type="button"
          className="luna-sign"
          onClick={() => drive.current?.goTo(p.id)}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {been.includes(p.id) && <Check size={16} aria-hidden="true" />}
          {p.id === at ? p.done : <><span className="luna-to">Drive to</span> {p.name}</>}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      ))}
      <ul className="luna-gauges">
        <li className="luna-battery" style={{ ["--at" as string]: battery / 100 }} data-low={battery < 25 || undefined}>
          <i aria-hidden="true" />
          <span className="sr-only">Battery </span>
          {battery}%
        </li>
        <li>
          <Thermometer size={18} aria-hidden="true" />
          <span className="sr-only">Temperature </span>
          {weather[0]} °C
        </li>
        <li>
          <Radiation size={18} aria-hidden="true" />
          <span className="sr-only">Radiation </span>
          {weather[1]} µSv/h
        </li>
      </ul>
      <p className="sr-only" role="status">
        {PLACES.find((p) => p.id === at)?.done}
      </p>
    </div>
  );
}
