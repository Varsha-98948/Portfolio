import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Project } from "../../data/portfolio";
import { DepthCarousel, loops } from "../gallery/DepthCarousel";
import { Lightbox, type LightboxItem } from "../gallery/Lightbox";
import { SkeletonImage } from "../motion/SkeletonImage";

/** The project's screens: phones stay tall, browser and TV captures stay wide. */
export function Screens({ project }: { project: Project }) {
  const { gallery, portrait } = project;
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const items = useMemo<LightboxItem[]>(
    () =>
      gallery.map((s) => ({
        id: s.src,
        src: s.src,
        alt: `${project.name}: ${s.label}`,
        title: s.label,
        meta: project.name,
      })),
    [gallery, project.name]
  );
  if (!gallery.length) return null;
  const canStep = (dir: number) => loops(gallery.length) || Boolean(gallery[at + dir]);
  const step = (dir: number) => canStep(dir) && setAt((at + dir + gallery.length) % gallery.length);

  return (
    <section className={`screens ${portrait ? "is-tall" : ""}`} aria-labelledby="screens-title">
      <div className="wrap screens-head">
        <h2 id="screens-title" className="h-lg">
          On screen
        </h2>
        {project.galleryNote && <p>{project.galleryNote}</p>}
      </div>
      <DepthCarousel
        items={gallery}
        keyOf={(s) => s.src}
        labelOf={(s) => s.label}
        index={at}
        onIndex={setAt}
        onOpen={setOpen}
        label={`${project.name} screenshots`}
        first={portrait ? 88 : 60}
        next={portrait ? 62 : 16}
        turn={portrait ? 26 : 40}
        render={(s, _current, near) => (
          <SkeletonImage src={s.src} alt="" loading={near ? "eager" : "lazy"} draggable={false} />
        )}
      />
      <div className="wrap screens-foot">
        <button type="button" className="icon-btn" aria-label="Previous screen" aria-disabled={!canStep(-1)} onClick={() => step(-1)}>
          <ArrowLeft size={19} aria-hidden="true" />
        </button>
        <p aria-live="polite">
          <strong>{gallery[at].label}</strong>
          <span>
            {at + 1} of {gallery.length}
          </span>
        </p>
        <button
          type="button"
          className="icon-btn"
          aria-label="Next screen"
          aria-disabled={!canStep(1)}
          onClick={() => step(1)}
        >
          <ArrowRight size={19} aria-hidden="true" />
        </button>
      </div>
      <Lightbox
        items={items}
        index={open}
        onIndex={(i) => {
          setOpen(i);
          setAt(i);
        }}
        onClose={() => setOpen(null)}
        noun="screen"
      />
    </section>
  );
}
