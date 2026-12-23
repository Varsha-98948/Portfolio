import { useRef, useState, type CSSProperties } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { getProject, SITE } from "../../data/portfolio";
import { useCoarsePointer, useReducedMotionPref } from "../../hooks/useCapabilities";
import { Magnetic } from "../motion/Magnetic";
import { VenomButton } from "../motion/VenomButton";
import { Pen, type Stroke } from "../Pen";
import { FeelRight } from "./FeelRight";
import { Knit } from "./Knit";

interface Print {
  slug: string;
  src: string;
  note: string;
  stroke: Stroke;
  /** How close it is: further things move less. */
  near: number;
  ratio: string;
}

/** Real captures, with a word from the maker on each. */
const PRINTS: Print[] = [
  { slug: "lunaops", src: "/assets/images/web/lunaops/rover-view.webp", note: "a rover, on the moon", stroke: "curl", near: 0.5, ratio: "1024 / 560" },
  { slug: "braviaboost", src: "/assets/images/web/braviaboost/03-four-app-dock.webp", note: "yes, an actual TV", stroke: "down", near: 0.7, ratio: "16 / 9" },
  { slug: "greengrid", src: "/assets/images/web/greengrid/01_Index.webp", note: "practice that turns into commits", stroke: "right", near: 1.5, ratio: "16 / 10" },
  { slug: "gallimart", src: "/assets/images/web/gallimart/07_Buyer_Inventory.webp", note: "shops within 7\u00a0km", stroke: "left", near: 1.8, ratio: "9 / 18.6" },
];

function PrintCard({ print, x, y, scroll }: { print: Print; x: MotionValue<number>; y: MotionValue<number>; scroll: MotionValue<number> }) {
  const project = getProject(print.slug)!;
  const dx = useTransform(x, (v) => v * -16 * print.near);
  const dy = useTransform([y, scroll], ([v, s]: number[]) => v * -10 * print.near - s * 130 * print.near);
  return (
    <motion.div className={`print print-${print.slug}`} style={{ x: dx, y: dy }}>
      <Link to={`/work/${print.slug}`} aria-label={`${project.name}: ${print.note}`}>
        <img src={print.src} alt="" style={{ aspectRatio: print.ratio } as CSSProperties} draggable={false} />
        <span className="hand">{print.note}</span>
      </Link>
    </motion.div>
  );
}

/**
 * Varsha, the things Varsha made, and the sentence that explains both. The
 * colour behind the photo is the sweater, blown up until you can see the rib.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotionPref();
  const coarse = useCoarsePointer();
  const [touched, setTouched] = useState(false);
  const { scrollYProgress } = useScroll({ target: root, offset: ["start start", "end start"] });
  const scroll = useTransform(scrollYProgress, (p) => (reduced || coarse ? 0 : p));

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 70, damping: 18 });
  const y = useSpring(my, { stiffness: 70, damping: 18 });
  const knitX = useTransform(x, (v) => v * 9);
  const photoX = useTransform(x, (v) => v * -10);
  const photoY = useTransform(scroll, [0, 1], [0, 60]);

  return (
    <section
      ref={root}
      className="hero"
      aria-labelledby="hero-title"
      onPointerMove={(e) => {
        if (reduced || coarse) return;
        mx.set((e.clientX / window.innerWidth) * 2 - 1);
        my.set((e.clientY / window.innerHeight) * 2 - 1);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <div className="wrap hero-grid">
        <div className="hero-say">
          <p className="hand hero-hi">
            Hi, I'm Varsha. <Pen kind="burst" delay={0.2} on />
          </p>
          <h1 id="hero-title">
            <span>Building is exciting. </span>
            <span>
              Making it feel <FeelRight onTouched={() => setTouched(true)} />{" "}
            </span>
            <span>is my favorite part.</span>
          </h1>
          {!coarse && !reduced && (
            <p className={`hand hero-nudge ${touched ? "is-done" : ""}`} aria-hidden="true">
              <Pen kind="curl" delay={2.6} on />
              <span>{touched ? "see? it goes back" : "go on, pull a letter"}</span>
            </p>
          )}
          <p className="hero-lead">
            I'm a computer engineering student in {SITE.location.split(",")[0]}, a software developer and a product and
            UI/UX enthusiast. Web, Android, AI and, once, a television: I like turning ideas into software people enjoy
            using.
          </p>
          <div className="hero-actions">
            <Magnetic>
              <VenomButton to="/work">
                Explore the work <ArrowRight size={18} className="nudge" aria-hidden="true" />
              </VenomButton>
            </Magnetic>
            <Link to="/about" className="link">
              <span className="sweep is-on">My story</span>
            </Link>
          </div>
        </div>

        <div className="hero-stage">
          <motion.div className="hero-knit" style={{ x: knitX }}>
            <Knit />
          </motion.div>
          {PRINTS.slice(0, 2).map((p) => (
            <PrintCard key={p.slug} print={p} x={x} y={y} scroll={scroll} />
          ))}
          <motion.img
            className="hero-photo"
            style={{ x: photoX, y: photoY }}
            src="/assets/images/web/profile/varsha-cut.webp"
            alt="Varsha, smiling, in a sweater knitted in navy, sand and mustard"
            width={504}
            height={850}
            fetchPriority="high"
            draggable={false}
          />
          <p className="hand hero-me" aria-hidden="true">
            that's me
            <Pen kind="curl" delay={0.9} on />
          </p>
          {PRINTS.slice(2).map((p) => (
            <PrintCard key={p.slug} print={p} x={x} y={y} scroll={scroll} />
          ))}
        </div>
      </div>
    </section>
  );
}
