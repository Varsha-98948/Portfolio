import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { SELECTED_PROJECTS, SKILL_GROUPS, SKILL_NOTES, getProject, projectsUsing } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { projectsWith } from "../../lib/aion/match";
import { ProjectCover, projectVars } from "../ProjectCover";
import { Wordmark } from "../Wordmark";
import type { Toybox } from "./toybox/toybox";

const KNOWN = SKILL_GROUPS.flatMap((g) => g.items);
/** Enough project names for one quiet line. */
const NAMED = 4;

/** Every tool is a block. Throw them about, press one to read what it's for, or have them build a project. */
export function Skills() {
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const still = useReducedMotionPref();
  const stage = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const pool = useRef<HTMLDivElement>(null);
  const rise = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const say = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLElement>());
  const titles = useRef(new Map<string, HTMLElement>());
  const toybox = useRef<Toybox | null>(null);
  /** Fixed is live without the physics. Plain is a list, for when nothing could be loaded. */
  const [state, setState] = useState<"wait" | "live" | "fixed" | "plain">("wait");
  const [tidy, setTidy] = useState(false);
  const [wanted, setWanted] = useState<string | null>(null);
  const [built, setBuilt] = useState<string | null>(null);

  const asked = new URLSearchParams(search).get("skill");
  const skill = KNOWN.find((s) => s.toLowerCase() === asked?.toLowerCase());
  const used = skill ? projectsWith(skill) : [];
  const done = getProject(built ?? undefined);

  const now = useRef({ skill, wanted, theme });
  useLayoutEffect(() => {
    now.current = { skill, wanted, theme };
  });

  useEffect(() => {
    const el = stage.current!;
    const parts = {
      stage: el, room: room.current!, front: front.current!, pool: pool.current!, rise: rise.current!, sign: sign.current!,
      buttons: buttons.current, titles: titles.current,
    };
    const top = head.current!;
    const note = say.current!;
    let gone = false;
    let box: Toybox | null = null;
    /** Moves the page only as far as it takes to see what was built, so the buttons stay where they are if they can. */
    const show = () => {
      const up = rise.current!.getBoundingClientRect().top - 74;
      const down = sign.current!.getBoundingClientRect().bottom - window.innerHeight;
      if (up < 0 || down > 0) window.scrollBy({ top: up < 0 ? up : down, behavior: still ? "instant" : "smooth" });
    };
    // The blocks, their logos and the physics are only fetched when someone gets near them.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        const physics = still ? null : import("matter-js").then((m) => m.default).catch(() => null);
        const fonts = document.fonts?.load("20px Rakkas").catch(() => {});
        Promise.all([import("./toybox/toybox"), physics, fonts])
          .then(([{ createToybox }, M]) => {
            if (gone) return;
            box = createToybox({
              ...parts,
              // On a wide screen what a block is for is written on the wall too.
              under: () => Math.max(top.offsetTop + top.offsetHeight, note.offsetTop < el.offsetHeight ? note.offsetTop + note.offsetHeight : 0),
              physics: M,
              still,
              dark: now.current.theme === "dark",
              onTidy: setTidy,
              onBuilt: (slug) => {
                setBuilt(slug);
                if (!slug) return setWanted(null);
                show();
              },
            });
            box.choose(now.current.skill ?? "");
            if (now.current.wanted) box.build(now.current.wanted);
            toybox.current = box;
            setTidy(still || !M);
            setState(M ? "live" : "fixed");
          })
          .catch(() => !gone && setState("plain"));
      },
      { rootMargin: "700px 0px" }
    );
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      box?.destroy();
      toybox.current = null;
      setState("wait");
      setBuilt(null);
    };
  }, [still]);

  // The pile is for playing with. Left alone for a moment it sorts itself, so that it can be read.
  useEffect(() => {
    if (state !== "live") return;
    const el = stage.current!;
    let timer = 0;
    const stay = () => {
      window.clearTimeout(timer);
      seen.disconnect();
    };
    const seen = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (!entry.isIntersecting) return;
        timer = window.setTimeout(() => {
          stay();
          toybox.current?.setTidy(true);
          setTidy(true);
        }, 3400);
      },
      { threshold: 0.45 }
    );
    seen.observe(el);
    const room = el.parentElement!;
    room.addEventListener("pointerdown", stay);
    room.addEventListener("keydown", stay);
    return () => {
      stay();
      room.removeEventListener("pointerdown", stay);
      room.removeEventListener("keydown", stay);
    };
  }, [state]);

  useLayoutEffect(() => toybox.current?.setDark(theme === "dark"), [theme]);
  useEffect(() => toybox.current?.choose(skill ?? ""), [skill]);

  const pick = (next: string, byKey: boolean) => {
    if (!byKey && toybox.current?.wasDragged()) return;
    const params = new URLSearchParams(search);
    params.set("skill", next);
    navigate({ search: params.toString(), hash }, { replace: true, preventScrollReset: true });
  };
  const make = (slug: string) => {
    const next = slug === wanted ? null : slug;
    setBuilt(null);
    setWanted(next);
    toybox.current?.build(next);
  };
  const toss = () => {
    if (!toybox.current) return;
    // Tidying puts the project away too, so every block goes back to its own pile.
    if (!tidy && wanted) {
      setBuilt(null);
      setWanted(null);
      toybox.current.build(null);
    }
    toybox.current.setTidy(!tidy);
    setTidy(!tidy);
  };
  const hint = (slug: string | null) =>
    toybox.current?.hint(slug && slug !== wanted ? KNOWN.filter((s) => projectsUsing(s).some((p) => p.slug === slug)) : null);

  return (
    <section id="skills" className={`skills is-${state}`} aria-labelledby="skills-title">
      <div ref={stage} className="skills-stage">
        <canvas ref={room} className="skills-room" aria-hidden="true" />
        <div ref={pool} className="skills-pool" aria-hidden="true" />
        <div ref={rise} className="skills-rise">
          <AnimatePresence>
            {done && (
              <motion.div
                key={done.slug}
                className="skills-cover"
                initial={{ y: still ? 0 : "104%" }}
                animate={{ y: 0 }}
                exit={{ y: still ? 0 : "104%", transition: { duration: still ? 0 : 0.24, ease: "easeIn" } }}
                transition={{ type: "spring", stiffness: 170, damping: 19 }}
              >
                <ProjectCover project={done} eager />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <canvas ref={front} className="skills-front" aria-hidden="true" />

        <div ref={head} className="skills-head">
          <h2 id="skills-title">The stuff I build with</h2>
        </div>

        <div className="skills-pile">
          {SKILL_GROUPS.map((g) => (
            <div key={g.title} role="group" aria-label={g.title}>
              <h3 ref={(el) => void (el ? titles.current.set(g.title, el) : titles.current.delete(g.title))}>
                <span>{g.title}</span>
              </h3>
              {g.items.map((s) => (
                <button
                  key={s}
                  ref={(el) => void (el ? buttons.current.set(s, el) : buttons.current.delete(s))}
                  type="button"
                  data-tool
                  aria-pressed={s === skill}
                  onClick={(e) => pick(s, e.detail === 0)}
                >
                  <span>{s}</span>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div ref={sign} className="skills-plate" aria-live="polite">
          {done ? (
            <Link to={`/work/${done.slug}`} className="skills-open">
              <Wordmark project={done} />
              <span>
                See the project <ArrowUpRight size={18} aria-hidden="true" />
              </span>
            </Link>
          ) : (
            <p aria-hidden="true">{wanted ? "" : "It gets built here"}</p>
          )}
        </div>
      </div>

      <div ref={say} className="skills-say" aria-live="polite">
        {done ? (
          <>
            <p className="skills-name">{done.name}</p>
            <p className="skills-note is-long">{done.description}</p>
            <p className="skills-note is-short">{done.noun}.</p>
          </>
        ) : skill ? (
          <>
            <p className="skills-name">{skill}</p>
            <p className="skills-note">{SKILL_NOTES[skill]}</p>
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
                    and <Link to="/work">more</Link>
                  </>
                )}
              </p>
            )}
          </>
        ) : (
          <p className="skills-ask">
            {still ? "Press a block to see what I use it for." : "Throw them around. Press one to see what I use it for."}
          </p>
        )}
      </div>

      <div className="skills-rail">
        <div className="skills-picks" role="group" aria-label="Build a project">
          <p>Build one of my projects</p>
          {SELECTED_PROJECTS.map((p) => (
            <button
              key={p.slug}
              type="button"
              style={projectVars(p)}
              aria-pressed={p.slug === wanted}
              onClick={() => make(p.slug)}
              onPointerEnter={(e) => e.pointerType === "mouse" && hint(p.slug)}
              onPointerLeave={() => hint(null)}
              onFocus={() => hint(p.slug)}
              onBlur={() => hint(null)}
            >
              <span className="sr-only">Build </span>
              <Wordmark project={p} />
            </button>
          ))}
        </div>
        {!still && state !== "fixed" && (
          <button type="button" className="skills-tidy" onClick={toss}>
            {tidy ? "Mess it up" : "Tidy up"}
          </button>
        )}
      </div>
    </section>
  );
}
