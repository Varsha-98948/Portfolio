import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { ToyProps } from "./index";
import { createDrive, luna, type Drive } from "./lunaops/drive";
import "./lunaops/lunaops.css";

export const hint = "Press where to drive";
export const load = luna;

const PLACES = [
  { id: "maintenance", name: "Maintenance" },
  { id: "research", name: "Research" },
  { id: "inspection", name: "Inspection" },
];

/** A rover on a strip of moon. Slopes tilt it, slow it down and cost it battery. */
export default function LunaOpsToy({ still, dark }: ToyProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rover = useRef<HTMLButtonElement>(null);
  const signs = useRef(new Map<string, HTMLButtonElement>());
  const drive = useRef<Drive | null>(null);
  const night = useRef(dark);
  const [battery, setBattery] = useState(100);
  const [been, setBeen] = useState<string[]>([]);

  useEffect(() => {
    drive.current = createDrive({
      canvas: canvas.current!,
      rover: rover.current!,
      signs: signs.current,
      onBattery: setBattery,
      onArrive: (id) => setBeen((b) => (b.includes(id) ? b : [...b, id])),
      still,
      dark: night.current,
    });
    return () => drive.current?.stop();
  }, [still]);
  useEffect(() => {
    night.current = dark;
    drive.current?.setDark(dark);
  }, [dark]);

  return (
    <div className="luna">
      <canvas ref={canvas} aria-hidden="true" />
      <button
        ref={rover}
        type="button"
        className="luna-rover"
        aria-label="Rover. Drive it with the left and right arrow keys. Up makes it hop."
        onClick={(e) => e.detail > 0 && drive.current?.hop()}
        onKeyDown={(e) => drive.current?.key(e.key, true) && e.preventDefault()}
        onKeyUp={(e) => drive.current?.key(e.key, false) && e.preventDefault()}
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
          <span className="sr-only">Drive to </span>
          {p.name}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      ))}
      <p className="luna-battery" style={{ ["--at" as string]: battery / 100 }} data-low={battery < 25 || undefined}>
        <i aria-hidden="true" />
        <span className="sr-only">Battery </span>
        {battery}%
      </p>
    </div>
  );
}
