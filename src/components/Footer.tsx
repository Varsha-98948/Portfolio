import { ArrowUpRight } from "lucide-react";
import { useLocation } from "react-router-dom";
import { SITE } from "../data/portfolio";
import { toggleSong, useSong } from "../lib/song";

const ELSEWHERE = [
  [SITE.github, "GitHub"],
  [SITE.linkedin, "LinkedIn"],
  [SITE.leetcode, "LeetCode"],
].filter(([href]) => href);

/** The gaps between the floorboards, which run towards the wall. */
const BOARDS = Array.from({ length: 41 }, (_, i) => {
  const x = (i - 20) * 104;
  return `M${1200 + x} 0L${1200 + x * 1.32} 60`;
}).join("");

/** Home and About end at the foot of their wall. Everywhere else a floor or a desk is already there. */
export function Footer() {
  /** The contact page already shows all of these. */
  const at = useLocation().pathname;
  const shown = at !== "/contact";
  const wall = at === "/" || at === "/about";
  const playing = useSong();
  return (
    <footer className="site-footer">
      {wall && (
        <>
          <div className="footer-wall" />
          <svg className="footer-floor" viewBox="0 0 2400 60" preserveAspectRatio="none" aria-hidden="true">
            <path d={BOARDS} />
          </svg>
        </>
      )}
      <div className="footer-step">
        <div className="wrap">
          {shown && <nav aria-label="Elsewhere">
            <ul>
              {ELSEWHERE.map(([href, label]) => (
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
              <li>
                <button type="button" className="link" onClick={toggleSong}>
                  <span className="sweep">{playing ? "Stop playing" : "Play this page"}</span>
                </button>
              </li>
            </ul>
          </nav>}
          <p className="footer-fine">
            © {new Date().getFullYear()} {SITE.name}, {SITE.location}. <span className="keep">Designed and built by me.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
