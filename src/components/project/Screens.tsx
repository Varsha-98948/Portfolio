import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Project, ProjectScreen } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { Lightbox, type LightboxItem } from "../gallery/Lightbox";
import { SkeletonImage } from "../motion/SkeletonImage";
import { TapPillGlide } from "../motion/TapPillGlide";
import { TOYS } from "./toys";

/** The project's screens as pictures in the room. Browser apps hang in a frame, phones stand on a ledge. */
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
    <section className="wrap prints" aria-labelledby="screens-title">
      {portrait ? <Phones project={project} onOpen={setOpen} /> : <Frame project={project} onOpen={setOpen} />}
      <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} noun="screen" />
    </section>
  );
}

/** A project without a toy has its first screen as its cover, so the frame opens on another one. */
const opener = ({ slug, cover, gallery, image, tourStart }: Project) =>
  tourStart ?? (cover === "browser" && !TOYS[slug] ? Math.max(0, gallery.findIndex((s) => s.src !== image)) : 0);

/** One picture in the frame, the rest on the ledge under it. */
function Frame({ project, onOpen }: { project: Project; onOpen: (index: number) => void }) {
  const { gallery } = project;
  const count = gallery.length;
  const [[at, dir], setAt] = useState(() => [opener(project), 1]);
  const ledge = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const reduced = useReducedMotionPref();
  const screen = gallery[at];

  const go = (to: number, focus = false) => {
    const next = (to + count) % count;
    setAt([next, to > at ? 1 : -1]);
    const tab = ledge.current?.children[next] as HTMLElement | undefined;
    if (focus) tab?.focus({ preventScroll: true });
    // On a phone the ledge is longer than the screen.
    if (tab) ledge.current!.scrollTo({ left: tab.offsetLeft - 20, behavior: reduced ? "instant" : "smooth" });
  };

  // Have the neighbours ready before they are asked for.
  useEffect(() => {
    [at + 1, at - 1].forEach((i) => {
      new Image().src = gallery[(i + count) % count].src;
    });
  }, [at, count, gallery]);

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: count - 1 }[e.key];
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
      <div className="prints-grid">
        <div id="print" className="print" role="tabpanel" aria-labelledby={`print-tab-${at}`}>
          <i className="print-lamp" aria-hidden="true" />
          <button
            type="button"
            className="print-frame"
            aria-label={`Enlarge: ${screen.label}`}
            onPointerDown={(e) => e.button === 0 && (press.current = { x: e.clientX, y: e.clientY, moved: false })}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (press.current = null)}
            onClick={() => !press.current?.moved && onOpen(at)}
          >
            <span className="print-view" style={{ aspectRatio: project.screenRatio ?? "1600 / 722" }}>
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
                  <SkeletonImage src={screen.src} alt={`${screen.label}. ${screen.note ?? ""}`} draggable={false} />
                </motion.span>
              </AnimatePresence>
            </span>
          </button>
        </div>
        <div className="prints-say">
          <h2 id="screens-title" className="h-lg">
            {project.tourTitle ?? "A look around"}
          </h2>
          <p aria-live="polite">{screen.note}</p>
          {project.galleryNote && <small>{project.galleryNote}</small>}
        </div>
      </div>
      <div className="ledge">
        <div ref={ledge} className="ledge-prints" role="tablist" aria-label={`${project.name} screens`} onKeyDown={onKeyDown}>
          {gallery.map((s, i) => (
            <button
              key={s.src}
              type="button"
              role="tab"
              id={`print-tab-${i}`}
              aria-selected={i === at}
              aria-controls="print"
              tabIndex={i === at ? 0 : -1}
              onClick={() => go(i)}
            >
              <img src={s.src} alt="" loading="lazy" decoding="async" draggable={false} style={{ aspectRatio: project.screenRatio ?? "1600 / 722" }} />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/** Phones in a row, one row for each kind of person using the app. */
function Phones({ project, onOpen }: { project: Project; onOpen: (index: number) => void }) {
  const { gallery } = project;
  const groups = useMemo(() => [...new Set(gallery.map((s) => s.group).filter(Boolean))] as string[], [gallery]);
  const [group, setGroup] = useState(groups[0]);
  const reduced = useReducedMotionPref();
  const shown = gallery.map((s, i) => [s, i] as [ProjectScreen, number]).filter(([s]) => s.group === group);

  return (
    <>
      <div className="phones-head">
        <h2 id="screens-title" className="h-lg">
          {project.tourTitle ?? "A look around"}
        </h2>
        {groups.length > 1 && (
          <TapPillGlide options={groups.map((id) => ({ id, label: id }))} value={group} onChange={setGroup} layoutId="phones-group" ariaLabel="Whose screens to show" />
        )}
        {project.galleryNote && <p>{project.galleryNote}</p>}
      </div>
      <div className="phones">
        <ul key={group} className={project.framed ? "is-framed" : ""} style={{ ["--n" as string]: shown.length }}>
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
      </div>
    </>
  );
}
