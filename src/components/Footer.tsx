import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { PROJECTS, SITE } from "../data/portfolio";
import { openAion } from "../lib/aion/events";
import { AionFace } from "./aion/AionFace";
import { projectVars } from "./ProjectCover";
import { Wordmark } from "./Wordmark";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <button type="button" className="footer-aion" onClick={() => openAion()}>
            <AionFace size={76} />
            <span>
              <strong>Curious first?</strong>
              <span className="sweep">Ask Aion anything about my work</span>
            </span>
          </button>
          <nav aria-label="Footer">
            <ul>
              {[
                ["/work", "Work"],
                ["/about", "About"],
                ["/resume", "Resume"],
                ["/contact", "Contact"],
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="link">
                    <span className="sweep">{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <ul>
              {[
                [SITE.github, "GitHub"],
                [SITE.linkedin, "LinkedIn"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} target="_blank" rel="noreferrer" className="link">
                    <span className="sweep">{label}</span>
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                </li>
              ))}
              <li>
                <a href={`mailto:${SITE.email}`} className="link">
                  <span className="sweep">Email</span>
                </a>
              </li>
            </ul>
          </nav>
        </div>
        {/* The work signs the page off, each project in its own lettering. */}
        <ul className="footer-work" aria-label="All projects">
          {PROJECTS.map((p) => (
            <li key={p.slug}>
              <Link to={`/work/${p.slug}`} style={projectVars(p)}>
                <Wordmark project={p} />
              </Link>
            </li>
          ))}
        </ul>
        <p className="footer-fine">
          <span>
            © {new Date().getFullYear()} {SITE.name}, {SITE.location}
          </span>
          <span>Designed and built by me. Still building, still learning.</span>
        </p>
      </div>
    </footer>
  );
}
