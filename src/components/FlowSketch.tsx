import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { useReducedMotionPref } from "../hooks/useCapabilities";

/** When this happens, do that: the whole idea of Triggerly in one drawing. */
export function FlowSketch() {
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const still = useReducedMotionPref();
  return (
    <svg ref={ref} viewBox="0 0 420 200" className="flow" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 68c30-5 62-5 96-2 3 20 3 42 1 66-32 3-64 3-95-1-4-21-4-42-2-63Z" />
        <path d="M206 58c16 14 32 28 47 44-14 16-29 30-45 43-17-13-32-27-46-43 13-16 28-30 44-44Z" />
        <path d="M312 12c30-3 60-3 92 0 2 17 2 34 0 52-31 3-62 3-93-1-1-17-1-34 1-51Z" />
        <path d="M314 134c30-3 60-3 91 0 2 18 1 36-1 54-30 3-60 2-90-1-2-17-2-35 0-53Z" />
        {["M116 100c14-2 26-2 42 1", "M236 82c18-22 40-36 72-42", "M238 122c20 20 40 32 72 38"].map((d, i) => (
          <motion.path
            key={d}
            d={d}
            stroke="var(--pa)"
            strokeWidth="5"
            initial={still ? false : { pathLength: 0 }}
            animate={seen ? { pathLength: 1 } : undefined}
            transition={{ duration: 0.5, delay: 0.2 + i * 0.4 }}
          />
        ))}
      </g>
      <g fill="currentColor" className="flow-text" textAnchor="middle">
        <text x="64" y="107">when</text>
        <text x="207" y="109">if</text>
        <text x="358" y="46">do this</text>
        <text x="360" y="169">and this</text>
      </g>
    </svg>
  );
}
