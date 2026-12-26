import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowRight, Cloud, Mic, Music, Square, Tv, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { EXPERIENCE, SITE } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { LETTER_EVENT, SLEEP_EVENT, toggleSong, useSong } from "../../lib/song";
import { Magnetic } from "../motion/Magnetic";
import { VenomButton } from "../motion/VenomButton";
import { FeelRight } from "./FeelRight";
import type { Letters } from "./letters/scene";

const photo = "/assets/images/web/profile";

/** On the wall at night. The torch switches them on. Their places are in hero.css. */
const SIGNS: { id: string; icon: LucideIcon; says: string }[] = [
  { id: "next", icon: Cloud, says: "I'm learning AWS and Kubernetes next." },
  { id: "mic", icon: Mic, says: "I volunteered at TEDx Lonavala." },
  { id: "tv", icon: Tv, says: "My own TV was slow, so I sped it up." },
];

/**
 * Varsha in front of their own wall. The headline is written on it, and once the page is quiet the words become solid letters.
 * By day the pointer carries the lamp. With the lights off it carries a torch.
 */
export function Hero() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const still = useReducedMotionPref();
  const root = useRef<HTMLElement>(null);
  const person = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLButtonElement>(null);
  const aim = useRef<(x: number, y: number) => void>(() => {});
  const words = useRef<HTMLSpanElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const letters = useRef<Letters | null>(null);
  const lamp = useRef({ x: 0, y: 0, lean: 0 });
  const night = useRef(dark);
  const [solid, setSolid] = useState(false);
  /** The signs the torch has been on. */
  const [lit, setLit] = useState<string[]>([]);
  const playing = useSong();
  useEffect(() => {
    const el = root.current!;
    const box = person.current!;
    let W = 0, H = 0, px = 0, py = 0, pw = 0, ph = 0;
    let signs: { id: string; el: HTMLElement; x: number; y: number }[] = [];
    let frame = 0;
    let steered = false;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };

    const measure = () => {
      const r = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      W = r.width; H = r.height; px = b.left - r.left; py = b.top - r.top; pw = b.width; ph = b.height;
      signs = [...el.querySelectorAll<HTMLElement>(".hero-signs li")].map((li) => {
        const q = li.firstElementChild!.getBoundingClientRect();
        return { id: li.dataset.at!, el: li, x: q.left - r.left + q.width / 2, y: q.top - r.top + q.height / 2 };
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
      set("--sy", Math.max(0, Math.min(1, (cy - at.y) / H)) * pw * 0.16);
      const lean = ((at.x - W / 2) / W) * -16;
      set("--lean", lean);
      lamp.current = { x: at.x, y: at.y, lean };
      letters.current?.aim(at.x, at.y, lean);
    };

    const tick = () => {
      frame = 0;
      const ease = dark ? 0.2 : 0.09;
      at.x += (to.x - at.x) * (still ? 1 : ease);
      at.y += (to.y - at.y) * (still ? 1 : ease);
      draw();
      const beam = Math.min(330, W * 0.5);
      for (const s of signs) {
        const far = Math.hypot(s.x - at.x, s.y - at.y);
        s.el.style.setProperty("--beam", Math.max(0, 1 - far / beam).toFixed(2));
        if (steered && far < Math.min(90, W * 0.12)) setLit((was) => (was.includes(s.id) ? was : [...was, s.id]));
      }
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
  }, [dark, still]);

  useEffect(() => {
    night.current = dark;
    letters.current?.dim(dark);
  }, [dark]);

  // The words are on the page from the start. The solid ones come once nothing else is waiting.
  useEffect(() => {
    let gone = false;
    const hang = async () => {
      await document.fonts?.ready;
      const { hangLetters } = await import("./letters/scene");
      if (gone) return;
      const all = await hangLetters({
        holder: wall.current!, words: words.current!, floor: person.current!, dark: night.current, calm: still,
        onLost: () => setSolid(false),
        onBack: () => setSolid(true),
      });
      if (gone) return all.close();
      letters.current = all;
      all.dim(night.current);
      all.aim(lamp.current.x, lamp.current.y, lamp.current.lean);
      setSolid(true);
      let told = true;
      try {
        told = sessionStorage.getItem("dot-fell") !== null;
        sessionStorage.setItem("dot-fell", "1");
      } catch {
        // Then it stays on its nail.
      }
      all.rise(!told);
    };
    const start = () => void hang().catch(() => {}); // Without 3D the words stay as they are.
    const idle = window.requestIdleCallback?.(start, { timeout: 1500 });
    const timer = idle === undefined ? window.setTimeout(start, 600) : 0;
    return () => {
      gone = true;
      if (idle !== undefined) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
      letters.current?.close();
      letters.current = null;
      setSolid(false);
    };
  }, [still]);

  useEffect(() => {
    const ring = (e: Event) => letters.current?.ring((e as CustomEvent<number>).detail);
    const sleep = (e: Event) => letters.current?.sleep((e as CustomEvent<boolean>).detail);
    window.addEventListener(LETTER_EVENT, ring);
    window.addEventListener(SLEEP_EVENT, sleep);
    return () => {
      window.removeEventListener(LETTER_EVENT, ring);
      window.removeEventListener(SLEEP_EVENT, sleep);
    };
  }, []);

  const follow = (e: PointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    aim.current(x, y);
    if (e.type !== "pointermove" || e.pointerType !== "mouse" || e.buttons) return;
    const free = e.target instanceof Element && !e.target.closest("a, button, .hero-two, .hero-under");
    root.current!.classList.toggle("is-over", free && !!letters.current?.over(x, y));
  };

  const take = (e: PointerEvent) => {
    follow(e);
    const el = root.current!;
    const r = el.getBoundingClientRect();
    if (e.button || !e.isPrimary || (e.target instanceof Element && e.target.closest("a, button, .hero-two, .hero-under"))) return;
    if (!letters.current?.grab(e.clientX - r.left, e.clientY - r.top)) return;
    e.preventDefault();
    const { pointerId, clientX, clientY } = e;
    let far = 0;
    el.classList.add("is-holding");
    const carry = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== pointerId) return;
      const q = el.getBoundingClientRect();
      far = Math.max(far, Math.hypot(m.clientX - clientX, m.clientY - clientY));
      letters.current?.carry(m.clientX - q.left, m.clientY - q.top);
    };
    const drop = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", carry);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      el.classList.remove("is-holding");
      // A finger that starts to scroll puts the letter down gently.
      letters.current?.drop(far < 6 && m.type === "pointerup");
    };
    window.addEventListener("pointermove", carry);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
  };

  const flip = () => {
    const r = plate.current!.getBoundingClientRect();
    toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  return (
    <section ref={root} className={`hero ${solid ? "is-solid" : ""}`} aria-labelledby="hero-title" onPointerMove={follow} onPointerDown={take}>
      <div className="hero-pool" aria-hidden="true" />

      <h1 id="hero-title">
        <span ref={words} className="hero-one">
          <span>Building is</span> <span>exciting.</span>{" "}
        </span>
        <span className="hero-two">
          <span>
            Making it feel <FeelRight />
          </span>{" "}
          <span>is my favorite part.</span>
        </span>
      </h1>

      <div ref={wall} className="hero-letters" aria-hidden="true" />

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
          <span className="hero-short">{dark ? "Turn on" : "Turn off"}</span>
        </span>
      </div>

      {dark && (
        <ul className="hero-signs">
          {SIGNS.map(({ id, icon: Icon, says }) => (
            <li key={id} data-at={id} className={lit.includes(id) ? "is-lit" : ""}>
              <Icon strokeWidth={1.6} aria-hidden="true" />
              <span>{says}</span>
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
          <button type="button" className="link" onClick={toggleSong}>
            {playing ? <Square size={16} fill="currentColor" aria-hidden="true" /> : <Music size={18} aria-hidden="true" />}
            <span className="sweep is-on">{playing ? "Stop playing" : "Play this page"}</span>
          </button>
        </div>
      </div>

    </section>
  );
}
