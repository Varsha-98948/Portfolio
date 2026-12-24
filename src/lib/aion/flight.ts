/** Sent on the window for every frame Aion spends in the air, so other things on the page can be knocked about. */
export const FLIGHT_EVENT = "aion:fly";
/** Sent on the window when the place where Aion sits has moved without the page scrolling. */
export const SEAT_EVENT = "aion:seat";
export interface Flight {
  /** The middle of Aion, in pixels from the window's top left corner. */
  x: number;
  y: number;
  /** How far it reaches from its middle. */
  r: number;
  /** Pixels a second. */
  vx: number;
  vy: number;
}

/** What Aion bounces off: the big words on a page, and anything marked with data-solid. */
const SOLID = "main h1:not(#hero-title), main h2, .hero-one, .hero-two > span, .footer-light > p, [data-solid]";

export interface Solid {
  el: HTMLElement;
  boxes: DOMRect[];
}

/** The lines of text as they are on screen now, or the whole box when there is no text to go by. */
export function solids(): Solid[] {
  return [...document.querySelectorAll<HTMLElement>(SOLID)].flatMap((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const all = el.hasAttribute("data-solid") ? [el.getBoundingClientRect()] : [...range.getClientRects()];
    const boxes = all.filter((r) => r.width > 24 && r.height > 24 && r.bottom > 0 && r.top < window.innerHeight);
    return boxes.length ? [{ el, boxes }] : [];
  });
}

/** The words jump away from the hit and spring back. */
export function knock(el: HTMLElement, nx: number, ny: number, speed: number) {
  const far = Math.min(26, 4 + speed / 60);
  const turn = (nx * 3 + (Math.random() - 0.5) * 2) * Math.min(1, speed / 900);
  const at = (k: number) => ({ translate: `${(-nx * far * k).toFixed(1)}px ${(-ny * far * k).toFixed(1)}px`, rotate: `${(turn * k).toFixed(2)}deg` });
  el.animate([at(0), { ...at(1), offset: 0.14 }, { ...at(-0.42), offset: 0.38 }, { ...at(0.18), offset: 0.62 }, at(0)], { duration: 620, easing: "ease-out" });
}
