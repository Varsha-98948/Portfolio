import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { BeforeAfter } from "../components/BeforeAfter";
import { AccordionGlide } from "../components/motion/AccordionGlide";
import { LiquidHeart } from "../components/motion/LiquidHeart";
import { Magnetic } from "../components/motion/Magnetic";
import { ProjectCover, projectVars } from "../components/ProjectCover";
import { Exploded } from "../components/project/Exploded";
import { Extension } from "../components/project/Extension";
import { Screens } from "../components/project/Screens";
import { Wordmark } from "../components/Wordmark";
import { Status } from "../components/Status";
import { getProject, PROJECTS, type Project } from "../data/portfolio";
import { useReducedMotionPref } from "../hooks/useCapabilities";
import { useTitle } from "../hooks/useTitle";
import { inSentence } from "../lib/text";
import { NotFoundPage } from "./NotFoundPage";

const List = ({ items }: { items: string[] }) => (
  <ul className="dots">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

export function ProjectDetailPage() {
  const { slug } = useParams();
  const project = getProject(slug);
  return project ? <CaseStudy key={project.slug} project={project} /> : <NotFoundPage what="project" />;
}

function CaseStudy({ project }: { project: Project }) {
  useTitle(project.name);
  const reduced = useReducedMotionPref();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const hero = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const lift = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const tip = useTransform(scrollYProgress, [0, 1], [7, -8]);

  // The header sits on the project's colour until the page scrolls past it.
  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty("--header-ink", project.colors.ink);
    style.setProperty("--header-bg", project.colors.field);
    style.setProperty("--header-mark", project.colors.accent);
    return () => {
      style.removeProperty("--header-ink");
      style.removeProperty("--header-bg");
      style.removeProperty("--header-mark");
    };
  }, [project]);

  const at = PROJECTS.findIndex((p) => p.slug === project.slug);
  const next = PROJECTS[(at + 1) % PROJECTS.length];

  return (
    <article className={`case case-${project.cover}`} style={projectVars(project)}>
      <header ref={hero} className="case-hero">
        <div className="wrap">
          <Link to={at < 0 ? "/work" : `/work?${from === "saved" ? "view=saved&" : ""}project=${project.slug}`} className="link case-back">
            <ArrowLeft size={18} aria-hidden="true" />
            <span className="sweep">Back to the spiral</span>
          </Link>
          <div className="case-top">
            <h1>
              <Wordmark project={project} />
            </h1>
            <motion.div className="case-cover" style={reduced ? undefined : { y: lift, rotateY: tip, transformPerspective: 1400 }}>
              <ProjectCover project={project} eager />
            </motion.div>
            <div className="case-say">
              <p>{project.description}</p>
              <div className="case-do">
                {project.liveUrl && !project.gated && (
                  <Magnetic>
                    <a className="btn btn-solid" href={project.liveUrl} target="_blank" rel="noreferrer">
                      Visit the live site <ArrowUpRight size={18} className="nudge-up" aria-hidden="true" />
                    </a>
                  </Magnetic>
                )}
                {project.githubUrl && (
                  <a className={`btn ${project.gated ? "btn-solid" : "btn-line"}`} href={project.githubUrl} target="_blank" rel="noreferrer">
                    <Github size={17} aria-hidden="true" /> Source code
                  </a>
                )}
                {project.liveUrl && project.gated && (
                  <a className="btn btn-line" href={project.liveUrl} target="_blank" rel="noreferrer">
                    Sign in to the app <ArrowUpRight size={18} className="nudge-up" aria-hidden="true" />
                  </a>
                )}
                <LiquidHeart slug={project.slug} name={project.name} labelled={!project.liveUrl} />
              </div>
            </div>
          </div>
          <dl className="case-facts">
            <div>
              <dt>Status</dt>
              <dd>
                <Status project={project} />
                {project.statusNote && <p>{project.statusNote}</p>}
              </dd>
            </div>
            <div>
              <dt>What it is</dt>
              <dd>
                {project.noun}, {project.year}
              </dd>
            </div>
            <div>
              <dt>Runs on</dt>
              <dd>{project.platform}</dd>
            </div>
            <div>
              <dt>My part</dt>
              <dd>
                {project.role}
                {project.team && <p>{project.team}</p>}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <section className="wrap case-story" aria-label="Overview">
        <p className="case-lead">{project.overview}</p>
        <div>
          <h2 className="h-md">Why it exists</h2>
          <p>{project.whyBuilt}</p>
          <h2 className="h-md">What makes it different</h2>
          <p>{project.whatMakesDifferent}</p>
        </div>
      </section>

      {project.compare && (
        <section className="case-compare" aria-labelledby="compare-title">
          <div className="wrap">
            <div className="tv">
              <BeforeAfter before={project.compare.before} after={project.compare.after} label="Compare the TV home screen before and after" />
            </div>
            <div>
              <h2 id="compare-title" className="h-lg">
                Forty-seven minutes apart.
              </h2>
              <p>Drag across the screen. Both pictures were captured from the television itself, on the same night.</p>
            </div>
          </div>
        </section>
      )}

      <Screens project={project} />
      {project.slug === "greengrid" && (
        <>
          <Extension />
          <Exploded />
        </>
      )}

      <section className="wrap case-deep">
        <div className="case-made">
          <h2 className="h-lg">Made with</h2>
          <ul className="chips">
            {project.stack.map((t) => (
              <li key={t} className="chip">
                {t}
              </li>
            ))}
          </ul>
          {project.credit && (
            <aside className="case-credit">
              <h3>Built on someone else's good work</h3>
              <p>{project.credit.text}</p>
              <a className="link" href={project.credit.url} target="_blank" rel="noreferrer">
                <span className="sweep is-on">{project.credit.label}</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </aside>
          )}
        </div>
        <div>
          <AccordionGlide title="What it does" defaultOpen>
            <List items={project.highlights} />
          </AccordionGlide>
          {project.challenges.length > 0 && (
            <AccordionGlide title="What was hard">
              <List items={project.challenges} />
            </AccordionGlide>
          )}
          {project.lessons.length > 0 && (
            <AccordionGlide title="What it taught me">
              <List items={project.lessons} />
            </AccordionGlide>
          )}
        </div>
      </section>

      <nav className="case-next" style={projectVars(next)} aria-label="More projects">
        <Link to={`/work/${next.slug}`} className="wrap case-next-main">
          <span>
            <small>Next, {inSentence(next.noun)}</small>
            <strong>
              <Wordmark project={next} />
            </strong>
          </span>
          <ProjectCover project={next} />
          <ArrowRight className="nudge" aria-hidden="true" />
        </Link>
        {at > 0 && (
          <div className="wrap case-next-prev">
            <Link to={`/work/${PROJECTS[at - 1].slug}`} className="link">
              <ArrowLeft size={18} aria-hidden="true" />
              <span className="sweep">Previous, {PROJECTS[at - 1].name}</span>
            </Link>
          </div>
        )}
      </nav>
    </article>
  );
}
