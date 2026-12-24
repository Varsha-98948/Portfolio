import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Maximize2, X } from "lucide-react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

export interface LightboxItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  meta?: string;
  text?: ReactNode;
  width?: number;
  height?: number;
}

interface LightboxProps {
  items: LightboxItem[];
  /** null keeps it closed. */
  index: number | null;
  onIndex: (next: number) => void;
  onClose: () => void;
  noun: string;
}

/** Full-size viewing with arrows, swipe and Escape. Images are never cropped, and a tap moves in closer. */
export function Lightbox(props: LightboxProps) {
  const open = props.index !== null && Boolean(props.items[props.index]);
  return createPortal(<AnimatePresence>{open && <Viewer {...props} index={props.index!} />}</AnimatePresence>, document.body);
}

function Viewer({ items, index, onIndex, onClose, noun }: LightboxProps & { index: number }) {
  const reduced = useReducedMotionPref();
  const box = useRef<HTMLDivElement>(null);
  const way = useRef(1);
  const item = items[index];
  const many = items.length > 1;
  const stage = useRef<HTMLDivElement>(null);
  const swiped = useRef(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => setZoomed(false), [index]);

  /** Moves in on the spot that was tapped, and back out on the next tap. */
  const zoom = (e: MouseEvent<HTMLImageElement>) => {
    e.stopPropagation();
    if (swiped.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    const img = e.currentTarget;
    setZoomed(!zoomed);
    if (!zoomed)
      requestAnimationFrame(() => {
        const el = stage.current;
        if (el) el.scrollTo(img.offsetWidth * x - el.clientWidth / 2, img.offsetHeight * y - el.clientHeight / 2);
      });
  };

  const step = useCallback(
    (dir: number) => {
      if (!many) return;
      way.current = dir;
      onIndex((index + dir + items.length) % items.length);
    },
    [index, items.length, many, onIndex]
  );

  // The page behind can't be focused, read or scrolled while this is open.
  useEffect(() => {
    const app = document.getElementById("root");
    const from = document.activeElement as HTMLElement | null;
    const { overflow } = document.documentElement.style;
    app?.setAttribute("inert", "");
    document.documentElement.style.overflow = "hidden";
    box.current?.focus({ preventScroll: true });
    return () => {
      app?.removeAttribute("inert");
      document.documentElement.style.overflow = overflow;
      // After browsing, the slide that opened this may be at the back of the deck.
      const front = from?.classList.contains("deck-slide") ? from.closest(".deck")?.querySelector<HTMLElement>(".is-current") : null;
      (front ?? from)?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  // Have the neighbours ready before they're asked for.
  useEffect(() => {
    if (!many) return;
    [1, -1].forEach((d) => (new Image().src = items[(index + d + items.length) % items.length].src));
  }, [index, items, many]);

  return (
    <motion.div
      className="lightbox"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.01 : 0.22 }}
      onClick={onClose}
    >
      <div
        ref={box}
        className="lightbox-box"
        role="dialog"
        aria-modal="true"
        aria-label={`${item.title}, ${noun} ${index + 1} of ${items.length}`}
        tabIndex={-1}
      >
        <div ref={stage} className={`lightbox-stage ${zoomed ? "is-zoomed" : ""}`}>
          <AnimatePresence mode="popLayout" initial={false} custom={way.current}>
            <motion.img
              key={item.id}
              src={item.src}
              alt={item.alt}
              width={item.width}
              height={item.height}
              draggable={false}
              onClick={zoom}
              onPointerDown={() => (swiped.current = false)}
              onDragStart={() => (swiped.current = true)}
              drag={many && !reduced && !zoomed ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.6}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 60 || Math.abs(info.velocity.x) > 500) step(info.offset.x < 0 ? 1 : -1);
              }}
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: way.current * 90 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 32, opacity: { duration: 0.16 } }}
            />
          </AnimatePresence>
        </div>
        <div className="lightbox-foot" onClick={(e) => e.stopPropagation()}>
          <div className="lightbox-text" aria-live="polite">
            <h2>{item.title}</h2>
            {item.meta && <p>{item.meta}</p>}
            {item.text && <p className="lightbox-more">{item.text}</p>}
          </div>
          <div className="lightbox-keys">
            {many && (
              <>
                <span>
                  {index + 1} of {items.length}
                </span>
                <button type="button" className="icon-btn" aria-label={`Previous ${noun}`} onClick={() => step(-1)}>
                  <ArrowLeft size={19} aria-hidden="true" />
                </button>
                <button type="button" className="icon-btn" aria-label={`Next ${noun}`} onClick={() => step(1)}>
                  <ArrowRight size={19} aria-hidden="true" />
                </button>
              </>
            )}
            <a className="icon-btn" href={item.src} target="_blank" rel="noreferrer" aria-label="Open the full-size image in a new tab">
              <Maximize2 size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
        <button type="button" className="icon-btn lightbox-close" aria-label="Close" onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );
}
