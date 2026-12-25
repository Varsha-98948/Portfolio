import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowRight, Brain, Quote, Tv, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { EXPERIENCE, SITE } from "../../data/portfolio";
import { useCoarsePointer, useReducedMotionPref } from "../../hooks/useCapabilities";
import { Magnetic } from "../motion/Magnetic";
import { VenomButton } from "../motion/VenomButton";
import { FeelRight } from "./FeelRight";

const photo = "/assets/images/web/profile";

/** What is hidden on the wall once the lights are off, and told nowhere else on this page. Their places are in hero.css. */
const SIGNS: { id: string; icon: LucideIcon; short: string; says: string }[] = [
  { id: "brain", icon: Brain, short: "Brainathon", says: "I was still at school when I placed in the top 10 percentile of Brainathon." },
  { id: "learner", icon: Quote, short: "Keen learner", says: "My AI internship certificate calls me “an energetic and a keen learner”." },
  { id: "tv", icon: Tv, short: "My slow TV", says: "My own TV was painfully slow, so I connected to it and sped it up." },
];

/**
 * Varsha in front of their own wall, with the headline written on it.
 * By day the pointer carries the lamp. With the lights off it carries a torch, and the wall has things to find.
 */
export function Hero() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const still = useReducedMotionPref();
  const touch = useCoarsePointer();
  const root = useRef<HTMLElement>(null);
  const person = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLButtonElement>(null);
  const aim = useRef<(x: number, y: number) => void>(() => {});
  const [found, setFound] = useState<string[]>([]);
  const [last, setLast] = useState("");
  const [told, setTold] = useState(false);
  const all = found.length === SIGNS.length;

  const find = useCallback((id: string) => {
    setFound((was) => (was.includes(id) ? was : [...was, id]));
    setLast(id);
  }, []);

  // The last thing gets read before the ending takes its place.
  useEffect(() => {
    if (!all) return;
    const timer = window.setTimeout(() => setTold(true), 2800);
    return () => window.clearTimeout(timer);
  }, [all]);

  useEffect(() => {
    const el = root.current!;
    const box = person.current!;
    let W = 0, H = 0, px = 0, py = 0, pw = 0, ph = 0;
    let spots: { id: string; li: HTMLElement; x: number; y: number }[] = [];
    let frame = 0;
    let steered = false;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };

    const measure = () => {
      const r = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      W = r.width; H = r.height; px = b.left - r.left; py = b.top - r.top; pw = b.width; ph = b.height;
      spots = [...el.querySelectorAll<HTMLElement>("[data-sign]")].map((s) => {
        const q = s.getBoundingClientRect();
        return { id: s.dataset.sign!, li: s.parentElement!, x: q.left - r.left + q.width / 2, y: q.top - r.top + q.height / 2 };
      });
    };

    const draw = () => {
      const cx = px + pw / 2;
      const cy = py + ph * 0.3;
      const set = (name: string, value: number, unit = "px") => el.style.setProperty(name, value.toFixed(1) + unit);
      set("--x", at.x);
      set("--y", at.y);
      set("--px", at.x - px);
      set("--py", at.y - py);
      // The shadow falls away from the light, and further when the light is further to the side.
      set("--sx", Math.max(-1, Math.min(1, (cx - at.x) / (W * 0.6))) * pw * 0.3);
      set("--sy", Math.max(-0.5, Math.min(1, (cy - at.y) / H)) * pw * 0.16);
      set("--lean", ((at.x - W / 2) / W) * -16);
    };

    const tick = () => {
      frame = 0;
      const ease = dark ? 0.2 : 0.09;
      at.x += (to.x - at.x) * (still ? 1 : ease);
      at.y += (to.y - at.y) * (still ? 1 : ease);
      draw();
      if (dark && steered) {
        const reach = Math.min(74, W * 0.09);
        for (const s of spots) if (Math.hypot(s.x - at.x, s.y - at.y) < reach) find(s.id);
      }
      // The edge of the beam already gives a sign away before the middle lights it.
      const beam = Math.min(330, W * 0.42);
      for (const s of spots) s.li.style.setProperty("--beam", Math.max(0, 1 - Math.hypot(s.x - at.x, s.y - at.y) / beam).toFixed(2));
      if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.3) wake();
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const rest = () => {
      to.x = dark ? px + pw * 0.5 : Math.min(W * 0.3, px * 0.7);
      to.y = dark ? py + ph * 0.22 : H * 0.3;
    };

    measure();
    // By day the lamp swings in from the side. At night the torch comes from the switch.
    if (dark && plate.current) {
      const r = el.getBoundingClientRect();
      const s = plate.current.getBoundingClientRect();
      at.x = s.left - r.left + s.width / 2;
      at.y = s.top - r.top + s.height / 2;
    } else {
      at.x = W * 1.05;
      at.y = H * 0.1;
    }
    rest();
    draw();
    wake();

    aim.current = (x, y) => {
      steered = true;
      to.x = x;
      to.y = y;
      wake();
    };
    const resized = new ResizeObserver(() => {
      measure();
      if (!steered) rest();
      wake();
    });
    resized.observe(el);
    document.fonts?.ready.then(() => { measure(); wake(); });
    return () => {
      cancelAnimationFrame(frame);
      frame = -1;
      resized.disconnect();
      aim.current = () => {};
    };
  }, [dark, still, find]);

  const follow = (e: PointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    aim.current(e.clientX - r.left, e.clientY - r.top);
  };

  const flip = () => {
    const r = plate.current!.getBoundingClientRect();
    toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  const sign = SIGNS.find((s) => s.id === last);

  return (
    <section ref={root} className={`hero ${dark && all ? "is-all" : ""}`} aria-labelledby="hero-title" onPointerMove={follow} onPointerDown={follow}>
      <div className="hero-pool" aria-hidden="true" />

      <h1 id="hero-title">
        <span className="hero-one">
          <span>Building is</span> <span>exciting.</span>{" "}
        </span>
        <span className="hero-two">
          <span>
            Making it feel <FeelRight />
          </span>{" "}
          <span>is my favorite part.</span>
        </span>
      </h1>

      <div ref={person} className="hero-person">
        <img className="hero-shadow" src={`${photo}/varsha-shadow.webp`} alt="" draggable={false} />
        <span className="hero-figure">
          <img
            src={`${photo}/varsha-cutout.webp`}
            alt="Varsha, smiling, with long dark wavy hair and a navy, sand and mustard sweater"
            width={524}
            height={856}
            fetchPriority="high"
            draggable={false}
          />
          {dark && <img className="hero-lit" src={`${photo}/varsha-cutout.webp`} alt="" draggable={false} />}
        </span>
      </div>

      <div className="hero-switch">
        <i data-perch />
        <button ref={plate} type="button" role="switch" aria-checked={!dark} aria-label="Lights" onClick={flip}>
          <span className="hero-rocker" />
        </button>
        <span aria-hidden="true">
          <span className="hero-long">{dark ? "Turn on the lights" : "Turn off the lights"}</span>
          <span className="hero-short">{dark ? "Lights on" : "Lights off"}</span>
        </span>
      </div>

      {dark && (
        <ul className="hero-signs" aria-label="Things hidden on the wall">
          {SIGNS.map(({ id, icon: Icon, short, says }, i) => (
            <li key={id} data-at={id} className={found.includes(id) ? "is-found" : ""}>
              <button
                type="button"
                data-sign={id}
                aria-label={found.includes(id) ? short : `Hidden thing ${i + 1} of ${SIGNS.length}`}
                onClick={() => find(id)}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  const r = root.current!.getBoundingClientRect();
                  const s = e.currentTarget.getBoundingClientRect();
                  aim.current(s.left - r.left + s.width / 2, s.top - r.top + s.height / 2);
                }}
              >
                <Icon strokeWidth={1.6} aria-hidden="true" />
              </button>
              <span aria-hidden="true">{says}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="hero-under">
        <p className="hero-lead">
          I'm Varsha, a computer engineering student in {SITE.location.split(",")[0]}, a software developer and a product
          and UI/UX enthusiast. I turn ideas into web and Android apps that people enjoy using.
        </p>
        <Link to="/about#path" className="hero-now">
          <span className="sweep">
            <strong>
              {EXPERIENCE[0].role} | {EXPERIENCE[0].organization}
            </strong>
            , <span className="keep">{EXPERIENCE[0].period}</span>
          </span>
        </Link>
        <div className="hero-actions">
          <Magnetic>
            <VenomButton to="/work">
              Explore the work <ArrowRight size={18} className="nudge" aria-hidden="true" />
            </VenomButton>
          </Magnetic>
          <Link to="/resume" className="link">
            <span className="sweep is-on">My resume</span>
          </Link>
        </div>
      </div>

      {/* Always here, so a screen reader hears it when the words appear. */}
      <div className={`hero-found ${dark ? "is-dark" : ""}`} role="status">
        {dark && (
          <>
            <span className="hero-dots" aria-hidden="true">
              {SIGNS.map((s) => (
                <i key={s.id} className={found.includes(s.id) ? "is-on" : ""} />
              ))}
            </span>
            {told ? (
              <p key="told">
                That's all three. Now you know more about me than my resume says.{" "}
                <Link to="/contact" state={{ subject: "I found all three" }} className="sweep is-on">
                  Tell me you found them
                </Link>
              </p>
            ) : (
              <p key={last}>
                {sign ? (
                  <>
                    <span className="hero-says">{sign.says}</span>
                    <span className="hero-left" aria-hidden="true">
                      {["That's all of them.", "One more to find.", "Two more to find."][SIGNS.length - found.length]}
                    </span>
                  </>
                ) : touch ? (
                  "The lights are off. Slide or tap across the wall to find three things about me."
                ) : (
                  "The lights are off and you have the torch. Three things about me are hidden on this wall."
                )}
              </p>
            )}
            <span className="sr-only">
              Found {found.length} of {SIGNS.length}
            </span>
          </>
        )}
      </div>
    </section>
  );
}
