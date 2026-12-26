import { useEffect, useState } from "react";
import { useTheme } from "../../context/ThemeContext";
import type { Project } from "../../data/portfolio";
import { useReducedMotionPref } from "../../hooks/useCapabilities";
import { ProjectCover } from "../ProjectCover";
import { TOYS, type ToyModule } from "./toys";

/** The page fades in for this long. A toy is only fetched after that. */
const ARRIVED = 460;

/** The project's toy. Its cover stands in the same place until the toy is ready, or for good. */
export function ToyStage({ project }: { project: Project }) {
  const still = useReducedMotionPref();
  const { theme } = useTheme();
  const [toy, setToy] = useState<ToyModule | null>(null);
  const [failed, setFailed] = useState(false);
  const fetchToy = TOYS[project.slug];
  const waiting = Boolean(fetchToy) && !failed;

  useEffect(() => {
    if (!fetchToy) return;
    let gone = false;
    const timer = window.setTimeout(() => {
      fetchToy()
        .then(async (m) => {
          await m.load?.();
          if (!gone) setToy(m);
        })
        .catch(() => !gone && setFailed(true));
    }, ARRIVED);
    return () => {
      gone = true;
      window.clearTimeout(timer);
    };
  }, [fetchToy]);

  const Toy = toy?.default;
  return (
    <>
      <div className={`toy toy-${project.slug}`} data-ready={toy ? "" : undefined}>
        {Toy ? (
          <Toy project={project} still={still} dark={theme === "dark"} />
        ) : (
          <div className={`toy-cover ${waiting ? "is-waiting" : ""}`}>
            <ProjectCover project={project} eager />
          </div>
        )}
      </div>
      <p className="toy-hint">
        {toy && (
          <>
            <strong>{toy.hint}</strong> <span>{toy.means}</span>
          </>
        )}
      </p>
    </>
  );
}
