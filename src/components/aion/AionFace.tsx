import { useId } from "react";

/** Aion's original mascot: pale, round, with one leaf and a slow orbit. */
export function AionFace({ size = 40, className = "" }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="18 6 124 136" width={size} height={size} className={`aion-face ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="35%" cy="28%" r="75%">
          <stop stopColor="#fff" />
          <stop offset=".45" stopColor="#f1f1fb" />
          <stop offset="1" stopColor="#a8a8e0" />
        </radialGradient>
      </defs>
      <g className="aion-leaf">
        <path d="M80 52Q80 34 88 23" fill="none" stroke="#a9a9da" strokeWidth="4" strokeLinecap="round" />
        <path d="M88 23q8-11 10 0-4 8-10 4" fill="#8fa3ee" stroke="#8fa3ee" strokeWidth="3" strokeLinejoin="round" />
      </g>
      <circle cx="80" cy="88" r="48" fill={`url(#${id})`} />
      <ellipse cx="62" cy="63" rx="20" ry="13" fill="#fff" opacity=".4" transform="rotate(-25 62 63)" />
      <g className="aion-eyes">
        <ellipse cx="62" cy="82" rx="10" ry="13" fill="#17172e" />
        <ellipse cx="98" cy="82" rx="10" ry="13" fill="#17172e" />
        <circle cx="59" cy="78" r="4" fill="#fff" />
        <circle cx="95" cy="78" r="4" fill="#fff" />
      </g>
      {/* Other faces, shown by data-mood in aion.css. */}
      <g className="aion-shut" fill="none" stroke="#17172e" strokeWidth="5" strokeLinecap="round">
        <path d="M52 84q10 8 20 0M88 84q10 8 20 0" />
      </g>
      <g className="aion-dizzy" fill="none" stroke="#17172e" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M54 74l15 8-15 8M106 74l-15 8 15 8" />
      </g>
      <ellipse cx="50" cy="98" rx="9" ry="5" fill="#8aa4ff" opacity=".3" />
      <ellipse cx="110" cy="98" rx="9" ry="5" fill="#8aa4ff" opacity=".3" />
      <ellipse className="aion-oh" cx="80" cy="110" rx="6" ry="7.5" fill="#4a4a5e" />
      <path className="aion-smile" d="M74 106q6 4 12 0" fill="none" stroke="#4a4a5e" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
