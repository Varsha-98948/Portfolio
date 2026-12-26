import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { LiquidHeart } from "../components/motion/LiquidHeart";
import { TapPillGlide } from "../components/motion/TapPillGlide";
import { VenomButton } from "../components/motion/VenomButton";
import { projectVars } from "../components/ProjectCover";
import { Wordmark } from "../components/Wordmark";
import { SpiralGallery } from "../components/work/SpiralGallery";
import { useFavorites } from "../context/FavoritesContext";
import { PROJECTS, SELECTED_PROJECTS } from "../data/portfolio";
import { useTitle } from "../hooks/useTitle";

type View = "all" | "saved";

export function WorkPage() {
  useTitle("Work");
  const [params, setParams] = useSearchParams();
  const { favorites } = useFavorites();
  const view: View = params.get("view") === "saved" ? "saved" : "all";
  const saved = useMemo(() => PROJECTS.filter((p) => favorites.includes(p.slug)), [favorites]);

  // With nothing saved, visitors choose first and open the spiral when they're
  // ready. Without this it would open on their very first heart.
  const [picking, setPicking] = useState(saved.length === 0);
  useEffect(() => {
    if (!saved.length) setPicking(true);
  }, [saved.length]);
  const choosing = view === "saved" && (picking || !saved.length);

  const update = useCallback(
    (key: string, value: string | null) =>
      setParams(
        () => {
          // Read the address itself: a delayed update must not undo a newer one.
          const next = new URLSearchParams(window.location.search);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true, preventScrollReset: true }
      ),
    [setParams]
  );
  const onSettle = useCallback(
    (slug: string) => {
      // It comes a moment after the stand stops. By then a project may have been opened, and this would undo that.
      if (/\/work\/?$/.test(window.location.pathname)) update("project", slug);
    },
    [update]
  );

  return (
    <div className="work">
      <div className="work-bar">
        <div className="wrap">
          <h1>Things I've built</h1>
          <TapPillGlide<View>
            options={[
              { id: "all", label: "All", count: PROJECTS.length },
              { id: "saved", label: "Saved by you", count: saved.length },
            ]}
            value={view}
            onChange={(next) => {
              if (next === "saved") setPicking(!saved.length);
              update("view", next === "saved" ? next : null);
            }}
            layoutId="work-view"
            ariaLabel="Which projects to show"
          />
        </div>
      </div>
      <SpiralGallery
        all={PROJECTS}
        visible={view === "saved" ? saved : PROJECTS}
        initialSlug={params.get("project")}
        onSettle={onSettle}
        from={view === "saved" ? "saved" : undefined}
      >
        {choosing && <SaveFirst count={saved.length} onShow={() => setPicking(false)} />}
      </SpiralGallery>
    </div>
  );
}

/** Beside the empty stand, before anything is saved. Every heart hangs its project on it. */
function SaveFirst({ count, onShow }: { count: number; onShow: () => void }) {
  // Coming from the full stand, the page may be scrolled a long way down.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <div className="wrap saves">
      <h2>Hang up the ones you like</h2>
      <p className="saves-say">Tap a heart and that project goes on the stand. Only this browser remembers it.</p>
      <ul aria-label="Good ones to start with">
        {SELECTED_PROJECTS.map((p) => (
          <li key={p.slug} style={projectVars(p)}>
            <LiquidHeart slug={p.slug} name={p.name} />
            <Link to={`/work/${p.slug}`}>
              <Wordmark project={p} />
            </Link>
          </li>
        ))}
      </ul>
      <p role="status" className="saves-go">
        {count > 0 && (
          <VenomButton onClick={onShow}>
            Show the {count === 1 ? "one" : count} I saved <ArrowRight size={18} className="nudge" aria-hidden="true" />
          </VenomButton>
        )}
      </p>
    </div>
  );
}
