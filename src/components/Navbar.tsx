import { useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart, Menu, Moon, Search, Sun, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getProject, SITE } from "../data/portfolio";
import { useFavorites } from "../context/FavoritesContext";
import { useTheme } from "../context/ThemeContext";
import { useReducedMotionPref } from "../hooks/useCapabilities";
import { ToggleSquash } from "./motion/ToggleSquash";
import { SearchPanel } from "./SearchPanel";
import { Mark } from "./Mark";

const NAV_ITEMS = [
  { to: "/", label: "Home" },
  { to: "/work", label: "Work" },
  { to: "/about", label: "About" },
  { to: "/resume", label: "Resume" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shrunk, setShrunk] = useState(false);
  const [origin, setOrigin] = useState("92% 0%");
  const menuBtn = useRef<HTMLButtonElement>(null);
  const searchBtn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();
  const { favorites } = useFavorites();
  const saved = favorites.filter((slug) => getProject(slug)).length;
  const reduced = useReducedMotionPref();
  const { pathname } = useLocation();
  const searching = useRef(searchOpen);
  searching.current = searchOpen;

  useEffect(() => {
    const onScroll = () => setShrunk(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        // Not while an image or the phone chat covers the page.
        if (menuBtn.current?.closest("[inert]")) return;
        setMenuOpen(false);
        setSearchOpen(!searching.current);
        if (searching.current) searchBtn.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // The mobile menu behaves as a modal: page locked, focus kept inside.
  useEffect(() => {
    if (!menuOpen) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    sheet.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuBtn.current?.focus();
      }
      if (e.key !== "Tab" || !sheet.current) return;
      const items = [menuBtn.current!, ...sheet.current.querySelectorAll<HTMLElement>("a, button")];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const wide = window.matchMedia("(min-width: 861px)");
    const onWide = () => wide.matches && setMenuOpen(false);
    wide.addEventListener("change", onWide);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = "";
      wide.removeEventListener("change", onWide);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const toggleMenu = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${Math.round(r.left + r.width / 2)}px ${Math.round(r.top + r.height / 2)}px`);
    setMenuOpen((v) => !v);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    searchBtn.current?.focus();
  };

  return (
    <header className={`site-header ${shrunk || pathname === "/work" ? "is-shrunk" : ""} ${menuOpen ? "is-menu" : ""}`}>
      <div className="wrap header-row">
        <Link to="/" className="brand" aria-label={`${SITE.name}, home`}>
          <Mark />
          <span>{SITE.name}</span>
        </Link>

        <nav className="header-nav" aria-label="Main">
          {NAV_ITEMS.slice(1).map(({ to, label }) => (
            <NavLink key={to} to={to} className="header-link">
              <span className="sweep">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="header-tools">
          {/* Only there once something is saved, so a returning visitor finds it straight away. */}
          {saved > 0 && (
            <Link to="/work?view=saved" className="header-saved" aria-label={`Your saved projects, ${saved}`} title="Your saved projects">
              <Heart size={17} aria-hidden="true" />
              {saved}
            </Link>
          )}
          <button
            ref={searchBtn}
            type="button"
            className="icon-btn"
            aria-label="Search"
            title="Search (Ctrl K)"
            aria-haspopup="dialog"
            aria-expanded={searchOpen}
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen((v) => !v);
            }}
          >
            <Search size={18} aria-hidden="true" />
          </button>
          <ToggleSquash
            checked={theme === "dark"}
            label="Dark theme"
            hideLabel
            icon={theme === "dark" ? <Moon size={13} /> : <Sun size={13} />}
            onChange={(_, el) => {
              const r = el.getBoundingClientRect();
              toggleTheme({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) });
            }}
          />
          <button
            ref={menuBtn}
            type="button"
            className="icon-btn menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={toggleMenu}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <SearchPanel open={searchOpen} onClose={closeSearch} anchor={searchBtn} />

      {/* Origin Aware Menu: it opens out of the button that was pressed. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            ref={sheet}
            className="menu-sheet"
            initial={reduced ? { opacity: 0 } : { clipPath: `circle(0px at ${origin})` }}
            animate={reduced ? { opacity: 1 } : { clipPath: `circle(150vmax at ${origin})` }}
            exit={reduced ? { opacity: 0 } : { clipPath: `circle(0px at ${origin})` }}
            transition={{ duration: reduced ? 0.1 : 0.55, ease: [0.4, 0, 0.1, 1] }}
          >
            <nav className="wrap" aria-label="Mobile">
              {NAV_ITEMS.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  onClick={() => {
                    setMenuOpen(false);
                    // A new page takes focus itself. The current one won't.
                    if (to === pathname) menuBtn.current?.focus();
                  }}
                >
                  {label}
                </NavLink>
              ))}
              {saved > 0 && (
                <Link to="/work?view=saved" className="menu-saved" onClick={() => setMenuOpen(false)}>
                  <Heart size={22} aria-hidden="true" /> Saved by you, {saved}
                </Link>
              )}
              <p>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </p>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
