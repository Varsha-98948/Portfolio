import type { CSSProperties } from "react";
import type { Project } from "../data/portfolio";
import { AionFace } from "./aion/AionFace";
import { FlowSketch } from "./FlowSketch";
import { SkeletonImage } from "./motion/SkeletonImage";

import { Wordmark } from "./Wordmark";

interface ProjectCoverProps {
  project: Project;
  eager?: boolean;
  className?: string;
}

export const projectVars = (project: Project) =>
  ({
    "--pf": project.colors.field,
    "--pi": project.colors.ink,
    "--pa": project.colors.accent,
    "--day": project.colors.wall[0],
    "--dusk": project.colors.wall[1],
  }) as CSSProperties;

/**
 * A project's cover. Each kind draws the project in the thing it runs on, so a
 * TV project looks like a television and an Android app looks like phones.
 */
export function ProjectCover({ project, eager, className = "" }: ProjectCoverProps) {
  return (
    <div className={`cover cover-${project.cover} ${className}`} style={projectVars(project)}>
      <CoverArt project={project} loading={eager ? "eager" : "lazy"} />
    </div>
  );
}

function CoverArt({ project, loading }: { project: Project; loading: "eager" | "lazy" }) {
  switch (project.cover) {
    case "browser":
      if (!project.image) return <TypeCover project={project} />;
      return (
        <div className="frame-browser">
          <span className="frame-bar" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <SkeletonImage src={project.image} alt="" loading={loading} draggable={false} />
        </div>
      );
    case "television":
      return (
        <div className="frame-tv">
          <SkeletonImage src={project.image!} alt="" loading={loading} draggable={false} />
        </div>
      );
    case "phones": {
      const [a, b, c] = project.slug === "gallimart" ? [6, 0, 3] : [0, 1, 3];
      return (
        <div className="frame-phones">
          {[a, b, c].map((at) => (
            <SkeletonImage key={at} src={project.gallery[at].src} alt="" loading={loading} draggable={false} />
          ))}
        </div>
      );
    }
    case "routes":
      return <RoutesArt />;
    case "ledger":
      return <LedgerArt />;
    case "ticket":
      return <TicketArt project={project} />;
    case "mascot":
      return (
        <div className="stage-mascot">
          <AionFace size={200} />
        </div>
      );
    case "flow":
      return (
        <div className="stage-flow">
          <FlowSketch />
        </div>
      );
    default:
      return <TypeCover project={project} />;
  }
}

function TypeCover({ project }: { project: Project }) {
  return (
    <div className="cover-word">
      <strong>
        <Wordmark project={project} />
      </strong>
      <span>{project.noun}</span>
    </div>
  );
}

/** A delivery run, one road closed, and the way around it. */
function RoutesArt() {
  return (
    <svg viewBox="0 0 480 300" className="art" aria-hidden="true">
      <g stroke="var(--pi)" strokeOpacity=".16" strokeWidth="2">
        <path d="M0 62h480M0 150h480M0 238h480M84 0v300M196 0v300M308 0v300M414 0v300" />
      </g>
      <path d="M84 238V150h112V62h112" fill="none" stroke="var(--pi)" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M308 62v88" fill="none" stroke="var(--pa)" strokeWidth="9" strokeDasharray="2 15" strokeLinecap="round" />
      <path className="art-route" pathLength={1} d="M308 62h106v176H308" fill="none" stroke="var(--pa)" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" />
      <g stroke="var(--pf)" strokeWidth="6">
        <rect x="66" y="220" width="36" height="36" rx="7" fill="var(--pi)" />
        <circle cx="196" cy="150" r="14" fill="var(--pi)" />
        <circle cx="308" cy="62" r="14" fill="var(--pi)" />
        <circle cx="414" cy="150" r="14" fill="var(--pa)" />
        <circle cx="308" cy="238" r="14" fill="var(--pa)" />
      </g>
      <g stroke="var(--pa)" strokeWidth="7" strokeLinecap="round">
        <path d="M296 100l24 24M320 100l-24 24" />
      </g>
    </svg>
  );
}

/** A bank statement with the private parts struck out. */
function LedgerArt() {
  const rows = [
    [92, 46, 38],
    [70, 74, 28],
    [110, 30, 44],
    [58, 62, 34],
    [84, 52, 30],
  ];
  return (
    <svg viewBox="0 0 480 300" className="art" aria-hidden="true">
      <g transform="rotate(-5 240 160)">
        <rect x="104" y="26" width="272" height="330" rx="6" fill="var(--pi)" />
        <g fill="var(--pf)">
          <rect x="130" y="54" width="86" height="12" rx="3" />
          <rect x="130" y="76" width="54" height="7" rx="3" opacity=".45" />
          {rows.map(([a, b, c], i) => (
            <g key={i} transform={`translate(0 ${112 + i * 36})`}>
              <rect x="130" width={a} height="9" rx="3" opacity=".75" />
              <rect className="art-redact" x={138 + a} y="-4" width={b} height="17" rx="2" />
              <rect x={350 - c} width={c} height="9" rx="3" opacity=".75" />
              <rect x="130" y="21" width="220" height="1.500" opacity=".25" />
            </g>
          ))}
        </g>
        <circle cx="352" cy="64" r="26" fill="var(--pa)" />
        <path d="M341 64l8 8 14-15" fill="none" stroke="var(--pf)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Nothing survives of WanderWave but the name, so it gets a ticket stub. */
function TicketArt({ project }: { project: Project }) {
  return (
    <svg viewBox="0 0 480 300" className="art" aria-hidden="true">
      <g transform="rotate(-7 240 150)">
        <path d="M70 76h238a13 13 0 0 0 26 0h76a10 10 0 0 1 10 10v128a10 10 0 0 1-10 10h-76a13 13 0 0 0-26 0H70a10 10 0 0 1-10-10V86a10 10 0 0 1 10-10Z" fill="var(--pi)" />
        <path d="M321 96v110" stroke="var(--pf)" strokeWidth="3" strokeDasharray="1 9" strokeLinecap="round" />
        <text x="84" y="128" fill="var(--pf)" style={{ fontFamily: `"wm-${project.slug}", var(--display)` }} fontSize="31">
          {project.name}
        </text>
        <path d="M84 176c18-15 32-15 50 0s32 15 50 0 32-15 50 0 32 15 50 0" fill="none" stroke="var(--pa)" strokeWidth="7" strokeLinecap="round" />
        <text x="84" y="206" fill="var(--pf)" className="art-small" fontSize="15">
          {project.stack.slice(0, 2).join(" and ")}
        </text>
        <text x="370" y="162" fill="var(--pf)" className="art-word" fontSize="27" textAnchor="middle" transform="rotate(90 370 152)">
          {project.year}
        </text>
      </g>
    </svg>
  );
}
