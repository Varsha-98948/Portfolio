/** The sweater's blocks of navy, sand and mustard, ribs and seams included. */
export function Knit() {
  return (
    <svg viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" className="knit-art" aria-hidden="true">
      <defs>
        <pattern id="knit-rib" width="9" height="40" patternUnits="userSpaceOnUse">
          <path d="M1 0v40" stroke="var(--rib)" strokeWidth="2.200" />
          <path d="M5.500 0v40" stroke="#fff" strokeOpacity=".05" strokeWidth="2" />
        </pattern>
      </defs>
      <path d="M150 0C60 150 240 290 168 470 112 610 196 760 120 900H800V0Z" fill="var(--sand)" />
      <path d="M168 470c78-52 178-16 226 92 44 98 52 214 58 338H120c76-140-8-290 48-430Z" fill="var(--navy)" />
      <path d="M596 0c-66 190 88 330 36 520-38 140 34 250-8 380h176V0Z" fill="var(--gold)" />
      <path d="M150 0C60 150 240 290 168 470 112 610 196 760 120 900H800V0Z" fill="url(#knit-rib)" />
      <g fill="none" stroke="var(--navy)" strokeWidth="2.500" strokeDasharray="9 7" strokeLinecap="round" opacity=".55">
        <path d="M608 0c-66 190 88 330 36 520-38 140 34 250-8 380" />
        <path d="M166 0C76 150 256 284 184 448" />
      </g>
    </svg>
  );
}
