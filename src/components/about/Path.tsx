import { useRef, type ReactNode } from "react";
import { motion, useInView, useScroll, useSpring } from "motion/react";
import { EDUCATION, EXPERIENCE, LEADERSHIP } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { RoleAt } from "../RoleAt";

function Mark({ when, title, children }: { when: string; title: ReactNode; children?: ReactNode }) {
  const ref = useRef<HTMLLIElement>(null);
  const reached = useInView(ref, { margin: "1000000px 0px -46% 0px" });
  return (
    <li ref={ref} className={reached ? "is-on" : ""}>
      <i aria-hidden="true" />
      <span>{when}</span>
      <h4>{title}</h4>
      {children}
    </li>
  );
}

/** Experience on one side, education on the other, and one line running down between them. */
export function Path() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPref();
  const { scrollYProgress } = useScroll({ target: root, offset: ["start 0.54", "end 0.54"] });
  const level = useSpring(scrollYProgress, { stiffness: 110, damping: 26 });
  return (
    <section id="path" className="path" aria-labelledby="path-title">
      <div className="wrap">
        <h2 id="path-title" className="h-xl">
          Dates, for the record
        </h2>
        <div ref={root} className="path-grid">
          <div className="path-line" aria-hidden="true">
            <motion.i style={{ scaleY: reduced ? 1 : level }} />
          </div>
          <div className="path-side">
            <h3>Experience</h3>
            <ol>
              {EXPERIENCE.map((x) => (
                <Mark key={x.organization} when={x.period} title={<RoleAt item={x} />}>
                  {x.detail && <p>{x.detail}</p>}
                </Mark>
              ))}
            </ol>
          </div>
          <div className="path-side path-study">
            <h3>Education</h3>
            <ol>
              {EDUCATION.map((x) => (
                <Mark key={x.degree} when={x.period} title={x.degree}>
                  <p>{x.institution}</p>
                  <p>
                    <strong>{x.score}</strong> {x.note}
                  </p>
                </Mark>
              ))}
            </ol>
          </div>
        </div>
        <div className="path-lead">
          <h3>Outside the classroom</h3>
          <ul>
            {LEADERSHIP.map((x) => (
              <li key={x.role + x.organization}>
                <strong>{x.role}</strong>
                <span>{x.organization}</span>
                {(x.detail ?? x.period) && <span>{x.detail ?? x.period}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
