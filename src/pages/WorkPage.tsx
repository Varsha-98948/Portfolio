import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { TapPillGlide } from "../components/motion/TapPillGlide";
import { SpiralGallery } from "../components/work/SpiralGallery";
import { PROJECTS, SELECTED_PROJECTS } from "../data/portfolio";
import { useTitle } from "../hooks/useTitle";

type View = "all" | "selected";

export function WorkPage() {
  useTitle("Work");
  const [params, setParams] = useSearchParams();
  const view: View = params.get("view") === "selected" ? "selected" : "all";
  const visible = useMemo(() => (view === "selected" ? SELECTED_PROJECTS : PROJECTS), [view]);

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

  return (
    <div className="work">
      <div className="work-bar">
        <div className="wrap">
          <h1>Things I've built</h1>
          <TapPillGlide<View>
            options={[
              { id: "all", label: "All projects", count: PROJECTS.length },
              { id: "selected", label: "Selected", count: SELECTED_PROJECTS.length },
            ]}
            value={view}
            onChange={(next) => update("view", next === "selected" ? next : null)}
            layoutId="work-view"
            ariaLabel="Which projects to show"
          />
        </div>
      </div>
      <SpiralGallery all={PROJECTS} visible={visible} initialSlug={params.get("project")} onSettle={onSettle} />
    </div>
  );
}
