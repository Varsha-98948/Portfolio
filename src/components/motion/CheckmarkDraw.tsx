import { motion } from "motion/react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

interface CheckmarkDrawProps {
  size?: number;
  className?: string;
}

export function CheckmarkDraw({ size = 16, className = "" }: CheckmarkDrawProps) {
  const reduced = useReducedMotionPref();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <motion.circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeWidth="1.6"
        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      />
      <motion.path
        d="M8.2 12.4l2.6 2.7 5.2-5.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.32, delay: 0.14, ease: "easeOut" }}
      />
    </svg>
  );
}
