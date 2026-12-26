import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { useReducedMotionPref } from "../hooks/useCapabilities";

const WIRES = ["M124 100h44", "M232 100h28V44h34", "M232 100h28v56h34"];

/** When this happens, do that: the whole idea of Triggerly in one diagram. */
export function FlowSketch() {
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const still = useReducedMotionPref();
  return (
    <svg ref={ref} viewBox="0 0 420 200" className="flow" aria-hidden="true">
      <g fill="none" stroke="var(--pa)" strokeWidth="5" strokeLinejoin="round">
        {WIRES.map((d, i) => (
          <motion.path
            key={d}
            d={d}
            initial={still ? false : { pathLength: 0 }}
            animate={seen ? { pathLength: 1 } : undefined}
            transition={{ duration: 0.45, delay: 0.15 + i * 0.3 }}
          />
        ))}
      </g>
      <g fill="currentColor">
        <rect x="14" y="70" width="110" height="60" rx="8" />
        <path d="M200 66l34 34-34 34-34-34Z" />
        <rect x="294" y="16" width="112" height="56" rx="8" />
        <rect x="294" y="128" width="112" height="56" rx="8" />
      </g>
      <g className="flow-text" textAnchor="middle">
        <text x="69" y="106">when</text>
        <text x="200" y="106">if</text>
        <text x="350" y="50">do this</text>
        <text x="350" y="162">and this</text>
      </g>
    </svg>
  );
}
