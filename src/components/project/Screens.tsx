import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Expand } from "lucide-react";
import type { Project, ProjectScreen } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { Lightbox, type LightboxItem } from "../gallery/Lightbox";
import { SkeletonImage } from "../motion/SkeletonImage";
import { TapPillGlide } from "../motion/TapPillGlide";

/**
 * A guided look at the project. Browser apps get one big window and a list that
 * says what each screen is for; phone apps get their screens side by side.
 */
export function Screens({ project }: { project: Project }) {
  const { gallery, portrait } = project;
  const [open, setOpen] = useState<number | null>(null);
  const items = useMemo<LightboxItem[]>(
    () =>
      gallery.map((s) => ({
        id: s.src,
        src: s.src,
        alt: `${project.name}: ${s.label}`,
        title: s.label,
        meta: s.group ? `${project.name}, ${s.group.toLowerCase()}` : project.name,
        text: s.note,
      })),
    [gallery, project.name]
  );
  if (!gallery.length) return null;

  return (
    <section className={`tour ${portrait ? "is-tall" : ""}`} aria-labelledby="screens-title">
      <div className="wrap">
        {portrait ? <Shelf project={project} onOpen={setOpen} /> : <Tour project={project} onOpen={setOpen} />}
      </div>
      <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} noun="screen" />
    </section>
  );
}

function Head({ project, children }: { project: Project; children?: ReactNode }) {
  return (
    <div className="tour-head">
      <h2 id="screens-title" className="h-lg">
        {project.tourTitle ?? "A look around"}
      </h2>
      {children}
      {project.galleryNote && <p>{project.galleryNote}</p>}
    </div>
  );
}

/** The cover has just shown one of these screens, so the tour opens on a different one. */
const opener = ({ cover, gallery, image, tourStart }: Project) =>
  tourStart ?? (cover === "browser" ? Math.max(0, gallery.findIndex((s) => s.src !== image)) : 0);

/** One window, one list. The list is the caption, so nothing has to be guessed. */
function Tour({ project, onOpen }: { project: Project; onOpen: (index: number) => void }) {
  const { gallery } = project;
  const [[at, dir], setAt] = useState(() => [opener(project), 1]);
  const list = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const reduced = useReducedMotionPref();
  const screen = gallery[at];
  const count = gallery.length;

  const go = (to: number, focus = false) => {
    const next = (to + count) % count;
    setAt([next, to > at ? 1 : -1]);
    const tab = list.current?.children[next] as HTMLElement | undefined;
    if (focus) tab?.focus({ preventScroll: true });
    // On a phone the list is a row that scrolls sideways.
    if (tab && list.current) list.current.scrollTo({ left: tab.offsetLeft - 20, behavior: reduced ? "instant" : "smooth" });
  };

  // Have the neighbours ready before they are asked for.
  useEffect(() => {
    [at + 1, at - 1].forEach((i) => {
      new Image().src = gallery[(i + count) % count].src;
    });
  }, [at, count, gallery]);

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: count - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to, true);
  };
  const onPointerUp = (e: PointerEvent) => {
    const p = press.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - p.y) * 1.2) {
      p.moved = true;
      go(at + (dx < 0 ? 1 : -1));
    }
    // The click that ends a swipe must not also open the picture.
    window.setTimeout(() => (press.current = null), 0);
  };

  return (
    <>
      <Head project={project} />
      <div className="tour-grid">
        <div ref={list} className="tour-list" role="tablist" aria-label={`${project.name} screens`} aria-orientation="vertical" onKeyDown={onKeyDown}>
          {gallery.map((s, i) => (
            <button
              key={s.src}
              type="button"
              role="tab"
              id={`tour-tab-${i}`}
              aria-selected={i === at}
              aria-controls="tour-panel"
              tabIndex={i === at ? 0 : -1}
              onClick={() => go(i)}
            >
              <strong>{s.label}</strong>
              <span className="tour-fold">
                <span>{s.note}</span>
              </span>
            </button>
          ))}
        </div>
        <div id="tour-panel" className="tour-stage" role="tabpanel" aria-labelledby={`tour-tab-${at}`}>
          <button
            type="button"
            className="tour-window"
            aria-label={`Enlarge: ${screen.label}`}
            onPointerDown={(e) => e.button === 0 && (press.current = { x: e.clientX, y: e.clientY, moved: false })}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (press.current = null)}
            onClick={() => !press.current?.moved && onOpen(at)}
          >
            <span className="frame-bar" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="tour-view" style={{ aspectRatio: project.screenRatio ?? "1600 / 722" }}>
              <AnimatePresence initial={false} custom={dir}>
                <motion.span
                  key={screen.src}
                  custom={dir}
                  variants={{
                    from: (d: number) => (reduced ? { opacity: 0 } : { x: `${d * 100}%` }),
                    here: { x: 0, opacity: 1 },
                    gone: (d: number) => (reduced ? { opacity: 0 } : { x: `${d * -28}%`, opacity: 0.4 }),
                  }}
                  initial="from"
                  animate="here"
                  exit="gone"
                  transition={{ duration: reduced ? 0.15 : 0.52, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <SkeletonImage src={screen.src} alt={`${screen.label}. ${screen.note ?? ""}`} loading="eager" draggable={false} />
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="tour-zoom" aria-hidden="true">
              <Expand size={17} />
            </span>
          </button>
          <div className="tour-foot">
            <p aria-live="polite">{screen.note}</p>
            <button type="button" className="icon-btn" aria-label="Previous screen" onClick={() => go(at - 1)}>
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" className="icon-btn" aria-label="Next screen" onClick={() => go(at + 1)}>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/** Phones in a row, one row for each kind of person using the app. */
function Shelf({ project, onOpen }: { project: Project; onOpen: (index: number) => void }) {
  const { gallery } = project;
  const groups = useMemo(() => [...new Set(gallery.map((s) => s.group).filter(Boolean))] as string[], [gallery]);
  const [group, setGroup] = useState(groups[0]);
  const reduced = useReducedMotionPref();
  const shown = gallery.map((s, i) => [s, i] as [ProjectScreen, number]).filter(([s]) => s.group === group);

  return (
    <>
      <Head project={project}>
        {groups.length > 1 && (
          <TapPillGlide options={groups.map((id) => ({ id, label: id }))} value={group} onChange={setGroup} layoutId="shelf-group" ariaLabel="Whose screens to show" />
        )}
      </Head>
      <ul key={group} className={`shelf ${project.framed ? "is-framed" : ""} ${shown.length < 4 ? "is-few" : ""}`} style={{ ["--n" as string]: shown.length }}>
        {shown.map(([s, i], n) => (
          <motion.li
            key={s.src}
            initial={reduced ? false : { opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 210, damping: 26, delay: n * 0.06 }}
          >
            <button type="button" aria-label={`Enlarge: ${s.label}`} onClick={() => onOpen(i)}>
              <SkeletonImage src={s.src} alt="" draggable={false} />
            </button>
            <h3>{s.label}</h3>
            <p>{s.note}</p>
          </motion.li>
        ))}
      </ul>
    </>
  );
}
