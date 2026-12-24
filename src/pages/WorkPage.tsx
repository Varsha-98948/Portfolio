import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { LiquidHeart } from "../components/motion/LiquidHeart";
import { TapPillGlide } from "../components/motion/TapPillGlide";
import { VenomButton } from "../components/motion/VenomButton";
import { ProjectCover } from "../components/ProjectCover";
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
  const onSettle = useCallback((slug: string) => update("project", slug), [update]);

  // The bar can wrap to two lines, so whatever sits under it asks how tall it is.
  const page = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tell = () => page.current?.style.setProperty("--bar", `${bar.current!.offsetHeight}px`);
    tell();
    const seen = new ResizeObserver(tell);
    seen.observe(bar.current!);
    return () => seen.disconnect();
  }, []);

  return (
    <div ref={page} className="work">
      <div className={`work-bar ${choosing ? "is-solid" : ""}`}>
        <div ref={bar} className="wrap">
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
      {choosing ? (
        <SaveFirst count={saved.length} onShow={() => setPicking(false)} />
      ) : (
        <SpiralGallery
          all={PROJECTS}
          visible={view === "saved" ? saved : PROJECTS}
          initialSlug={params.get("project")}
          onSettle={onSettle}
          from={view === "saved" ? "saved" : undefined}
        />
      )}
    </div>
  );
}

/** What "Saved by you" shows before anything is saved. */
function SaveFirst({ count, onShow }: { count: number; onShow: () => void }) {
  // Coming from the spiral, the page may be scrolled a long way down.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <section className="wrap saves" aria-labelledby="saves-title">
      <div className="saves-say">
        <h2 id="saves-title" className="h-lg">
          Keep the ones you want to come back to
        </h2>
        <p className="lead">
          Tap the heart on any project and it will be waiting here next time, together with the others you liked. The
          list stays in this browser, and nobody else sees it.
        </p>
        <p role="status" className="saves-go">
          {count > 0 ? (
            <VenomButton onClick={onShow}>
              Show the {count === 1 ? "one" : count} I saved <ArrowRight size={18} className="nudge" aria-hidden="true" />
            </VenomButton>
          ) : (
            "Not sure where to start? These are good ones."
          )}
        </p>
      </div>
      <ul>
        {SELECTED_PROJECTS.map((p) => (
          <li key={p.slug}>
            <Link to={`/work/${p.slug}`} tabIndex={-1} aria-hidden="true">
              <ProjectCover project={p} eager />
            </Link>
            <div>
              <Link to={`/work/${p.slug}`}>
                <strong className="sweep">{p.name}</strong>
                <span>{p.noun}</span>
              </Link>
              <LiquidHeart slug={p.slug} name={p.name} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
