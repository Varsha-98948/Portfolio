import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { DownloadButton } from "../components/motion/DownloadButton";
import { PdfViewer } from "../components/PdfViewer";
import { Penned } from "../components/Pen";
import { ToggleSquash } from "../components/motion/ToggleSquash";
import { EDUCATION, EXPERIENCE, LEADERSHIP, SELECTED_PROJECTS, SITE, SKILL_GROUPS } from "../data/portfolio";
import { useTitle } from "../hooks/useTitle";

export function ResumePage() {
  useTitle("Resume");
  const [preview, setPreview] = useState(true);
  return (
    <div className="resume">
      <header className="wrap resume-head">
        <div>
          <h1 className="h-xl">
            My journey, <Penned>on paper.</Penned>
          </h1>
          <p className="lead">Education, technical skills, internships and projects, in one concise view.</p>
        </div>
        <div className="resume-do">
          <DownloadButton href={SITE.resumePdf} filename="Varsha-Jairam-Resume.pdf" label="Download the PDF" />
          <a className="btn btn-line" href={SITE.resumePdf} target="_blank" rel="noreferrer">
            Open in a new tab <ArrowUpRight size={18} className="nudge-up" aria-hidden="true" />
          </a>
          <ToggleSquash checked={preview} onChange={setPreview} label="Show the PDF here" className="resume-toggle" />
        </div>
      </header>

      <div className={`wrap resume-body ${preview ? "has-pdf" : ""}`}>
        <div className="resume-facts">
          <section aria-labelledby="r-exp">
            <h2 id="r-exp">Experience</h2>
            <ul>
              {EXPERIENCE.map((x) => (
                <li key={x.organization}>
                  <h3>
                    {x.role} | {x.organization}
                  </h3>
                  <span>{x.period}</span>
                  {x.detail && <p>{x.detail}</p>}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="r-edu">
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
          <section aria-labelledby="r-work">
            <h2 id="r-work">Selected projects</h2>
            <ul>
              {SELECTED_PROJECTS.map((p) => (
                <li key={p.slug}>
                  <h3>
                    <Link to={`/work/${p.slug}`} className="sweep">
                      {p.name}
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
          <section id="skills" aria-labelledby="r-skills">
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
          <section aria-labelledby="r-lead">
            <h2 id="r-lead">Leadership and volunteering</h2>
            <ul>
              {LEADERSHIP.map((x) => (
                <li key={x.role + x.organization}>
                  <h3>
                    {x.role} | {x.organization}
                  </h3>
                  {/^\d/.test(x.period) && <span>{x.period}</span>}
                  {x.detail && <p>{x.detail}</p>}
                </li>
              ))}
            </ul>
          </section>
        </div>
        {preview && (
          <div className="resume-pdf">
            <PdfViewer src={SITE.resumePdf} title="Resume PDF preview" />
          </div>
        )}
      </div>
    </div>
  );
}
