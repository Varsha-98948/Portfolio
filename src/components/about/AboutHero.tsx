import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SITE } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { VenomButton } from "../motion/VenomButton";
import { Pen, Penned } from "../Pen";

/** The question every project starts with, written on the wall behind Varsha. */
export function AboutHero() {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotionPref();
  const { scrollYProgress } = useScroll({ target: root, offset: ["start start", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : 90]);

  return (
    <section ref={root} className="me" aria-labelledby="me-title">
      <motion.div className="me-photo" style={{ y: photoY }}>
        <img
          src="/assets/images/web/profile/varsha-wall.webp"
          alt="Varsha standing in front of a plain wall, smiling, in a navy, sand and mustard sweater"
          width={1280}
          height={960}
          fetchPriority="high"
          draggable={false}
        />
      </motion.div>
      <div className="wrap me-grid">
        <div className="me-say">
          <h1 id="me-title">
            Every product starts with a <Penned delay={0.5}>question:</Penned> who needs this, and why?
          </h1>
          <p>
            I'm Varsha Jairam, a computer engineering student who builds products where technology, design and user
            experience actually come together. Product-first engineering, that's the through line.
          </p>
          <div className="me-do">
            <VenomButton to="/work">
              See the work <ArrowRight size={18} className="nudge" aria-hidden="true" />
            </VenomButton>
            <Link to="/resume" className="link">
              <span className="sweep is-on">View resume</span>
            </Link>
          </div>
        </div>
      </div>
      <ul className="me-notes hand" aria-label="Notes on the photo">
        <li>
          that's me
          <Pen kind="curl" delay={0.8} />
        </li>
        <li>
          UI lover
          <Pen kind="left" delay={1.2} />
        </li>
        <li>
          ships fast
          <Pen kind="left" delay={1.6} />
        </li>
        <li>{SITE.location.split(", ").slice(0, 2).join(", ")}</li>
      </ul>
    </section>
  );
}
