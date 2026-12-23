import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { Link } from "react-router-dom";
import { EXPLODED, getProject } from "../../data/portfolio";
import { useLowScreen, useReducedMotionPref } from "../../hooks/useCapabilities";

/**
 * Exploded View: scroll pulls one GreenGrid feature apart into the four layers
 * it is made of. Each layer can also be picked directly.
 */
export function Exploded() {
  const root = useRef<HTMLElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const low = useLowScreen();
  const reduced = useReducedMotionPref();
  const still = reduced || low;
  const project = getProject(EXPLODED.project)!;
  const { scrollYProgress } = useScroll({ target: root, offset: ["start start", "end end"] });
  const count = EXPLODED.layers.length;

  useEffect(() => {
    stack.current?.style.setProperty("--open", still ? "1" : "0");
  }, [still]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (still) return;
    const open = Math.min(1, Math.max(0, (p - 0.04) / 0.22));
    stack.current?.style.setProperty("--open", String(open * open * (3 - 2 * open)));
    setActive(Math.min(count - 1, Math.max(0, Math.floor(((p - 0.12) / 0.84) * count))));
  });

  const pick = (i: number) => {
    const el = root.current!;
    const room = el.offsetHeight - window.innerHeight;
    if (still || room < 200) return setActive(i);
    const p = 0.12 + ((i + 0.5) / count) * 0.84;
    window.scrollTo({ top: el.offsetTop + room * p, behavior: "smooth" });
  };

  return (
    <section ref={root} className="exploded" data-still={still || undefined}>
      <div className="exploded-stick">
        <div className="wrap exploded-grid">
          <div className="exploded-copy">
            <h2 className="h-lg">One button, taken apart.</h2>
            <p className="lead">
              Saving a problem in <Link to="/work/greengrid">GreenGrid</Link> looks like a single tap. I built all four
              layers underneath it, and I like working on every one of them.
            </p>
            <ol>
              {EXPLODED.layers.map((layer, i) => (
                <li key={layer.id} className={i === active ? "is-on" : ""}>
                  <button type="button" aria-expanded={i === active} onClick={() => pick(i)}>
                    {layer.title}
                  </button>
                  <div className="exploded-body">
                    <div>
                      <p>{layer.body}</p>
                      <p className="exploded-tools">{layer.tools}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="exploded-stage" aria-hidden="true">
            <div ref={stack} className="exploded-stack">
              {EXPLODED.layers.map((layer, i) => (
                <div key={layer.id} className={`plate plate-${layer.id} ${i === active ? "is-on" : ""}`} style={{ ["--i" as string]: i }}>
                  {"lines" in layer ? (
                    <ul>
                      {layer.lines.map(([a, b]) => (
                        <li key={b}>
                          <b>{a}</b>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <img src={project.gallery[2].src} alt="" loading="lazy" decoding="async" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
