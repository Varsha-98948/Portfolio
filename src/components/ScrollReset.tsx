import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const saved = new Map<string, number>();

function targetOf(hash: string) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null; // A mistyped link such as #50% isn't valid encoding.
  }
}

/** New pages start at the top, #links find their target, and Back returns you to where you were. */
export function ScrollReset() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  const current = useRef(key);
  const place = useRef<string | null>(null);
  const cancel = useRef(() => {});

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    const onScroll = () => saved.set(current.current, window.scrollY);
    const stop = () => cancel.current();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    return () => {
      stop();
      place.current = null;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, []);

  useLayoutEffect(() => {
    current.current = key;
    const same = place.current === pathname + hash;
    place.current = pathname + hash;
    // Query changes (gallery filter, selected project) must not move the page.
    // Pressing the same #link again should.
    if (same && !(type === "PUSH" && hash)) {
      saved.set(key, window.scrollY);
      return;
    }
    cancel.current();
    const back = type === "POP" ? saved.get(key) : undefined;
    if (back === undefined && !hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    // Lazy pages may still be loading, so keep trying briefly.
    let frame = 0;
    const until = performance.now() + 2500;
    cancel.current = () => cancelAnimationFrame(frame);
    const attempt = () => {
      const target = back === undefined ? targetOf(hash) : null;
      if (target) return target.scrollIntoView({ block: "start", behavior: "instant" });
      if (back !== undefined) {
        window.scrollTo({ top: back, behavior: "instant" });
        if (Math.abs(window.scrollY - back) < 4) return;
      }
      if (performance.now() < until) frame = requestAnimationFrame(attempt);
    };
    attempt();
  }, [pathname, hash, key]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
