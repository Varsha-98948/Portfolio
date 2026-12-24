import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { SITE } from "../data/portfolio";
import { openAion } from "../lib/aion/events";
import { AionFace } from "./aion/AionFace";
import { Lever } from "./motion/Lever";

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

/** Every page ends at the wall by the door: the light switch, the skirting board and a strip of floor. */
export function Footer() {
  const { theme, toggleTheme } = useTheme();
  const wall = useRef<HTMLDivElement>(null);
  const day = theme === "light";
  /** What the lever last asked for. The light itself follows a moment later. */
  const asked = useRef(day);
  useEffect(() => {
    asked.current = day;
  }, [day]);
  const flip = (next: boolean) => {
    if (next === asked.current) return;
    asked.current = next;
    const r = wall.current!.querySelector(".lever")!.getBoundingClientRect();
    toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  return (
    <footer className="site-footer">
      <div className="footer-wall">
        <div className="wrap">
          <div ref={wall} className="footer-light">
            <p>{day ? "Get the light on your way out?" : "Leave a light on for the next person?"}</p>
            <Lever on={day} label="Lights" onFlip={flip} />
          </div>
          <button type="button" className="footer-aion" onClick={() => openAion()}>
            <AionFace size={44} />
            <span className="sweep">Ask Aion</span>
          </button>
        </div>
      </div>
      <svg className="footer-floor" viewBox="0 0 2400 60" preserveAspectRatio="none" aria-hidden="true">
        <path d={BOARDS} />
      </svg>
      <div className="footer-step">
        <div className="wrap">
          <nav aria-label="Elsewhere">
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
          <p className="footer-fine">
            © {new Date().getFullYear()} {SITE.name}, {SITE.location}. <span className="keep">Designed and built by me.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
