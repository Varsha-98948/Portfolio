import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

interface ToggleSquashProps {
  checked: boolean;
  onChange: (next: boolean, target: HTMLElement) => void;
  label: string;
  hideLabel?: boolean;
  icon?: ReactNode;
  className?: string;
}

/** A switch whose thumb squashes as it lands. */
export function ToggleSquash({ checked, onChange, label, hideLabel, icon, className = "" }: ToggleSquashProps) {
  const reduced = useReducedMotionPref();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={hideLabel ? label : undefined}
      className={`squash ${checked ? "is-on" : ""} ${className}`}
      onClick={(e) => onChange(!checked, e.currentTarget)}
    >
      <span className="squash-track">
        <motion.span
          key={reduced ? "still" : String(checked)}
          className="squash-thumb"
          initial={reduced ? false : { x: checked ? -24 : 24, scaleX: 1.5, scaleY: 0.72 }}
          animate={{ x: 0, scaleX: 1, scaleY: 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 24 }}
        >
          {icon}
        </motion.span>
      </span>
      {!hideLabel && <span>{label}</span>}
    </button>
  );
}
