import { lazy, Suspense, useCallback, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { DownloadButton } from "../components/motion/DownloadButton";
import { ToggleSquash } from "../components/motion/ToggleSquash";
import { Printer } from "../components/resume/Printer";
import { RoleAt } from "../components/RoleAt";
import { Wordmark } from "../components/Wordmark";
import { EDUCATION, EXPERIENCE, LEADERSHIP, SELECTED_PROJECTS, SITE, SKILL_GROUPS } from "../data/portfolio";
import { useReducedMotionPref } from "../hooks/useCapabilities";
import { useTitle } from "../hooks/useTitle";

const PdfViewer = lazy(() => import("../components/PdfViewer").then((m) => ({ default: m.PdfViewer })));

/** The facts on one long sheet, which comes out of the printer as the page is scrolled. The PDF is a second sheet. */
export function ResumePage() {
  useTitle("Resume");
  const still = useReducedMotionPref();
  const [pdf, setPdf] = useState(false);
  const [copies, setCopies] = useState(0);
  const paper = useRef<HTMLDivElement>(null);

  // The first lines are fed out when the page opens, unless someone is already further down it.
  useLayoutEffect(() => {
    if (still || window.scrollY > 4 || window.location.hash) return;
    const far = pdf ? 460 : 250;
    const feed = paper.current!.animate([{ transform: `translateY(${far}px)` }, { transform: "none" }], { duration: pdf ? 1000 : 850, delay: pdf ? 0 : 120, fill: "backwards", easing: `steps(${pdf ? 14 : 9}, end)` });
    return () => feed.cancel();
  }, [pdf, still]);

  const change = useCallback((on: boolean) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setPdf(on);
  }, []);
  const back = useCallback(() => change(false), [change]);

  return (
    <div className={`resume ${pdf ? "is-pdf" : ""}`}>
      <div className="wrap resume-room">
        <header className="resume-head">
          <h1>
            My journey, <em>on paper.</em>
          </h1>
          <div className="resume-do">
            <span onClick={() => setCopies((n) => n + 1)}>
              <DownloadButton href={SITE.resumePdf} filename="Varsha-Jairam-Resume.pdf" label="Download the PDF" />
            </span>
            <a className="link" href={SITE.resumePdf} target="_blank" rel="noreferrer">
              <span className="sweep">Open in a new tab</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            <ToggleSquash
              checked={pdf}
              onChange={change}
              label="Show the PDF here"
              className="resume-toggle"
            />
          </div>
        </header>

        <div ref={paper} className="resume-paper">
          {pdf ? (
            <div className="resume-pdf">
              <Suspense fallback={null}>
                <PdfViewer src={SITE.resumePdf} title="Resume PDF preview" />
              </Suspense>
            </div>
          ) : (
            <div className="sheet">
              <div className="sheet-top">
                <p>{SITE.name}</p>
                <span>{SITE.location}</span>
                <a href={`mailto:${SITE.email}`} className="sweep">
                  {SITE.email}
                </a>
              </div>
              <section aria-labelledby="r-exp" data-part="Experience">
                <h2 id="r-exp">Experience</h2>
                <ul>
                  {EXPERIENCE.map((x) => (
                    <li key={x.organization}>
                      <h3>
                        <RoleAt item={x} />
                      </h3>
                      <span>{x.period}</span>
                      {x.detail && <p>{x.detail}</p>}
                    </li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="r-edu" data-part="Education">
                <h2 id="r-edu">Education</h2>
                <ul>
                  {EDUCATION.map((x) => (
                    <li key={x.degree}>
                      <h3>{x.degree}</h3>
                      <span>{x.period}</span>
                      <p>
                        {x.institution}, {x.score}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="r-work" data-part="Selected projects">
                <h2 id="r-work">Selected projects</h2>
                <ul className="sheet-work">
                  {SELECTED_PROJECTS.map((p) => (
                    <li key={p.slug}>
                      <h3>
                        <Link to={`/work/${p.slug}`}>
                          <Wordmark project={p} />
                        </Link>
                      </h3>
                      <span>{p.year}</span>
                      <p>
                        {p.noun}. {p.stack.slice(0, 4).join(", ")}.
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
              <section id="skills" aria-labelledby="r-skills" data-part="Skills">
                <h2 id="r-skills">Skills</h2>
                <dl>
                  {SKILL_GROUPS.map((g) => (
                    <div key={g.title}>
                      <dt>{g.title}</dt>
                      <dd>{g.items.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section aria-labelledby="r-lead" data-part="Leadership and volunteering">
                <h2 id="r-lead">Leadership and volunteering</h2>
                <ul>
                  {LEADERSHIP.map((x) => (
                    <li key={x.role + x.organization}>
                      <h3>
                        <RoleAt item={x} />
                      </h3>
                      {x.period && <span>{x.period}</span>}
                      {x.detail && <p>{x.detail}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>
      </div>
      <Printer paper={paper} copies={copies} onBack={pdf ? back : undefined} />
    </div>
  );
}
