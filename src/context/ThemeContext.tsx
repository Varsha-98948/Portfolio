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
  /** The pool of light, or of dark, that is spreading now. */
  const pool = useRef<HTMLElement | null>(null);

  // Not a view transition: Chrome loses the whole tab when something is dragged while one runs.
  const toggleTheme = useCallback((origin?: { x: number; y: number }) => {
    const next: ThemeMode = wanted.current === "dark" ? "light" : "dark";
    wanted.current = next;
    const change = () => {
      applyDomTheme(wanted.current);
      setTheme(wanted.current);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return change();

    // Pressed again while it spreads: it retreats, and nothing has changed.
    if (pool.current) {
      pool.current.remove();
      pool.current = null;
      if (document.documentElement.dataset.theme === next) return;
    }

    const x = origin?.x ?? window.innerWidth - 64;
    const y = origin?.y ?? 36;
    const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) * 1.2;
    const el = document.createElement("div");
    el.className = `theme-pool is-${next}`;
    Object.assign(el.style, { left: `${x - far}px`, top: `${y - far}px`, width: `${far * 2}px`, height: `${far * 2}px` });
    document.body.appendChild(el);
    pool.current = el;
    el.animate([{ transform: "scale(0.03)" }, { transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(0.45, 0, 0.7, 1)", fill: "forwards" }).onfinish = () => {
      if (pool.current !== el) return;
      pool.current = null;
      change();
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: "ease-out", fill: "forwards" }).onfinish = () => el.remove();
    };
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
