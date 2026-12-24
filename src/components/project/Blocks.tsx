import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SKILL_GROUPS } from "../../data/portfolio";

/** The same paint as on the blocks of the About page, one for each group of tools. */
const PAINT = ["claret", "blue", "plum", "gold", "cream"];
/** Names in a project's stack that go by another name among the skills. */
const SAME: Record<string, string> = {
  Android: "Android (Java and XML)",
  "GitHub API": "GitHub",
  "GitHub OAuth": "GitHub",
  "Neon Postgres": "PostgreSQL",
};
const find = (tool: string) => {
  const skill = SAME[tool] ?? tool;
  const group = SKILL_GROUPS.findIndex((g) => g.items.includes(skill));
  return group < 0 ? null : { skill, paint: PAINT[group] ?? "cream" };
};

type Icons = typeof import("../../data/tool-icons");

/** What it's made with, as wooden blocks lying on the desk. The ones on the About page can be looked up there. */
export function Blocks({ tools }: { tools: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [icons, setIcons] = useState<Icons | null>(null);

  // The logos are a large file, so they come when someone is about to see them.
  useEffect(() => {
    let gone = false;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        import("../../data/tool-icons").then((m) => !gone && setIcons(m)).catch(() => {});
      },
      { rootMargin: "900px 0px" }
    );
    near.observe(root.current!);
    return () => {
      gone = true;
      near.disconnect();
    };
  }, []);

  return (
    <div ref={root} className="case-made">
      <h2 className="h-lg">Made with</h2>
      <ul className="blocks">
        {tools.map((tool, i) => {
          const known = find(tool);
          const path = known && icons?.TOOL_ICONS[known.skill];
          const [x, y, box] = (known && icons?.ICON_BOX[known.skill]) || [0, 0, 24];
          const face = (
            <>
              {known && (
                <svg viewBox={`${x} ${y} ${box} ${box}`} aria-hidden="true">
                  {path && <path d={path} fill="currentColor" />}
                </svg>
              )}
              {tool}
            </>
          );
          return (
            <li key={tool} style={{ rotate: `${[-1.4, 0.9, -0.5, 1.6, -0.9, 0.4][(i * 5 + tool.length) % 6]}deg` }}>
              {known ? (
                <Link to={`/about?skill=${encodeURIComponent(known.skill)}#skills`} className={`block is-${known.paint}`} title={`What I use ${known.skill} for`}>
                  {face}
                </Link>
              ) : (
                <span className="block is-bare">{face}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
