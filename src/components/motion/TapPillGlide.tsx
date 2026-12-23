import { useRef, type KeyboardEvent } from "react";
import { motion } from "motion/react";

export interface PillOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface TapPillGlideProps<T extends string> {
  options: PillOption<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  ariaLabel: string;
  className?: string;
}

/** A single choice shown as pills. Arrow keys move the choice, as in any radio group. */
export function TapPillGlide<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  className = "",
}: TapPillGlideProps<T>) {
  const root = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: KeyboardEvent) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    e.stopPropagation();
    const at = options.findIndex((o) => o.id === value);
    const next = (at + dir + options.length) % options.length;
    onChange(options[next].id);
    root.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };

  return (
    <div ref={root} className={`pills ${className}`} role="radiogroup" aria-label={ariaLabel} onKeyDown={onKeyDown}>
      {options.map((opt) => {
        const on = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className={`pill ${on ? "is-on" : ""}`}
            onClick={(e) => {
              onChange(opt.id);
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
            }}
          >
            {on && (
              <motion.span
                layoutId={layoutId}
                className="pill-glide"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span>
              {opt.label}
              {opt.count !== undefined && <small>{opt.count}</small>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
