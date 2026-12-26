/** How long the way through takes before the page changes. */
const WALK = 380;

/** True for a press that should be left to the browser, such as one that opens a new tab. */
export const wantsNewTab = (e: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) =>
  e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

interface Way {
  /** What is seen in the opening, or the whole thing that the opening is in. */
  view: HTMLElement;
  opening?: HTMLElement;
  /** What is left to see at the end, as a CSS background. */
  colour: string;
  /** Changes the page. Called once, while everything is covered. */
  go: () => void;
  ready: Promise<unknown>;
  /** Moves parts of the copy that grows. */
  act?: (copy: HTMLElement) => void;
}

/**
 * Walks through an opening on the page. A copy of it grows until it fills the window, the page changes behind
 * it, and once the new one is ready it clears. Returns a way to call it off before the page has changed.
 */
export function stepThrough({ view, opening = view, colour, go, ready, act }: Way) {
  const r = view.getBoundingClientRect();
  const o = opening.getBoundingClientRect();
  const W = window.innerWidth, H = window.innerHeight;
  const veil = document.createElement("div");
  veil.className = "step-through";
  veil.setAttribute("aria-hidden", "true");
  veil.inert = true;
  const copy = view.cloneNode(true) as HTMLElement;
  Object.assign(copy.style, {
    position: "absolute", inset: "auto", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
    borderRadius: getComputedStyle(view).borderRadius, transform: "none", transformOrigin: `${o.left + o.width / 2 - r.left}px ${o.top + o.height / 2 - r.top}px`,
  });
  const fill = document.createElement("div");
  fill.style.background = colour;
  veil.append(copy, fill);
  document.body.append(veil);

  const size = Math.max(W / o.width, H / o.height) * 1.08;
  const x = W / 2 - o.left - o.width / 2;
  const y = H / 2 - o.top - o.height / 2;
  copy.animate([{ transform: "none" }, { transform: `translate(${x}px, ${y}px) scale(${size})` }], { duration: WALK + 60, easing: "cubic-bezier(0.6, 0, 0.75, 0.9)", fill: "forwards" });
  fill.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: WALK, fill: "forwards" });
  act?.(copy);

  let gone = false;
  const timer = window.setTimeout(async () => {
    gone = true;
    go();
    await Promise.race([ready.catch(() => {}), new Promise((late) => setTimeout(late, 1200))]);
    requestAnimationFrame(() => {
      veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 40, easing: "ease-out", fill: "both" }).onfinish = () => veil.remove();
    });
  }, WALK);
  return () => {
    if (gone) return;
    window.clearTimeout(timer);
    veil.remove();
  };
}
