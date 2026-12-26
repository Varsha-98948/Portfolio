import type { CSSProperties } from "react";
import { FLIGHT_EVENT, type Flight } from "../../../lib/aion/flight";
import { picture } from "./stage";

const SPRITES = "/assets/images/web/toys";
/** Where a picture lies on its sheet: x, y, width, height, and the point it stands on. Day and evening sheets match. */
export type Cut = readonly [number, number, number, number, number, number];

/** Fetches the sheets for the lights that are on now, and any that are the same by day and night. */
export const art = (sheets: string[], both: string[] = []) => {
  const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  return Promise.all([...sheets.map((s) => `${s}-${theme}`), ...both].map((s) => picture(`${SPRITES}/${s}.webp`)));
};

/** One picture from a sheet as a background. --u is how many CSS pixels one pixel of the sheet takes. */
export const piece = ([x, y, w, h, fx, fy]: Cut, wide: number): CSSProperties => {
  const u = (n: number) => `calc(var(--u) * ${n})`;
  return { width: u(w), height: u(h), marginLeft: u(-fx), marginTop: u(-fy), backgroundSize: `${u(wide)} auto`, backgroundPosition: `${u(-x)} ${u(-y)}` };
};

/** Tells which of the matching things Aion has just flown into, each at most twice a second. */
export function onFlight(root: HTMLElement, selector: string, hit: (el: HTMLElement, flight: Flight) => void) {
  const last = new WeakMap<Element, number>();
  const fly = (e: Event) => {
    const f = (e as CustomEvent<Flight>).detail;
    const all = root.getBoundingClientRect();
    if (f.y < all.top - 60 || f.y > all.bottom + 60) return;
    for (const el of root.querySelectorAll<HTMLElement>(selector)) {
      const r = el.getBoundingClientRect();
      if (f.x + f.r < r.left || f.x - f.r > r.right || f.y + f.r < r.top || f.y - f.r > r.bottom) continue;
      const now = performance.now();
      if (now - (last.get(el) ?? -1000) < 500) continue;
      last.set(el, now);
      hit(el, f);
    }
  };
  window.addEventListener(FLIGHT_EVENT, fly);
  return () => window.removeEventListener(FLIGHT_EVENT, fly);
}

/** A knock that swings and dies away. It adds to whatever the thing is doing. */
export const rock = (el: Element, deg: number, ms = 900) =>
  el.animate(
    [0, 1, -0.62, 0.36, -0.18, 0.07, 0].map((k) => ({ rotate: `${(k * deg).toFixed(2)}deg` })),
    { duration: ms, easing: "ease-in-out" }
  );
