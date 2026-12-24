import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SKILL_GROUPS, SKILL_NOTES } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { LEARNING_NEXT, projectsWith } from "../../lib/aion/match";

const KNOWN = SKILL_GROUPS.flatMap((g) => g.items);
/** Only tools with a project or a note to show can be picked. The rest are just listed. */
const canPick = (s: string) => projectsWith(s).length > 0 || (s in SKILL_NOTES && !LEARNING_NEXT.includes(s));
/** Enough project names for one quiet line. */
const NAMED = 5;

/** The tool's name. Its letters turn over one after another, like the slats on the photo. */
function Word({ skill, still }: { skill: string; still: boolean }) {
  // The part in brackets is detail, so it goes under the name instead of stretching it.
  const [name, detail] = skill.split(/ \((.+)\)/);
  return (
    <p className="skills-word" style={{ "--long": Math.max(7, name.length) } as CSSProperties}>
      <span className="sr-only">{skill}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={skill}
          aria-hidden="true"
          initial={{ opacity: still ? 0 : 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: still ? 0.2 : 0.07 } }}
        >
          {[...name].map((letter, i) => (
            <motion.span
              key={i}
              className="skills-letter"
              initial={still ? false : { rotateY: -105, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 19, delay: still ? 0 : i * 0.028 }}
            >
              {letter === " " ? "\u00a0" : letter}
            </motion.span>
          ))}
          {detail && <small>{detail}</small>}
        </motion.span>
      </AnimatePresence>
    </p>
  );
}

/** What each tool is for in Varsha's hands. Point at one to read it, press it to keep it. */
export function Skills() {
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const still = useReducedMotionPref();
  const [over, setOver] = useState("");
  const wait = useRef(0);
  const asked = new URLSearchParams(search).get("skill");
  const kept = KNOWN.find((s) => s.toLowerCase() === asked?.toLowerCase()) ?? "React";
  const skill = over || kept;
  const used = projectsWith(skill);

  const pick = (next: string) => {
    const params = new URLSearchParams(search);
    params.set("skill", next);
    navigate({ search: params.toString(), hash }, { replace: true, preventScrollReset: true });
  };
  // A short wait, so crossing the list on the way somewhere else doesn't flick through every name.
  const point = (e: PointerEvent, next: string) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(wait.current);
    wait.current = window.setTimeout(() => setOver(next), 70);
  };
  useEffect(() => () => window.clearTimeout(wait.current), []);

  return (
    <section
      id="skills"
      className="skills"
      aria-labelledby="skills-title"
      // The last one pointed at stays, so its links can be reached.
      onPointerLeave={(e) => point(e, "")}
    >
      <div className="wrap">
        <div className="skills-head">
          <h2 id="skills-title">The stuff I build with</h2>
          <p>
            The tools that helped me go from “what if I built this?” to “okay, it actually works.” Pick one to see what I
            use it for.
          </p>
        </div>

        <div className="skills-read">
          <Word skill={skill} still={still} />
          <div className="skills-use" aria-live="polite">
            <p className="skills-note">{SKILL_NOTES[skill] ?? "Part of my toolkit"}</p>
            {used.length > 0 && (
              <p className="skills-where">
                {skill === "GitHub" ? "Keeps the source of " : "Used in "}
                {used.slice(0, NAMED).map((p, i, all) => (
                  <span key={p.slug}>
                    {i > 0 && (i === all.length - 1 && used.length <= NAMED ? " and " : ", ")}
                    <Link to={`/work/${p.slug}`}>{p.name}</Link>
                  </span>
                ))}
                {used.length > NAMED && (
                  <>
                    {" "}
                    and <Link to="/work">more of my work</Link>
                  </>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="skills-groups">
          {SKILL_GROUPS.map((g) => (
            <div key={g.title}>
              <h3>{g.title}</h3>
              <ul>
                {g.items.map((s) => (
                  <li key={s}>
                    {canPick(s) ? (
                      <button
                        type="button"
                        aria-pressed={s === kept}
                        onClick={() => pick(s)}
                        onPointerEnter={(e) => point(e, s)}
                        onPointerLeave={() => window.clearTimeout(wait.current)}
                      >
                        <span className={`sweep ${s === kept ? "is-on" : ""}`}>{s}</span>
                      </button>
                    ) : (
                      // Search can still link here, so it can still be the current one.
                      <span className="skills-plain" aria-current={s === kept || undefined}>
                        {s}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
