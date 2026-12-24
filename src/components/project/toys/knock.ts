import { FLIGHT_EVENT, type Flight } from "../../../lib/aion/flight";

/** Things that rock when Aion flies through them. */
export function knockable(root: HTMLElement, selector: string, still: boolean) {
  if (still) return () => {};
  const hit = new WeakMap<Element, number>();
  const onFly = (e: Event) => {
    const { x, y, r, vx } = (e as CustomEvent<Flight>).detail;
    const all = root.getBoundingClientRect();
    if (y < all.top - r || y > all.bottom + r) return;
    const now = performance.now();
    for (const el of root.querySelectorAll<HTMLElement>(selector)) {
      const b = el.getBoundingClientRect();
      if (x + r < b.left || x - r > b.right || y + r < b.top || y - r > b.bottom || now - (hit.get(el) ?? 0) < 600) continue;
      hit.set(el, now);
      const way = Math.sign(vx) || 1;
      el.animate({ rotate: ["0deg", `${way * 5}deg`, `${way * -3}deg`, `${way * 1.4}deg`, "0deg"] }, { duration: 760, easing: "ease-out" });
    }
  };
  window.addEventListener(FLIGHT_EVENT, onFly);
  return () => window.removeEventListener(FLIGHT_EVENT, onFly);
}
