import type { CSSProperties } from "react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useReducedMotionPref } from "../../hooks/useCapabilities";

const FROM = 2022;
const TO = 2028;
const at = (year: number, month = 1) => ((year + (month - 1) / 12 - FROM) / (TO - FROM)) * 100;

/** Dates match EDUCATION and EXPERIENCE in the portfolio data. */
const BARS = [
  { lane: 0, start: at(2022, 7), end: at(2025, 7), title: "Diploma in Computer Engineering", meta: "Y. B. Patil Polytechnic, 93.33%", when: "2022 – 2025", kind: "study" },
  { lane: 0, start: at(2025, 7), end: 100, title: "B.E. Computer Engineering", meta: "PCCOE&R, 9.14 CGPA", when: "2025 – Present", kind: "study open" },
  { lane: 1, start: at(2024, 1), end: at(2024, 3), title: "Artificial Intelligence Intern | Academor", meta: "Outstanding performance award", when: "January 2024 – February 2024", kind: "work" },
  { lane: 2, start: at(2024, 6), end: at(2024, 8), title: "Web Development Intern | CodeOpdia Technology", meta: "Six weeks in Pune", when: "June 2024 – July 2024", kind: "work" },
  { lane: 1, start: at(2027, 1), end: 100, title: "Software Intern | BMC Helix", meta: "", when: "January 2027 – Present", kind: "work open now" },
];

const NOTES = [
  { when: "Foundation", title: "Learning through building", body: "From my first Android apps to full-stack web projects, every build has taught me something new about turning ideas into working software." },
  { when: "Approach", title: "Engineering with purpose", body: "I like to understand the problem first, then choose the right tools for something simple, reliable and enjoyable to use." },
  { when: "Now", title: "Building thoughtful products", body: "Good design, useful technology and real user problems, while I explore how AI can make software more helpful." },
  { when: "Next", title: "Growing as a developer", body: "More AI, more scalable systems and better product experiences, one project at a time." },
];

/** Education and experience on one axis, so you can see what overlapped. */
export function Timeline() {
  const reduced = useReducedMotionPref();
  return (
    <section className="spans" aria-labelledby="timeline-title">
      <div className="wrap">
        <div className="spans-head">
          <h2 id="timeline-title" className="h-lg">
            How I started, and where I'm heading
          </h2>
          <Link to="/about#path" className="link">
            <span className="sweep">The longer story</span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="span-chart">
          <div className="span-years" aria-hidden="true">
            {Array.from({ length: TO - FROM }, (_, i) => (
              <span key={i}>{FROM + i}</span>
            ))}
          </div>
          <ul>
            {BARS.map((bar, i) => (
              <li
                key={bar.title}
                className={bar.kind}
                style={{ "--l": `${bar.start}%`, "--w": `${bar.end - bar.start}%`, "--lane": bar.lane } as CSSProperties}
              >
                <motion.i
                  aria-hidden="true"
                  initial={reduced ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 0.8, delay: i * 0.09, ease: [0.2, 0.8, 0.2, 1] }}
                />
                <div>
                  <strong>{bar.title}</strong>
                  <span>{bar.when}</span>
                  {bar.meta && <span>{bar.meta}</span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <ul className="span-notes">
          {NOTES.map((n) => (
            <li key={n.when}>
              <span className="hand">{n.when.toLowerCase()}</span>
              <h3>{n.title}</h3>
              <p>{n.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
