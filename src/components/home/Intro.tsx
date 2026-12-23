import { EXPERIENCE, EDUCATION, PROJECTS } from "../../data/portfolio";
import { Pen, Penned } from "../Pen";

/** A typed page with the maker's own pen notes on it. */
export function Intro() {
  const now = EXPERIENCE[0];
  const study = EDUCATION[0];
  return (
    <section className="intro">
      <div className="wrap intro-grid">
        <div className="intro-page">
          <h2>
            More than <Penned kind="strike" delay={0.3}>writing code</Penned>
            <span className="hand intro-fix">building experiences</span>
          </h2>
          <p className="intro-line">
            For me, writing code is only one part of the process. I enjoy{" "}
            <Penned kind="circle" delay={0.5}>understanding</Penned> the problem, designing something that makes sense,
            and refining the <Penned delay={1.1}>small details</Penned> that make people want to keep using what I've
            built.
          </p>
          <p className="hand intro-ask">
            <Pen kind="curl" delay={1} />
            <span>who needs this, and why?</span>
          </p>
        </div>

        <div className="intro-facts">
          <h2 className="hand">Me, in numbers and one job title</h2>
          <dl>
            <div>
              <dt>{study.score.split(" ")[0]}</dt>
              <dd>
                CGPA so far
                <span>{study.degree}, alongside the hands-on work</span>
              </dd>
            </div>
            <div>
              <dt>{PROJECTS.length}</dt>
              <dd>
                projects on this site
                <span>Two of them are still on my bench</span>
              </dd>
            </div>
            <div>
              <dt>1st</dt>
              <dd>
                place, twice in 2026
                <span>Render Day and the PCCOER project competition</span>
              </dd>
            </div>
          </dl>
          <p className="intro-job">
            <strong>
              {now.role} | {now.organization}
            </strong>
            <span>{now.period}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
