/**
 * Lets a finger pick something up without stopping the page from scrolling: it has to rest for a moment first.
 * Call start on pointerdown and stop when the finger is lifted or has moved away. `on` runs once it is picked up,
 * and from then on the page keeps still. Returns what undoes everything.
 */
export function pickUp(root: HTMLElement) {
  let wait = 0;
  let has = false;
  const move = (e: TouchEvent) => has && e.cancelable && e.preventDefault();
  // A long press would open the browser's own menu.
  const menu = (e: Event) => (wait || has) && e.preventDefault();
  root.addEventListener("touchmove", move, { passive: false });
  root.addEventListener("contextmenu", menu);
  const stop = () => {
    window.clearTimeout(wait);
    wait = 0;
    has = false;
  };
  return {
    start(on: () => void) {
      stop();
      wait = window.setTimeout(() => {
        wait = 0;
        has = true;
        on();
      }, 190);
    },
    /** It is picked up at once. */
    take() {
      stop();
      has = true;
    },
    stop,
    end() {
      stop();
      root.removeEventListener("touchmove", move);
      root.removeEventListener("contextmenu", menu);
    },
  };
}
