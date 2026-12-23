import { useRef, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { useReducedMotionPref } from "../hooks/useCapabilities";

/** Pen strokes, drawn by hand rather than from a shape tool. */
const STROKES = {
  underline: { box: "0 0 200 20", paths: ["M3 9c34-5 66-6 98-5 33 1 62 3 95 1", "M22 16c42-4 90-5 140-2"], width: 3.4 },
  circle: { box: "0 0 200 80", paths: ["M118 6C70 1 14 11 6 38c-7 26 46 37 98 35 50-2 93-14 90-39C191 11 138 2 84 9"], width: 3 },
  strike: { box: "0 0 200 20", paths: ["M4 13c50-6 120-8 192-6", "M10 7c60 3 122 5 182 8"], width: 3.4 },
  tick: { box: "0 0 60 60", paths: ["M8 34c6 5 10 10 14 17C29 34 39 18 54 7"], width: 5 },
  curl: { box: "0 0 120 90", paths: ["M6 10c34-7 66 4 63 25-2 16-24 15-23 1 2-19 40-14 58 40", "M88 66c6 4 11 8 17 13 1-8 3-15 7-23"], width: 3.4 },
  down: { box: "0 0 60 100", paths: ["M38 5c-22 20-28 48-14 86", "M8 74c6 5 11 11 17 19 4-9 9-16 17-23"], width: 3.6 },
  right: { box: "0 0 120 50", paths: ["M5 34C34 12 70 9 110 24", "M92 9c6 5 12 9 20 15-9 4-15 9-21 17"], width: 3.6 },
  left: { box: "0 0 120 50", paths: ["M115 34C86 12 50 9 10 24", "M28 9c-6 5-12 9-20 15 9 4 15 9 21 17"], width: 3.6 },
  burst: { box: "0 0 70 60", paths: ["M12 52C9 40 8 30 9 18", "M30 46c3-14 8-26 16-38", "M42 54c7-7 14-12 23-17"], width: 4 },
} as const;

export type Stroke = keyof typeof STROKES;

interface PenProps {
  kind: Stroke;
  className?: string;
  delay?: number;
  /** Stretch to fill the box, for lines under or around words. */
  stretch?: boolean;
  /** Draw when true. Left out, it draws when it scrolls into view. */
  on?: boolean;
}

export function Pen({ kind, className = "", delay = 0, stretch, on }: PenProps) {
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const still = useReducedMotionPref();
  const { box, paths, width } = STROKES[kind];
  const draw = still || (on ?? seen);
  return (
    <svg ref={ref} viewBox={box} preserveAspectRatio={stretch ? "none" : undefined} className={`pen pen-${kind} ${className}`} aria-hidden="true">
      {paths.map((d, i) => (
        <motion.path
          key={d}
          d={d}
          strokeWidth={width}
          initial={still ? false : { pathLength: 0, opacity: 0 }}
          animate={draw ? { pathLength: 1, opacity: 1 } : undefined}
          transition={{ pathLength: { duration: i ? 0.28 : 0.55, delay: delay + i * 0.5, ease: "easeOut" }, opacity: { duration: 0.01, delay: delay + i * 0.5 } }}
        />
      ))}
    </svg>
  );
}

/** Words with a pen mark on them. */
export function Penned({ kind = "underline", delay, on, children }: { kind?: "underline" | "circle" | "strike"; delay?: number; on?: boolean; children: ReactNode }) {
  return (
    <span className="penned">
      {children}
      <Pen kind={kind} stretch delay={delay} on={on} />
    </span>
  );
}
