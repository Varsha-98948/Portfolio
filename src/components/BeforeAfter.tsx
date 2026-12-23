import { useRef, useState, type CSSProperties } from "react";
import { ChevronsLeftRight } from "lucide-react";
import type { ProjectScreen } from "../data/portfolio";

/** Before and After: one slider, usable by drag, touch or arrow keys. */
export function BeforeAfter({ before, after, label }: { before: ProjectScreen; after: ProjectScreen; label: string }) {
  const [at, setAt] = useState(52);
  const root = useRef<HTMLDivElement>(null);
  return (
    <div ref={root} className="ba" style={{ "--at": `${at}%` } as CSSProperties}>
      <img src={after.src} alt={`After: ${after.label}`} loading="lazy" decoding="async" draggable={false} />
      <img className="ba-before" src={before.src} alt={`Before: ${before.label}`} loading="lazy" decoding="async" draggable={false} />
      <span className="ba-tag ba-tag-l" style={{ opacity: at > 26 ? 1 : 0 }}>
        {before.label}
      </span>
      <span className="ba-tag ba-tag-r" style={{ opacity: at < 74 ? 1 : 0 }}>
        {after.label}
      </span>
      <span className="ba-line" aria-hidden="true">
        <i>
          <ChevronsLeftRight size={20} />
        </i>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={at}
        aria-label={label}
        aria-valuetext={`${at}% before, ${100 - at}% after`}
        onChange={(e) => setAt(Number(e.target.value))}
      />
    </div>
  );
}
