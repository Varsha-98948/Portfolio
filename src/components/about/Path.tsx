import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CERTIFICATES, EDUCATION, EXPERIENCE, LEADERSHIP } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { FLIGHT_EVENT, type Flight } from "../../lib/aion/flight";
import { makeRope, pushRope, ropePath, stepRope, STEP, type Rope } from "../../lib/rope";
import { RoleAt } from "../RoleAt";

const DATES = EXPERIENCE.length + EDUCATION.length;

/** What is on the back of a badge, where there is a certificate for it. */
const BACKS: Record<string, string> = {
  "Engineer's Day Tech Fiesta, ISTE": "tech-fiesta-2024",
  "TEDx Lonavala": "tedx-lonavala",
  "Engineer's Day Tech Fiesta": "tech-fiesta-2023",
};

function Bulb({ on, by, onPress }: { on: boolean; by: string; onPress: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={`Light by ${by}`} className="bulb" data-hang onClick={onPress}>
      <svg viewBox="0 0 60 96" aria-hidden="true">
        <path className="bulb-glass" d="M21 25C21 38 5 45 5 66a25 25 0 0 0 50 0C55 45 39 38 39 25Z" />
        <path className="bulb-lit" d="M21 25C21 38 5 45 5 66a25 25 0 0 0 50 0C55 45 39 38 39 25Z" />
        <path className="bulb-stem" d="M27 25l1.5 19h3L33 25M28.5 44L18 50M31.5 44L42 50" />
        <path className="bulb-wire" d="M18 50l3 21 5-23 4 25 4-25 5 23 3-21" />
        <path className="bulb-shine" d="M13 62c0-9 5-14 9-20M46 74c-2 4-5 7-9 8.5" />
        <path d="M26.5 0h7v6h-7z" fill="#3b1222" />
        <path d="M22 5h16q2 0 2 2v15H20V7q0-2 2-2z" fill="url(#path-brass)" />
        <path d="M20 11h20M20 15.5h20" stroke="#6b4312" strokeWidth="1.2" opacity=".55" />
        <rect x="17.5" y="21" width="25" height="5.5" rx="2" fill="url(#path-brass)" />
      </svg>
    </button>
  );
}

function Entry({ when, title, children, on, bulb }: { when: string; title: ReactNode; children?: ReactNode; on: boolean; bulb: ReactNode }) {
  return (
    <li className={on ? "is-on" : ""} data-date>
      <span>{when}</span>
      <h4>{title}</h4>
      {children}
      <i data-hook="bulb" />
      {bulb}
    </li>
  );
}

function Badge({ item, tone }: { item: (typeof LEADERSHIP)[number]; tone: number }) {
  const [turned, setTurned] = useState(false);
  const proof = CERTIFICATES.find((c) => c.id === BACKS[item.organization]);
  return (
    <li>
      <i data-hook="badge" />
      <button type="button" className={`badge badge-${tone}`} data-hang aria-pressed={turned} onClick={() => setTurned(!turned)}>
        <span className="badge-yaw">
          <span className="badge-card">
            <span className="badge-front">
              <span className="badge-where">{item.organization}</span>{" "}
              <strong>{item.role}</strong> {item.detail && <span className="badge-more">{item.detail}</span>}
              {item.period && <span className="badge-year">{item.period}</span>}
            </span>
            <span className="badge-back" aria-hidden={!turned}>
              {proof ? (
                <>
                  <img src={proof.thumb} alt={`Certificate: ${proof.title}`} width={proof.width} height={proof.height} loading="lazy" draggable={false} />
                  <span>{proof.description}</span>
                </>
              ) : (
                <span className="badge-ask">Ask me about this one.</span>
              )}
            </span>
          </span>
        </span>
      </button>
    </li>
  );
}

interface Hung {
  el: HTMLElement;
  /** Where the page itself puts the element, before the rope moves it. */
  home: { x: number; y: number };
  rope: Rope;
  badge: boolean;
  lines: SVGPathElement[];
  pool?: HTMLElement;
  yaw?: HTMLElement;
}

/**
 * Experience on one side, education on the other, and one cable down the wall between them with a bulb at
 * every date. It ends over the badges from everything else. All of it hangs, swings and can be pulled about.
 */
