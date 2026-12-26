import { useEffect, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { BeforeAfter } from "../components/BeforeAfter";
import { LiquidHeart } from "../components/motion/LiquidHeart";
import { Magnetic } from "../components/motion/Magnetic";
import { ProjectCover, projectVars } from "../components/ProjectCover";
import { Blocks } from "../components/project/Blocks";
import { Papers } from "../components/project/Papers";
import { Screens } from "../components/project/Screens";
import { ToyStage } from "../components/project/ToyStage";
import { Wordmark } from "../components/Wordmark";
import { Status } from "../components/Status";
import { useTheme } from "../context/ThemeContext";
import { getProject, PROJECTS, type Project } from "../data/portfolio";
import { useTitle } from "../hooks/useTitle";
import { inSentence } from "../lib/text";
import { NotFoundPage } from "./NotFoundPage";

/** The project's paint, as it looks in the room. With the lights off a pale wall is dark and its lettering glows. */
function wallPaint({ colors: { field, ink, accent, night } }: Project, dark: boolean) {
  const n = parseInt(field.slice(1), 16);
  const rgb = [n >> 16, (n >> 8) & 255, n & 255];
  const light = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
  if (!dark || light < 128) return { field, ink, accent };
  // Little light, but more colour, or it would turn to mud.
  const deep = rgb.map((c, i) => Math.round(Math.max(0, light + (c - light) * 2) * 0.24 + [6, 3, 4][i]));
  return { field: night ?? `rgb(${deep})`, ink: `color-mix(in oklab, ${field} 72%, #fff8ec)`, accent: `color-mix(in oklab, ${accent} 52%, ${field})` };
}

export function ProjectDetailPage() {
  const { slug } = useParams();
  const project = getProject(slug);
  return project ? <CaseStudy key={project.slug} project={project} /> : <NotFoundPage what="project" />;
}

function CaseStudy({ project }: { project: Project }) {
  useTitle(project.name);
  const { theme } = useTheme();
  const from = (useLocation().state as { from?: string } | null)?.from;

  // The header sits on the project's colour until the page scrolls past it.
  useEffect(() => {
    const { style } = document.documentElement;
    const paint = wallPaint(project, theme === "dark");
    style.setProperty("--header-ink", paint.ink);
    style.setProperty("--header-bg", paint.field);
    style.setProperty("--header-mark", paint.accent);
    return () => {
      // The next project may have put its own colours there already.
      if (style.getPropertyValue("--header-bg") !== paint.field) return;
      style.removeProperty("--header-ink");
      style.removeProperty("--header-bg");
      style.removeProperty("--header-mark");
    };
  }, [project, theme]);

  const paint = wallPaint(project, theme === "dark");
  const at = PROJECTS.findIndex((p) => p.slug === project.slug);
  const next = PROJECTS[(at + 1) % PROJECTS.length];

  return (
    <article className="case" style={projectVars(project)}>
      <header className="case-hero" style={{ "--pf": paint.field, "--pi": paint.ink, "--pa": paint.accent } as CSSProperties}>
        <div className="wrap case-top">
          <div>
            <Link to={at < 0 ? "/work" : `/work?${from === "saved" ? "view=saved&" : ""}project=${project.slug}`} className="link case-back">
              <ArrowLeft size={18} aria-hidden="true" />
              <span className="sweep">All projects</span>
            </Link>
            <h1>
              <Wordmark project={project} />
            </h1>
            <p className="case-line">
              <Status project={project} />
              <span>
                {project.platform}, {project.year}
              </span>
              <span>{project.role}</span>
            </p>
          </div>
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
                  <span>
                    Sign in<span className="case-long"> to the app</span>
                  </span>{" "}
                  <ArrowUpRight size={18} className="nudge-up" aria-hidden="true" />
                </a>
              )}
              <LiquidHeart slug={project.slug} name={project.name} labelled={!project.liveUrl} />
            </div>
            {project.gated && <p className="case-gate">{project.gated}</p>}
          </div>
        </div>
        <ToyStage project={project} />
      </header>

      <div className="case-wall">
        <section className="wrap case-story" aria-label="The story">
          <p className="case-lead">{project.overview}</p>
          <div>
            <p>
              {project.whyBuilt} {project.whatMakesDifferent}
            </p>
            <SmallPrint project={project} />
          </div>
        </section>

        {project.compare && (
          <section className="wrap case-compare" aria-labelledby="compare-title">
            <div>
              <h2 id="compare-title" className="h-lg">
                Before and after, forty-seven minutes apart.
              </h2>
              <p>Drag across the screen. Both pictures were captured from the television itself, on the same night.</p>
            </div>
            <div className="case-tv">
              <BeforeAfter before={project.compare.before} after={project.compare.after} label="Compare the TV home screen before and after" />
            </div>
          </section>
        )}

        <Screens project={project} />
      </div>

      <section className="case-desk">
        <div className="wrap case-desk-grid">
          <Blocks tools={project.stack} />
          <Papers project={project} />
        </div>
        <nav className="wrap case-next" style={projectVars(next)} aria-label="More projects">
          <Link to={`/work/${next.slug}`} className="drawer">
            <span className="drawer-inside" aria-hidden="true">
              <ProjectCover project={next} />
            </span>
            <span className="drawer-front">
              <small>Next, {inSentence(next.noun)}</small>
              <strong>
                <Wordmark project={next} />
              </strong>
              <ArrowRight aria-hidden="true" />
              <i aria-hidden="true" />
            </span>
          </Link>
          {at > 0 && (
            <Link to={`/work/${PROJECTS[at - 1].slug}`} className="link case-prev">
              <ArrowLeft size={18} aria-hidden="true" />
              <span className="sweep">Previous, {PROJECTS[at - 1].name}</span>
            </Link>
          )}
        </nav>
      </section>
    </article>
  );
}

/** Who else worked on it, and how finished it is. */
function SmallPrint({ project }: { project: Project }) {
  const { team, statusNote, credit, slug } = project;
  return (
    <div className="case-small">
      {team && <p>{team}</p>}
      {statusNote && <p>{statusNote}</p>}
      {slug === "greengrid" && (
        <p id="extension">
          <a href="https://github.com/DeadShotKira" target="_blank" rel="noreferrer">
            Atharva Deshmukh's
          </a>{" "}
          extension isn't on the Chrome Web Store yet, so for now it's loaded from{" "}
          <a href="https://github.com/Varsha-98948/GreenGrid/tree/main/extension" target="_blank" rel="noreferrer">
            the repository
          </a>
          .
        </p>
      )}
      {credit && (
        <p>
          {credit.text}{" "}
          <a href={credit.url} target="_blank" rel="noreferrer">
            {credit.label}
          </a>
        </p>
      )}
    </div>
  );
}
