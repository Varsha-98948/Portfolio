import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type ThemeMode = "dark" | "light";

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: (origin?: { x: number; y: number }) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
});

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  const saved = window.localStorage.getItem("portfolio-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyDomTheme(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", mode === "dark" ? "#1d0b13" : "#e8f0f5");
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    applyDomTheme(theme);
    try {
      window.localStorage.setItem("portfolio-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  /** What was last asked for. A quick second press arrives before `theme` has changed. */
  const wanted = useRef(theme);
  /** The wipe that is on screen now. */
  const wipe = useRef<ViewTransition | null>(null);

  // While a wipe runs the browser sends every press to the page itself, so a second flick of a switch
  // would be lost. The wipe is cut short instead and the press goes to what was under it.
  useEffect(() => {
    /** One press is passed on once, whether the wipe caught its start or only its end. */
    let done = false;
    const pass = (e: MouseEvent) => {
      if (e.type === "pointerdown") done = false;
      const running = wipe.current;
      if (done || !running || e.button !== 0 || e.target !== document.documentElement) return;
      done = true;
      wipe.current = null;
      const { clientX, clientY } = e;
      running.skipTransition();
      void running.finished.then(() =>
        document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>("a, button")?.click()
      );
    };
    window.addEventListener("pointerdown", pass, true);
    // A press can also begin on the switch and end on the wipe that has just appeared.
    window.addEventListener("click", pass, true);
    return () => {
      window.removeEventListener("pointerdown", pass, true);
      window.removeEventListener("click", pass, true);
    };
  }, []);

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const next: ThemeMode = wanted.current === "dark" ? "light" : "dark";
      wanted.current = next;
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const x = origin?.x ?? window.innerWidth - 64;
      const y = origin?.y ?? 36;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      if ("startViewTransition" in document && !reduced) {
        const transition = document.startViewTransition(() => {
          applyDomTheme(next);
          setTheme(next);
        });
        wipe.current = transition;
        void transition.finished.finally(() => {
          if (wipe.current === transition) wipe.current = null;
        });
        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${maxRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 540,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)",
              }
            );
          })
          .catch(() => {});
        return;
      }

      if (!reduced) {
        const overlay = document.createElement("div");
        overlay.className = "theme-wipe-overlay";
        overlay.style.background = next === "dark" ? "#1d0b13" : "#e8f0f5";
        overlay.style.clipPath = `circle(0px at ${x}px ${y}px)`;
        document.body.appendChild(overlay);
        requestAnimationFrame(() => {
          overlay.style.clipPath = `circle(${maxRadius}px at ${x}px ${y}px)`;
        });
        window.setTimeout(() => {
          applyDomTheme(next);
          setTheme(next);
          overlay.style.opacity = "0";
          window.setTimeout(() => overlay.remove(), 220);
        }, 340);
        return;
      }

      applyDomTheme(next);
      setTheme(next);
    },
    []
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
