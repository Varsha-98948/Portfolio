import { lazy, Suspense } from "react";
import { stopSong, useSong } from "../../lib/song";
import { ErrorBoundary } from "../ErrorBoundary";

const Song = lazy(() => import("./Song"));

/** Silent until someone asks. Nothing of it is loaded before that. */
export function SongGate() {
  const on = useSong();
  return (
    <ErrorBoundary again={on} onFail={stopSong}>
      <Suspense fallback={null}>{on && <Song onEnd={stopSong} />}</Suspense>
    </ErrorBoundary>
  );
}