export function Path() {
  const room = useRef<HTMLDivElement>(null);
  const still = useReducedMotionPref();
  const [reached, setReached] = useState<boolean[]>(() => Array(DATES).fill(false));
  /** What someone chose for a bulb. It wins over the scroll. */
  const [chosen, setChosen] = useState<(boolean | undefined)[]>(() => Array(DATES).fill(undefined));
  const lit = reached.map((r, i) => chosen[i] ?? (still || r));
  const any = lit.some(Boolean);
  const nudge = useRef<(date: number) => void>(() => {});

  const press = (i: number) => setChosen((was) => was.map((c, k) => (k === i ? !lit[i] : c)));

  useEffect(() => {
    const el = room.current!;
    const dates = [...el.querySelectorAll<HTMLElement>("[data-date]")];
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          seen.unobserve(entry.target);
          const i = dates.indexOf(entry.target as HTMLElement);
          setReached((was) => was.map((r, k) => r || k === i));
          nudge.current(i);
        }
      },
      { rootMargin: "1000000px 0px -36% 0px" }
    );
    dates.forEach((d) => seen.observe(d));
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    const el = room.current!;
    const svg = el.querySelector<SVGSVGElement>(".path-scene svg")!;
    const strands = svg.querySelector<SVGGElement>("[data-strands]")!;
    const cords = svg.querySelector<SVGGElement>("[data-cords]")!;
    const pools = [...el.querySelectorAll<HTMLElement>(".path-pool")];
    let cables: { rope: Rope; lines: SVGPathElement[] }[] = [];
    let hung: Hung[] = [];
    let busy = new Set<Rope>();
    let frame = 0, last = 0, spare = 0;
    let near = false;
    let held: { item: Hung; point: number; id: number; x: number; y: number; dx: number; dy: number; moved: boolean } | null = null;
    let dragged = false;
    let before = { x: 0, y: 0, t: 0 };

    const line = (parent: SVGGElement, name: string) => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("class", name);
      parent.append(p);
      return p;
    };

    /** A lanyard is a loop, so it is drawn as two bands that meet at the clip. */
    const bands = (rope: Rope) => {
      const n = rope.x.length - 1;
      return [-1, 1].map((side) => {
        const x = new Float64Array(n);
        const y = new Float64Array(n);
        for (let i = 0; i < n; i++) {
          const a = Math.max(0, i - 1);
          const b = Math.min(n - 1, i + 1);
          const dx = rope.x[b] - rope.x[a];
          const dy = rope.y[b] - rope.y[a];
          const far = Math.hypot(dx, dy) || 1;
          const t = i / (n - 1);
          const wide = side * (5 + 11 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - 3 * t);
          x[i] = rope.x[i] - (dy / far) * wide;
          y[i] = rope.y[i] + (dx / far) * wide;
        }
        return ropePath({ x, y } as Rope);
      });
    };

    const drawHung = (h: Hung) => {
      const { x, y } = h.rope;
      const tip = x.length - 1;
      const cap = tip - 1;
      const turn = Math.atan2(x[cap] - x[tip], y[tip] - y[cap]);
      h.el.style.transform = `translate(${(x[cap] - h.home.x).toFixed(2)}px, ${(y[cap] - h.home.y).toFixed(2)}px) rotate(${turn.toFixed(4)}rad)`;
      if (h.badge) {
        const [left, right] = bands(h.rope);
        [left, right, left, right].forEach((d, i) => h.lines[i].setAttribute("d", d));
        const speed = (x[tip] - h.rope.ox[tip]) / STEP;
        h.yaw?.style.setProperty("--yaw", `${Math.max(-26, Math.min(26, speed * 0.03)).toFixed(1)}deg`);
      } else {
        const d = ropePath(h.rope, tip);
        h.lines.forEach((l) => l.setAttribute("d", d));
        if (h.pool) h.pool.style.transform = `translate(${x[tip].toFixed(1)}px, ${y[tip].toFixed(1)}px)`;
      }
    };
    const drawCable = (c: (typeof cables)[number]) => {
      const d = ropePath(c.rope);
      c.lines.forEach((l) => l.setAttribute("d", d));
    };

    const tick = (now: number) => {
      frame = 0;
      spare += Math.min(0.034, Math.max(0.001, (now - last) / 1000));
      last = now;
      const moved = new Set(busy);
      while (spare >= STEP) {
        spare -= STEP;
        for (const rope of busy) if (!stepRope(rope) && held?.item.rope !== rope) busy.delete(rope);
      }
      for (const c of cables) if (moved.has(c.rope)) drawCable(c);
      for (const h of hung) if (moved.has(h.rope)) drawHung(h);
      wake();
    };
    const wake = (rope?: Rope) => {
      if (rope && !still) {
        rope.calm = 0;
        busy.add(rope);
      }
      if (frame || !near || !busy.size) return;
      if (performance.now() - last > 100) last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const build = () => {
      const r = el.getBoundingClientRect();
      const at = (e: Element) => {
        const q = e.getBoundingClientRect();
        return { x: q.left - r.left + q.width / 2, y: q.top - r.top + q.height / 2 };
      };
      strands.replaceChildren();
      cords.replaceChildren();
      busy = new Set();
      held = null;
      const via = at(el.querySelector("[data-via]")!);
      const hooks = [...el.querySelectorAll<HTMLElement>("[data-hang]")].map((t) => t.parentElement!.querySelector<HTMLElement>("[data-hook]")!).map((h) => ({ el: h, badge: h.dataset.hook === "badge", ...at(h) }));
      const dates = hooks.filter((h) => !h.badge);

      hung = hooks.map((h) => {
        const thing = h.el.parentElement!.querySelector<HTMLElement>("[data-hang]")!;
        const q = h.el.parentElement!.getBoundingClientRect();
        const cord = parseFloat(getComputedStyle(h.el).getPropertyValue("--cord"));
        const n = h.badge ? 9 : 5;
        const rope = makeRope(n, cord, h);
        // The last link is the thing itself, so it turns like something solid.
        const tall = thing.offsetHeight * (h.badge ? 0.8 : 0.68);
        rope.link.fill(cord / (n - 2));
        rope.link[n - 2] = tall;
        rope.ease[n - 1] = h.badge ? 0.1 : 0.16;
        rope.ease[n - 2] = h.badge ? 0.3 : 0.5;
        for (let i = 1; i < n; i++) rope.y[i] = rope.oy[i] = rope.y[i - 1] + rope.link[i - 1];
        const tone = thing.className.match(/badge-\d/)?.[0] ?? "";
        const names = h.badge ? ["band-shade", "band-shade", `band band-far ${tone}`, `band ${tone}`] : ["cord-shade", "cord"];
        return {
          el: thing,
          home: { x: q.left - r.left + thing.offsetWidth / 2, y: q.top - r.top },
          rope,
          badge: h.badge,
          lines: names.map((name) => line(cords, name)),
          pool: pools[dates.indexOf(h)],
          yaw: thing.querySelector<HTMLElement>(".badge-yaw") ?? undefined,
        };
      });

      // Down through the dates to the badges. One row hangs from its middle, like a garland. More rows
      // are followed one after the other, turning round at the end of each.
      const rows: (typeof hooks)[] = [];
      for (const h of hooks.filter((b) => b.badge)) {
        const row = rows.find((o) => Math.abs(o[0].y - h.y) < 30);
        if (row) row.push(h);
        else rows.push([h]);
      }
      rows.forEach((row, i) => row.sort((a, b) => (i % 2 ? b.x - a.x : a.x - b.x)));
      const plug = at(el.querySelector("[data-plug]")!);
      const way = [plug, ...[...dates].sort((a, b) => a.y - b.y), via];
      const spans: { x: number; y: number }[][] = [];
      const run = (stops: typeof way) => stops.slice(1).forEach((b, i) => spans.push([stops[i], b]));
      if (rows.length === 1) {
        const [row] = rows;
        const mid = row.length >> 1;
        run([...way, ...row.slice(mid)]);
        run(row.slice(0, mid + 1));
      } else run([...way, ...rows.flat()]);
      cables = spans.map(([a, b]) => {
        const far = Math.hypot(b.x - a.x, b.y - a.y);
        const level = Math.abs(b.x - a.x) / far;
        const rope = makeRope(Math.max(8, Math.round(far / 20)), far * (level < 0.4 ? 1.025 : 1.1 - level * 0.055) + 3, a, b);
        return { rope, lines: ["cable-shade", "cable", "cable-braid"].map((name) => line(strands, name)) };
      });

      // It is already hanging when someone arrives.
      for (const { rope } of [...cables, ...hung]) {
        for (let i = 0; i < 500 && stepRope(rope, 0.97); i++);
        rope.ox.set(rope.x);
        rope.oy.set(rope.y);
      }
      cables.forEach(drawCable);
      hung.forEach(drawHung);
    };

    const shove = (x: number, y: number, reach: number, vx: number, vy: number, soft: number) => {
      const spot = { x, y };
      for (const { rope } of cables) if (pushRope(rope, spot, reach, vx, vy)) wake(rope);
      for (const h of hung) if (h !== held?.item && pushRope(h.rope, spot, reach * (h.badge ? 1.5 : 1.2), vx * soft, vy * soft)) wake(h.rope);
    };

    nudge.current = (date) => {
      const rope = hung[date]?.rope;
      if (!rope || still) return;
      const tip = rope.x.length - 1;
      rope.ox[tip] -= (date % 2 ? -1 : 1) * 150 * STEP;
      wake(rope);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (held && e.pointerId === held.id) {
        if (!held.moved && Math.hypot(x - held.x, y - held.y) < 6) return;
        if (!held.moved) hung.forEach((h) => (h.el.style.zIndex = h === held!.item ? "3" : ""));
        held.moved = dragged = true;
        const { rope } = held.item;
        // It comes along as far as its cord lets it.
        const reach = rope.link.slice(0, held.point).reduce((a, b) => a + b, 0) * 1.02;
        const dx = x + held.dx - rope.x[0];
        const dy = y + held.dy - rope.y[0];
        const k = Math.min(1, reach / (Math.hypot(dx, dy) || 1));
        rope.ease[held.point] = 0;
        rope.x[held.point] = rope.x[0] + dx * k;
        rope.y[held.point] = rope.y[0] + dy * k;
        wake(rope);
        return;
      }
      const dt = Math.max(0.004, (e.timeStamp - before.t) / 1000);
      if (e.pointerType === "mouse" && dt < 0.1) {
        const vx = Math.max(-1400, Math.min(1400, (x - before.x) / dt));
        const vy = Math.max(-900, Math.min(900, (y - before.y) / dt));
        if (Math.abs(vx) + Math.abs(vy) > 60) shove(x, y, 44, vx * 0.16, vy * 0.1, 0.32);
      }
      before = { x, y, t: e.timeStamp };
    };
    const onDown = (e: PointerEvent) => {
      if (held) return;
      dragged = false;
      const item = hung.find((h) => h.el === (e.target as Element).closest("[data-hang]"));
      if (!item || e.button !== 0) return;
      const r = el.getBoundingClientRect();
      const point = item.rope.x.length - (item.badge ? 2 : 1);
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      held = { item, point, id: e.pointerId, x, y, dx: item.rope.x[point] - x, dy: item.rope.y[point] - y, moved: false };
      item.el.setPointerCapture(e.pointerId);
    };
    const onUp = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const { item, point, moved } = held;
      held = null;
      item.rope.ease[point] = item.badge ? 0.3 : 0.16;
      if (moved) wake(item.rope);
    };
    const onClick = (e: MouseEvent) => {
      const item = hung.find((h) => h.el === (e.target as Element).closest("[data-hang]"));
      if (!item) return;
      // The end of a pull is not a press.
      if (dragged && e.detail) {
        e.stopPropagation();
        dragged = false;
        return;
      }
      const tip = item.rope.x.length - 1;
      const r = item.el.getBoundingClientRect();
      const side = e.detail && e.clientX > r.left + r.width / 2 ? -1 : 1;
      item.rope.ox[tip] -= side * (item.badge ? 260 : 210) * STEP;
      wake(item.rope);
    };
    const onFly = (e: Event) => {
      if (!near) return;
      const f = (e as CustomEvent<Flight>).detail;
      const r = el.getBoundingClientRect();
      shove(f.x - r.left, f.y - r.top, f.r + 26, f.vx * 0.16, f.vy * 0.16, 0.8);
    };

    let built = false;
    let width = el.offsetWidth, height = el.offsetHeight;
    const resized = new ResizeObserver(() => {
      // It has no size while the page is being left.
      if (!built || !el.offsetWidth || (el.offsetWidth === width && el.offsetHeight === height)) return;
      width = el.offsetWidth;
      height = el.offsetHeight;
      build();
    });
    resized.observe(el);
    // Hanging it all up takes a moment, so that waits until someone comes near.
    const soon = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        soon.disconnect();
        width = el.offsetWidth;
        height = el.offsetHeight;
        built = true;
        build();
        if (near) wake();
      },
      { rootMargin: "800px 0px" }
    );
    soon.observe(el);
    const watch = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    watch.observe(el);
    el.addEventListener("click", onClick);
    if (!still) {
      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
      window.addEventListener(FLIGHT_EVENT, onFly);
    }
    return () => {
      cancelAnimationFrame(frame);
      near = false;
      nudge.current = () => {};
      resized.disconnect();
      watch.disconnect();
      strands.replaceChildren();
      cords.replaceChildren();
      el.removeEventListener("click", onClick);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      window.removeEventListener(FLIGHT_EVENT, onFly);
    };
  }, [still]);

  return (
    <section id="path" className="path" aria-labelledby="path-title">
      <div className="wrap">
        <h2 id="path-title" className="h-xl">
          Dates, for the record
        </h2>
        <div ref={room} className="path-room">
          <div className="path-scene" aria-hidden="true">
            {lit.map((on, i) => (
              <i key={i} className={`path-pool ${on ? "is-on" : ""}`} style={{ "--way": i < EXPERIENCE.length ? -1 : 1 } as CSSProperties} />
            ))}
            <svg>
              <defs>
                <linearGradient id="path-brass" x1="0" x2="1">
                  <stop stopColor="#8a5a1c" />
                  <stop offset=".28" stopColor="#f6d58c" />
                  <stop offset=".55" stopColor="#c58c36" />
                  <stop offset="1" stopColor="#6b4312" />
                </linearGradient>
                <radialGradient id="path-lit" cx="50%" cy="56%" r="56%">
                  <stop stopColor="#fffdf2" />
                  <stop offset=".34" stopColor="#ffe9b0" />
                  <stop offset=".72" stopColor="#f9bd5a" />
                  <stop offset="1" stopColor="#d9852a" />
                </radialGradient>
              </defs>
              <g data-strands="" />
              <g data-cords="" />
            </svg>
          </div>

          <div className="path-grid">
            <div className="path-plate">
              <span className="path-socket" aria-hidden="true">
                <i data-plug />
              </span>
              <button type="button" role="switch" aria-checked={any} aria-label="All the lights on this cable" onClick={() => setChosen(Array(DATES).fill(!any))}>
                <span />
              </button>
            </div>
            <div className="path-side path-work">
              <h3>Experience</h3>
              <ol>
                {EXPERIENCE.map((x, i) => (
                  <Entry key={x.organization} when={x.period} title={<RoleAt item={x} />} on={lit[i]} bulb={<Bulb on={lit[i]} by={`${x.role}, ${x.organization}`} onPress={() => press(i)} />}>
                    {x.detail && <p>{x.detail}</p>}
                  </Entry>
                ))}
              </ol>
            </div>
            <div className="path-side path-study">
              <h3>Education</h3>
              <ol>
                {EDUCATION.map((x, k) => {
                  const i = EXPERIENCE.length + k;
                  return (
                    <Entry key={x.degree} when={x.period} title={x.degree} on={lit[i]} bulb={<Bulb on={lit[i]} by={x.degree} onPress={() => press(i)} />}>
                      <p>{x.institution}</p>
                      <p>
                        <strong>{x.score}</strong> {x.note}
                      </p>
                    </Entry>
                  );
                })}
              </ol>
            </div>
          </div>

          <div className="path-lead">
            <i data-hook="via" data-via aria-hidden="true" />
            <h3>Outside the classroom</h3>
            <ul>
              {LEADERSHIP.map((x, i) => (
                <Badge key={x.role + x.organization} item={x} tone={i} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
