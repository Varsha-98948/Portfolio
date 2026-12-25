import { useRef, useState, type KeyboardEvent } from "react";
import type { Project } from "../../data/portfolio";

/** Three sheets with a tab each. Pressing a tab brings its sheet to the top of the pile. */
export function Papers({ project }: { project: Project }) {
  const sheets = [
    { id: "does", tab: "What it does", items: project.highlights.filter((_, i) => !project.told?.includes(i)) },
    { id: "hard", tab: "What was hard", items: project.challenges },
    { id: "taught", tab: "What it taught me", items: project.lessons },
  ].filter((s) => s.items.length);
  /** From the top of the pile down. */
  const [pile, setPile] = useState(() => sheets.map((s) => s.id));
  const tabs = useRef<HTMLDivElement>(null);

  const lift = (id: string) => setPile((p) => (p[0] === id ? p : [id, ...p.filter((x) => x !== id)]));
  const onKeyDown = (e: KeyboardEvent) => {
    const at = sheets.findIndex((s) => s.id === pile[0]);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: sheets.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + sheets.length) % sheets.length;
    lift(sheets[next].id);
    (tabs.current?.children[next] as HTMLElement | undefined)?.focus();
  };

  return (
    <div className="papers" style={{ ["--n" as string]: sheets.length }}>
      <div ref={tabs} className="papers-tabs" role="tablist" aria-label={`More about ${project.name}`} onKeyDown={onKeyDown}>
        {sheets.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            id={`paper-tab-${s.id}`}
            aria-selected={s.id === pile[0]}
            aria-controls={`paper-${s.id}`}
            tabIndex={s.id === pile[0] ? 0 : -1}
            onClick={() => lift(s.id)}
          >
            {s.tab}
          </button>
        ))}
      </div>
      <div className="papers-pile">
        {sheets.map((s) => {
          const depth = pile.indexOf(s.id);
          return (
            <div
              key={s.id}
              id={`paper-${s.id}`}
              className="paper"
              role="tabpanel"
              aria-labelledby={`paper-tab-${s.id}`}
              data-depth={depth}
              inert={depth > 0}
              style={{ zIndex: sheets.length - depth }}
            >
              <ul>
                {s.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
