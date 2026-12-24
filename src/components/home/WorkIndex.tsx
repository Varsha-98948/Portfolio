import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { getProject, PROJECTS, type Project } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { ProjectCover, projectVars } from "../ProjectCover";
import { Status } from "../Status";
import { Wordmark } from "../Wordmark";

const PICKS = ["greengrid", "nivaara", "lunaops", "gallimart", "orbyt"].map((slug) => getProject(slug)!);

/** Orbyt runs, but it isn't out in the world yet. */
const statusOf = (p: Project): Project => (p.chapter === "building" ? { ...p, status: "Still being built" } : p);

/** Five projects as a short index. One picture, which changes with the name you're on. */
export function WorkIndex() {
  const [at, setAt] = useState(0);
  const [was, setWas] = useState<number | null>(null);
  const [near, setNear] = useState(false);
  const still = useReducedMotionPref();
  const root = useRef<HTMLElement>(null);
  const views = useRef<Array<HTMLDivElement | null>>([]);
  const wait = useRef(0);
  const tap = useRef(false);
  const first = useRef(true);
  const held = useRef<{ el: HTMLElement; top: number } | null>(null);

  const pick = (i: number) => {
    window.clearTimeout(wait.current);
    if (i === at) return;
    setWas(at);
    setAt(i);
  };

  // On a phone the open picture sits in the list. Closing one above must not pull the name away from the finger.
  useLayoutEffect(() => {
    if (!held.current) return;
    const { el, top } = held.current;
    held.current = null;
    window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: "instant" });
    if (top > window.innerHeight * 0.42 && getComputedStyle(views.current[at]!).position === "static")
      window.scrollBy({ top: top - 96, behavior: still ? "instant" : "smooth" });
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  // The new picture is drawn over the old one, from the side you came from.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const down = was !== null && at > was;
    views.current[at]?.animate(
      still ? { opacity: [0, 1] } : { clipPath: [down ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)", "inset(0 0 0 0)"] },
      { duration: still ? 1 : 460, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
    );
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => window.clearTimeout(wait.current), []);

  // The pictures nobody has asked for yet let the top of the page load first.
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "700px 0px" });
    seen.observe(root.current!);
    return () => seen.disconnect();
  }, []);

  return (
    <section ref={root} className="picks" aria-labelledby="picks-title">
      <div className="wrap picks-grid">
        <div className="picks-head">
          <h2 id="picks-title" className="h-lg">
            Some of what I've built
          </h2>
          <Link to="/work" className="link picks-all">
            <span className="sweep is-on">See all {PROJECTS.length} projects</span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <ul className="picks-list">
          {PICKS.map((p, i) => (
            <li key={p.slug} className={i === at ? "is-on" : i === was ? "was-on" : ""} style={projectVars(p)}>
              <Link
                to={`/work/${p.slug}`}
                className="pick"
                onPointerEnter={(e) => {
                  if (e.pointerType !== "mouse") return;
                  window.clearTimeout(wait.current);
                  wait.current = window.setTimeout(() => pick(i), 70);
                }}
                onPointerLeave={() => window.clearTimeout(wait.current)}
                onPointerDown={(e) => {
                  // On a touch screen the first tap shows the picture and the next one follows the link.
                  tap.current = e.pointerType !== "mouse" && i !== at;
                }}
                onFocus={() => !tap.current && pick(i)}
                onClick={(e) => {
                  if (!tap.current) return;
                  tap.current = false;
                  e.preventDefault();
                  held.current = { el: e.currentTarget, top: e.currentTarget.getBoundingClientRect().top };
                  pick(i);
                }}
              >
                <h3>
                  <Wordmark project={p} />
                </h3>
                <span className="pick-what">
                  <span>{p.noun}</span>
                  <Status project={statusOf(p)} />
                </span>
              </Link>
              <div className="pick-view" ref={(el) => void (views.current[i] = el)}>
                <div className="pick-in">
                  {near && <ProjectCover project={p} />}
                  <div className="pick-say">
                    <p>{p.description}</p>
                    <Link to={`/work/${p.slug}`} className="link">
                      <span className="sweep is-on">Read about {p.name}</span>
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
