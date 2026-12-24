import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getProject, PROJECTS, type Project } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { stepThrough, wantsNewTab } from "../../lib/stepThrough";
import { ProjectCover, projectVars } from "../ProjectCover";
import { Status } from "../Status";
import { Wordmark } from "../Wordmark";
import { hangPictures } from "./hang";

/** What hangs on the wall. The line is what someone reads when they look closer. */
const HUNG: { slug: string; print?: boolean; line: string }[] = [
  { slug: "greengrid", print: true, line: "Every problem you solve becomes a commit in your own GitHub repository." },
  { slug: "nivaara", print: true, line: "Describe a symptom and learn how urgent it is and where to go." },
  { slug: "lunaops", print: true, line: "Drive a rover across the Moon, or set a waypoint and let it steer." },
  { slug: "gallimart", line: "An Android marketplace for the shops within 7 km of you." },
  { slug: "orbyt", line: "Pages, tasks and deadlines in one private workspace." },
];
const PICKS = HUNG.map((h) => ({ ...h, project: getProject(h.slug)! }));

/** Orbyt runs, but it isn't out in the world yet. */
const statusOf = (p: Project): Project => (p.chapter === "building" ? { ...p, status: "Still being built" } : p);

const made = "/assets/images/web/home";
/** The frame and its lamp by day and by night. The styles choose, so only one of each is fetched. */
const wood = (slug: string) =>
  ({
    "--wood-day": `url(${made}/frame-${slug}-light.webp)`,
    "--wood-night": `url(${made}/frame-${slug}-dark.webp)`,
    "--brass-day": `url(${made}/picture-lamp-light.webp)`,
    "--brass-night": `url(${made}/picture-lamp-dark.webp)`,
  }) as CSSProperties;

const nextPage = () => import("../../pages/ProjectDetailPage");

/** Five projects as framed pictures on the wall. Each one is a link, and pressing it steps into the picture. */
export function WorkIndex() {
  const still = useReducedMotionPref();
  const navigate = useNavigate();
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const leaving = useRef<(() => void) | null>(null);

  // The pictures let the top of the page load first. After that they are hung in a quiet moment, not while someone scrolls.
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "700px 0px" });
    seen.observe(root.current!);
    const timer = window.setTimeout(() => setNear(true), 1200);
    return () => {
      seen.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => hangPictures(root.current!, still), [still]);
  useEffect(() => () => leaving.current?.(), []);

  const open = (e: MouseEvent<HTMLAnchorElement>, p: Project) => {
    if (still || wantsNewTab(e)) return;
    e.preventDefault();
    leaving.current ??= stepThrough({
      view: e.currentTarget.querySelector<HTMLElement>(".hung-print")!,
      colour: p.colors.field,
      go: () => navigate(`/work/${p.slug}`),
      ready: nextPage(),
    });
  };

  return (
    <section ref={root} className={`hang ${near ? "is-near" : ""}`} aria-labelledby="picks-title">
      <div className="wall-rail" aria-hidden="true" />
      <div className="wrap">
        <div className="hang-room">
          <div className="hang-wall">
            <div className="hang-head">
              <h2 id="picks-title">Some of what I've built</h2>
              <Link to="/work" className="link">
                <span className="sweep is-on">See all {PROJECTS.length} projects</span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </div>
            <ul>
              {PICKS.map(({ slug, print, line, project }) => (
                <li key={slug} data-picture={slug === "lunaops" ? "round" : ""} className={`hung hung-${slug}`} style={{ ...projectVars(project), ...(near ? wood(slug) : null) }}>
                  <Link to={`/work/${slug}`} draggable={false} onPointerEnter={() => void nextPage()} onClick={(e) => open(e, project)}>
                    <div className="hung-glow" aria-hidden="true" />
                    <div className="hung-swing" aria-hidden="true">
                      <div className="hung-cord" data-cord>
                        <svg>
                          <path />
                          <path />
                        </svg>
                      </div>
                      <div className="hung-frame">
                        <div className="hung-close">
                          <div className="hung-shade" />
                          <div className="hung-print">
                            {near && (print ? <img src={`${made}/print-${slug}.webp`} alt="" draggable={false} decoding="async" /> : <ProjectCover project={project} />)}
                            <i className="hung-dim" />
                            <i className="hung-glint" />
                          </div>
                          <i className="hung-wood" />
                          <i className="hung-lamp" />
                        </div>
                        <i className="hung-solid" data-solid />
                      </div>
                    </div>
                    <i className="hung-hook" aria-hidden="true" />
                    <div className="hung-label">
                      <h3>
                        <Wordmark project={project} />
                      </h3>
                      <p className="hung-what">
                        <span>{project.noun}</span>
                        <Status project={statusOf(project)} />
                      </p>
                      <p className="hung-line">{line}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
