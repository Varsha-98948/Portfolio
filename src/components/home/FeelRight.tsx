import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useCoarsePointer, useReducedMotionPref } from "../../hooks/useCapabilities";
import { Pen } from "../Pen";

/** How badly each letter is set before it gets fixed: across, down, turn. */
const OFF = [
  [-7, -12, -15],
  [5, 15, 12],
  [-2, -9, -9],
  [7, 13, 13],
  [12, -14, 21],
];

/**
 * "right", set badly and then put right. The letters can be pulled out of
 * place, and they will always go back.
 */
export function FeelRight({ onTouched }: { onTouched: () => void }) {
  const still = useReducedMotionPref();
  const coarse = useCoarsePointer();
  const [ok, setOk] = useState(still);

  useEffect(() => {
    if (still) return setOk(true);
    const t = window.setTimeout(() => setOk(true), 1250);
    return () => window.clearTimeout(t);
  }, [still]);

  return (
    <span className="right">
      <span className="sr-only">right</span>
      <span className="right-letters" aria-hidden="true">
        {"right".split("").map((letter, i) => (
          <motion.span
            key={i}
            drag={!coarse && !still}
            dragSnapToOrigin
            dragMomentum={false}
            dragTransition={{ bounceStiffness: 420, bounceDamping: 17 }}
            onDragEnd={onTouched}
            whileDrag={{ rotate: OFF[i][2], zIndex: 5 }}
            initial={still ? false : { x: OFF[i][0], y: OFF[i][1], rotate: OFF[i][2] }}
            animate={ok ? { x: 0, y: 0, rotate: 0 } : undefined}
            transition={{ type: "spring", stiffness: 380, damping: 15, delay: ok && !still ? i * 0.09 : 0 }}
          >
            {letter}
          </motion.span>
        ))}
      </span>
      <Pen kind="underline" stretch on={ok} delay={0.75} />
    </span>
  );
}
