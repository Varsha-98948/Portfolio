import type { CSSProperties } from "react";
import type { Project } from "../data/portfolio";

/** A project's name in its own lettering. It scales with the text around it. */
export function Wordmark({ project, className = "" }: { project: Project; className?: string }) {
  return (
    <span
      className={`wm ${className}`}
      style={{ fontFamily: `"wm-${project.slug}", var(--display)`, "--wms": project.letter } as CSSProperties}
    >
      {project.name}
    </span>
  );
}
