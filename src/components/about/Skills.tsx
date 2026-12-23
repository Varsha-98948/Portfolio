import { useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SKILL_GROUPS, SKILL_NOTES, projectsUsing } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { ProjectCover } from "../ProjectCover";

const KNOWN = SKILL_GROUPS.flatMap((g) => g.items);

/** Pick a tool and see the work it went into, rather than a percentage bar. */
export function Skills() {
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const reduced = useReducedMotionPref();
  const asked = new URLSearchParams(search).get("skill");
  const skill = KNOWN.find((s) => s.toLowerCase() === asked?.toLowerCase()) ?? "React";
  const used = useMemo(() => projectsUsing(skill), [skill]);
  const fan = used.slice(0, 4);

  const show = useRef<HTMLDivElement>(null);
  const pick = (next: string) => {
    const params = new URLSearchParams(search);
    params.set("skill", next);
    navigate({ search: params.toString(), hash }, { replace: true, preventScrollReset: true });
    // On a phone the result sits below the list, so bring it up.
    if (window.innerWidth < 861) show.current?.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
  };

  return (
    <section id="skills" className="skills" aria-labelledby="skills-title">
      <div className="wrap skills-grid">
        <div>
          <h2 id="skills-title" className="h-xl">
            The stuff I build with
          </h2>
          <p className="lead skills-lead">
            The tools that helped me go from “what if I built this?” to “okay, it actually works.” Pick one to see where
            it ended up.
          </p>
          <div className="skills-groups">
            {SKILL_GROUPS.map((g) => (
              <div key={g.title}>
                <h3>{g.title}</h3>
                <ul>
                  {g.items.map((s) => {
                    const n = projectsUsing(s).length;
                    return (
                      <li key={s}>
                        <button type="button" aria-pressed={s === skill} onClick={() => pick(s)}>
                          <span className={`sweep ${s === skill ? "is-on" : ""}`}>{s}</span>
                          {n > 0 && <small aria-label={`${n} project${n > 1 ? "s" : ""}`}>{n}</small>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div ref={show} className="skills-show">
          <div className="skills-fan" aria-hidden="true">
            <AnimatePresence initial={false}>
              {fan.map((p, i) => {
                const mid = i - (fan.length - 1) / 2;
                return (
                  <motion.div
                    key={p.slug}
                    className="skills-card"
                    style={{ zIndex: 10 - i, transformPerspective: 1100 }}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 140, rotateZ: 0, rotateY: 0, scale: 0.86 }}
                    animate={{
                      opacity: 1,
                      x: `${mid * 15}%`,
                      y: i * 30 - fan.length * 12,
                      rotateZ: mid * 7,
                      rotateY: -mid * 9,
                      scale: 1 - i * 0.05,
                    }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.14 } }}
                    transition={{ type: "spring", stiffness: 230, damping: 25, delay: reduced ? 0 : i * 0.045 }}
                  >
                    <ProjectCover project={p} />
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {!fan.length && <p className="skills-none">{skill}</p>}
          </div>
          <div className="skills-list" aria-live="polite">
            {SKILL_NOTES[skill] && <p className="hand skills-note">{SKILL_NOTES[skill]}</p>}
            <p>
              <strong>{skill}</strong>{" "}
              {used.length
                ? `went into ${used.length} project${used.length > 1 ? "s" : ""} here`
                : "doesn't have a project on this site yet."}
            </p>
            <ul>
              {used.map((p) => (
                <li key={p.slug}>
                  <Link to={`/work/${p.slug}`}>
                    <span className="sweep">{p.name}</span>
                    <small>{p.noun}</small>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
