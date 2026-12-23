import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { CERTIFICATES, EDUCATION, EXPERIENCE } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { SkeletonImage } from "../motion/SkeletonImage";
import { Pen, Penned } from "../Pen";

const cert = (id: string) => CERTIFICATES.find((c) => c.id === id)!;

/** A real certificate, dropped on the page. It opens in the gallery further down. */
function Paper({ id, tilt }: { id: string; tilt: number }) {
  const c = cert(id);
  return (
    <Link to={`/about?certificate=${id}#certificates`} className="paper" style={{ rotate: `${tilt}deg` }} aria-label={`See the certificate: ${c.title}`}>
      <SkeletonImage src={c.thumb} alt="" loading="lazy" style={{ aspectRatio: c.width / c.height }} />
    </Link>
  );
}

const [now, web, ai] = EXPERIENCE;
const [degree, diploma] = EDUCATION;

const CHAPTERS: Array<{ id: string; name: string; line: ReactNode; body: string; note?: string; aside: ReactNode }> = [
  {
    id: "origin",
    name: "The origin",
    line: (
      <>
        It started with a <Penned>diploma</Penned> and a curiosity to understand how things work.
      </>
    ),
    body: "That's where I built my foundation in technology and problem-solving. The curiosity came with me into my B.E. in Computer Engineering, where I started turning ideas into actual projects.",
    note: "where the journey started",
    aside: (
      <dl className="chapter-facts">
        <div>
          <dt>{diploma.score}</dt>
          <dd>
            {diploma.degree}, {diploma.period}
          </dd>
        </div>
        <div>
          <dt>{degree.score.split(" ")[0]}</dt>
          <dd>
            CGPA so far, {degree.degree}, {degree.period}
          </dd>
        </div>
      </dl>
    ),
  },
  {
    id: "question",
    name: "The question",
    line: <>I moved from writing code to building things people can use.</>,
    body: "Development is not just about making something work. I enjoy understanding problems, designing better experiences, and improving the small details that make a product feel complete.",
    aside: (
      <p className="chapter-why hand">
        why?
        <Pen kind="circle" stretch delay={0.3} />
        <small>the question behind every project</small>
      </p>
    ),
  },
  {
    id: "real-world",
    name: "Real world",
    line: <>Internships showed me how real projects come together.</>,
    body: `Web development at ${web.organization.split(" ")[0]} and artificial intelligence at ${ai.organization} taught me how development works beyond classrooms, from following workflows to building and improving projects. The newest one: ${now.role} | ${now.organization}, ${now.period}.`,
    note: "learning beyond textbooks",
    aside: (
      <div className="chapter-papers">
        <Paper id="codeopdia-intern" tilt={-5} />
        <Paper id="outstanding-perf" tilt={4} />
      </div>
    ),
  },
  {
    id: "beyond-code",
    name: "Beyond code",
    line: <>Projects taught me lessons beyond the code.</>,
    body: "Building projects, participating in competitions and being involved in technical events made me better at presenting ideas, collaborating with others and taking ownership.",
    note: "both of these say first place",
    aside: (
      <div className="chapter-papers">
        <Paper id="project-comp-1st" tilt={3} />
        <Paper id="render-day-1st" tilt={-4} />
      </div>
    ),
  },
  {
    id: "craft",
    name: "The craft",
    line: (
      <>
        I like building things that are <Penned>useful</Penned> and <Penned delay={0.5}>enjoyable.</Penned>
      </>
    ),
    body: "Whether it is an Android app, a web platform or an AI experiment, I enjoy exploring new ideas and improving with every project. I care about both how something works and how it feels to use.",
    note: "still building, still learning",
    aside: (
      <ul className="chapter-likes">
        <li>
          <strong>Design</strong> creating thoughtful experiences
        </li>
        <li>
          <strong>Mobile</strong> Android development
        </li>
        <li>
          <strong>AI</strong> exploring new possibilities
        </li>
      </ul>
    ),
  },
];

/** One story, told in five chapters, with a contents list that keeps your place. */
export function Story() {
  const reduced = useReducedMotionPref();
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const parts = [...root.current!.querySelectorAll("article")];
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setAt(parts.indexOf(e.target as HTMLElement))), {
      rootMargin: "-45% 0px -50% 0px",
    });
    parts.forEach((p) => seen.observe(p));
    return () => seen.disconnect();
  }, []);

  return (
    <section id="story" className="story" aria-labelledby="story-title">
      <div className="wrap story-grid">
        <div className="story-side">
          <h2 id="story-title">One story, five chapters</h2>
          <ol>
            {CHAPTERS.map((c, i) => (
              <li key={c.id}>
                <a href={`#${c.id}`} aria-current={i === at ? "true" : undefined} onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(c.id)?.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
                }}>
                  <Pen kind="tick" on={i <= at} />
                  {c.name}
                </a>
              </li>
            ))}
          </ol>
        </div>
        <div ref={root} className="story-run">
          {CHAPTERS.map((c) => (
            <article key={c.id} id={c.id}>
              <motion.div
                initial={reduced ? false : { y: 34 }}
                whileInView={{ y: 0 }}
                viewport={{ once: true, margin: "0px 0px -15% 0px" }}
                transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <h3>{c.line}</h3>
                <p>{c.body}</p>
                {c.note && <p className="hand chapter-note">{c.note}</p>}
              </motion.div>
              <motion.div
                className="chapter-aside"
                initial={reduced ? false : { y: 60, rotate: 7 }}
                whileInView={{ y: 0, rotate: 0 }}
                viewport={{ once: true, margin: "0px 0px -15% 0px" }}
                transition={{ type: "spring", stiffness: 120, damping: 17, delay: 0.1 }}
              >
                {c.aside}
              </motion.div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
