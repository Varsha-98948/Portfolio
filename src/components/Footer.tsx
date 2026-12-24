import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { SITE } from "../data/portfolio";
import { openAion } from "../lib/aion/events";
import { AionFace } from "./aion/AionFace";
import { Lever } from "./motion/Lever";

const PAGES = [
  ["/work", "Work"],
  ["/about", "About"],
  ["/resume", "Resume"],
  ["/contact", "Contact"],
];
const ELSEWHERE = [
  [SITE.github, "GitHub"],
  [SITE.linkedin, "LinkedIn"],
  [SITE.leetcode, "LeetCode"],
].filter(([href]) => href);

/** The last thing on every page is the light switch by the door. */
export function Footer() {
  const { theme, toggleTheme } = useTheme();
  const door = useRef<HTMLDivElement>(null);
  const day = theme === "light";
  /** What the lever last asked for. The light itself follows a moment later. */
  const asked = useRef(day);
  useEffect(() => {
    asked.current = day;
  }, [day]);
  const flip = (next: boolean) => {
    if (next === asked.current) return;
    asked.current = next;
    const r = door.current!.querySelector(".lever")!.getBoundingClientRect();
    toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  return (
    <footer className="site-footer">
      <div className="wrap">
        <div ref={door} className="footer-light">
          <p>{day ? "Get the light on your way out?" : "Leave a light on for the next person?"}</p>
          <Lever on={day} label="Lights" onFlip={flip} />
        </div>
        <div className="footer-top">
          <button type="button" className="footer-aion" onClick={() => openAion()}>
            <AionFace size={64} />
            <span>
              <strong>Still curious?</strong>
              <span className="sweep">Ask Aion anything about my work</span>
            </span>
          </button>
          <nav aria-label="Footer">
            <ul>
              {PAGES.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="link">
                    <span className="sweep">{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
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
            </ul>
          </nav>
        </div>
        <p className="footer-fine">
          <span>
            © {new Date().getFullYear()} {SITE.name}, {SITE.location}
          </span>
          <span>Designed and built by me.</span>
        </p>
      </div>
    </footer>
  );
}
