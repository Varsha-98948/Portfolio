import { lazy, Suspense, useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { AionLite } from "./components/aion/AionLite";
import { Asleep } from "./components/Asleep";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Footer } from "./components/Footer";
import { Navbar } from "./components/Navbar";
import { ScrollReset } from "./components/ScrollReset";
import { SongGate } from "./components/song/SongGate";
import { FavoritesProvider } from "./context/FavoritesContext";
import { ThemeProvider } from "./context/ThemeContext";
import { HomePage } from "./pages/HomePage";

const WorkPage = lazy(() =>
  import("./pages/WorkPage").then((m) => ({ default: m.WorkPage }))
);
const ProjectDetailPage = lazy(() =>
  import("./pages/ProjectDetailPage").then((m) => ({
    default: m.ProjectDetailPage,
  }))
);
const AboutPage = lazy(() =>
  import("./pages/AboutPage").then((m) => ({ default: m.AboutPage }))
);
const ResumePage = lazy(() =>
  import("./pages/ResumePage").then((m) => ({ default: m.ResumePage }))
);
const ContactPage = lazy(() =>
  import("./pages/ContactPage").then((m) => ({ default: m.ContactPage }))
);
const NotFoundPage = lazy(() =>
  import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage }))
);

function PageFailed() {
  return (
    <section className="wrap page-failed">
      <h1 className="h-lg">This page didn't arrive</h1>
      <p className="lead">The connection may have dropped, or the site was just updated.</p>
      <button type="button" className="btn btn-solid" onClick={() => window.location.reload()}>
        Load it again
      </button>
    </section>
  );
}

function LegacyProjectRoute() {
  const { slug = "" } = useParams();
  return <Navigate to={`/work/${slug.replace(/\.html$/, "")}`} replace />;
}

export default function App() {
  const location = useLocation();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  // Move focus to the new page so keyboard and screen reader users follow along.
  useEffect(() => {
    if (first.current) first.current = false;
    else main.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <ThemeProvider>
      <FavoritesProvider>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <ScrollReset />
        <Navbar />
        <main id="main" ref={main} tabIndex={-1}>
          <ErrorBoundary again={location.pathname} fallback={<PageFailed />}>
          <Suspense fallback={<div className="page-wait" aria-busy="true" />}>
            <div key={location.pathname} className="page-in">
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                <Route path="/work" element={<WorkPage />} />
                <Route path="/work/:slug" element={<ProjectDetailPage />} />
                <Route path="/projects" element={<Navigate to="/work" replace />} />
                <Route path="/projects/:slug" element={<LegacyProjectRoute />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/resume" element={<ResumePage />} />
                <Route path="/contact" element={<ContactPage />} />

                {/* Links to the earlier static site keep working. */}
                <Route path="/index.html" element={<Navigate to="/" replace />} />
                <Route path="/home.html" element={<Navigate to="/" replace />} />
                <Route path="/projects.html" element={<Navigate to="/work" replace />} />
                <Route path="/about.html" element={<Navigate to="/about" replace />} />
                <Route path="/resume.html" element={<Navigate to="/resume" replace />} />
                <Route path="/contact.html" element={<Navigate to="/contact" replace />} />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </div>
          </Suspense>
          </ErrorBoundary>
        </main>
        <Footer />
        <AionLite />
        <Asleep />
        <SongGate />
      </FavoritesProvider>
    </ThemeProvider>
  );
}
