import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { CERTIFICATES, CERTIFICATE_CATEGORIES, type CertificateCategory } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { DepthCarousel, loops } from "../gallery/DepthCarousel";
import { Lightbox, type LightboxItem } from "../gallery/Lightbox";
import { SkeletonImage } from "../motion/SkeletonImage";
import { TapPillGlide } from "../motion/TapPillGlide";

type Filter = "all" | CertificateCategory;

const FILTERS: Array<{ id: Filter; label: string; count: number }> = [
  { id: "all", label: "All", count: CERTIFICATES.length },
  ...CERTIFICATE_CATEGORIES.map((c) => ({ ...c, count: CERTIFICATES.filter((x) => x.category === c.id).length })),
];

/** The slot every certificate has to fit inside, whole. */
const SLOT = 1.38;

export function Certificates() {
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const reduced = useReducedMotionPref();
  const [filter, setFilter] = useState<Filter>("all");
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState<number | null>(null);

  const shown = useMemo(() => (filter === "all" ? CERTIFICATES : CERTIFICATES.filter((c) => c.category === filter)), [filter]);
  const items = useMemo<LightboxItem[]>(
    () =>
      shown.map((c) => ({
        id: c.id,
        src: c.image,
        alt: `Certificate: ${c.title}, ${c.issuer}`,
        title: c.title,
        meta: `${c.issuer}, ${c.time}`,
        text: c.description,
        width: c.width,
        height: c.height,
      })),
    [shown]
  );
  const cert = shown[at];

  // Search results link straight to one certificate.
  const asked = new URLSearchParams(search).get("certificate");
  const wasAsked = useRef(asked);
  useEffect(() => {
    // Going Back from that link closes it again.
    if (wasAsked.current && !asked) setOpen(null);
    wasAsked.current = asked;
    const i = CERTIFICATES.findIndex((c) => c.id === asked);
    if (i < 0) return;
    setFilter("all");
    setAt(i);
    setOpen(i);
  }, [asked]);

  const close = () => {
    setOpen(null);
    if (!asked) return;
    const params = new URLSearchParams(search);
    params.delete("certificate");
    navigate({ search: params.toString(), hash }, { replace: true, preventScrollReset: true });
  };

  const canStep = (dir: number) => loops(shown.length) || Boolean(shown[at + dir]);
  const step = (dir: number) => canStep(dir) && setAt((at + dir + shown.length) % shown.length);

  return (
    <section id="certificates" className="certs" aria-labelledby="certs-title">
      <div className="wrap certs-head">
        <h2 id="certs-title" className="h-xl">
          The wall of proof
        </h2>
        <p className="lead certs-lead">Internships, competitions, courses and the moments that shaped the craft. Tap any of them to read it properly.</p>
        <TapPillGlide<Filter>
          options={FILTERS}
          value={filter}
          onChange={(f) => {
            setFilter(f);
            setAt(0);
          }}
          layoutId="cert-filter"
          ariaLabel="Filter certificates"
        />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={filter}
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: 70 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: -50 }}
          transition={{ duration: reduced ? 0.01 : 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <DepthCarousel
            items={shown}
            keyOf={(c) => c.id}
            labelOf={(c) => c.title}
            index={at}
            onIndex={setAt}
            onOpen={setOpen}
            label="Certificates"
            first={74}
            next={27}
            turn={48}
            render={(c, _current, near) => {
              const ratio = c.width / c.height;
              return (
                <span className="cert-paper" style={ratio > SLOT ? { width: "100%", aspectRatio: ratio } : { height: "100%", aspectRatio: ratio }}>
                  <SkeletonImage
                    src={c.thumb}
                    srcSet={`${c.thumb} 720w, ${c.image} ${c.width}w`}
                    sizes="(max-width: 860px) 80vw, 600px"
                    alt=""
                    loading={near ? "eager" : "lazy"}
                    draggable={false}
                  />
                </span>
              );
            }}
          />
        </motion.div>
      </AnimatePresence>

      <div className="wrap certs-foot">
        <button type="button" className="icon-btn" aria-label="Previous certificate" aria-disabled={!canStep(-1)} onClick={() => step(-1)}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <div aria-live="polite">
          <h3>{cert.title}</h3>
          <p>
            {cert.issuer}, {cert.time}
          </p>
          <p>{cert.description}</p>
          <button type="button" className="link" onClick={() => setOpen(at)}>
            <Maximize2 size={16} aria-hidden="true" />
            <span className="sweep">View full size</span>
          </button>
        </div>
        <button type="button" className="icon-btn" aria-label="Next certificate" aria-disabled={!canStep(1)} onClick={() => step(1)}>
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>

      <Lightbox
        items={items}
        index={open}
        onIndex={(i) => {
          setOpen(i);
          setAt(i);
        }}
        onClose={close}
        noun="certificate"
      />
    </section>
  );
}
