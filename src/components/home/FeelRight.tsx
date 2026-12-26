import { motion } from "motion/react";
import { useCoarsePointer, useReducedMotionPref } from "../../hooks/useCapabilities";

/** How far each letter turns while it is being pulled. */
const TURN = [-15, 12, -9, 13, 21];

/** "right": the letters can be pulled out of place, and they always go back. */
export function FeelRight() {
  const still = useReducedMotionPref();
  const coarse = useCoarsePointer();
  const word = "right";

  return (
    <span className="right">
      <span className="sr-only">{word}</span>
      <span className="right-letters" aria-hidden="true">
        {word.split("").map((letter, i) => (
          <motion.span
            key={word + i}
            initial={false}
            drag={!coarse && !still}
            dragSnapToOrigin
            dragMomentum={false}
            dragTransition={{ bounceStiffness: 420, bounceDamping: 17 }}
            whileDrag={{ rotate: TURN[i], zIndex: 5 }}
            transition={{ type: "spring", stiffness: 380, damping: 15 }}
          >
            {letter}
          </motion.span>
        ))}
      </span>
    </span>
  );
}
