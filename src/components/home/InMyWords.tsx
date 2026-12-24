import { useRef, type CSSProperties } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

/** Varsha's own words. The parts between stars are the ones that matter most. */
const TEXT =
  "For me, writing code is only one part of the process. I enjoy *understanding the problem,* designing something that *makes sense,* and refining the *small details* that make people want to keep using what I've built.";

const WORDS = TEXT.split("*").flatMap((part, i) =>
  part
    .trim()
    .split(" ")
    .map((word) => ({ word, key: i % 2 === 1 }))
);

/** One paragraph on the same wall as the hero. The light reaches it word by word as it scrolls into view. */
export function InMyWords() {
  const still = useReducedMotionPref();
  const text = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: text, offset: ["start 0.92", "end 0.76"] });
  const light = (at: number) => text.current?.style.setProperty("--lit", (at * (WORDS.length + 3)).toFixed(2));
  useMotionValueEvent(scrollYProgress, "change", light);

  return (
    <section className="words" aria-labelledby="words-title">
      <div className="wrap">
        <h2 id="words-title" className="sr-only">
          How I work
        </h2>
        <p ref={text} className={still ? "" : "is-lighting"}>
          {WORDS.map(({ word, key }, i) => (
            <span key={i}>
              <span className={key ? "is-key" : undefined} style={{ "--n": i } as CSSProperties}>
                {word}
              </span>{" "}
            </span>
          ))}
        </p>
        <Link to="/about" className="link">
          <span className="sweep is-on">More about me</span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
