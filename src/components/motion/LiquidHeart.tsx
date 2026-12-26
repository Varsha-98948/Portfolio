import { useId } from "react";
import { motion } from "motion/react";
import { useFavorites } from "../../context/FavoritesContext";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

const HEART =
  "M12 20.4s-7-4.55-9.2-8.5C1.15 8.95 2.7 5.2 6.4 4.55c2.15-.38 4.1.62 5.6 2.35 1.5-1.73 3.45-2.73 5.6-2.35 3.7.65 5.25 4.4 3.6 7.35-2.2 3.95-9.2 8.5-9.2 8.5Z";

/** Saves a project on this device. The heart fills like a glass. */
export function LiquidHeart({ slug, name, className = "", labelled }: { slug: string; name: string; className?: string; labelled?: boolean }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const reduced = useReducedMotionPref();
  const clip = useId();
  const on = isFavorite(slug);
  return (
    <motion.button
      type="button"
      className={`${labelled ? "btn btn-line" : "icon-btn"} heart ${on ? "is-on" : ""} ${className}`}
      aria-label={on ? `Remove ${name} from saved projects` : `Save ${name}`}
      aria-pressed={on}
      title={on ? "Saved on this device" : "Save on this device"}
      onClick={() => toggleFavorite(slug)}
      whileTap={reduced ? undefined : { scale: 0.84 }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <clipPath id={clip}>
          <path d={HEART} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <path className="fill" fill="currentColor" d="M-12 5q3-3 6 0t6 0 6 0 6 0 6 0 6 0 6 0V26H-12z" />
        </g>
        <path d={HEART} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      {labelled && <span aria-hidden="true">{on ? "Saved" : "Save"}</span>}
    </motion.button>
  );
}
