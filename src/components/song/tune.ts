import type { Note } from "./touch";

/** Notes with the moment they sound, in milliseconds from the first. */
export type Tune = { t: number; n: Note }[];

let kept: Tune = [];
/** The last tune this visitor recorded. The site hums it in its sleep. */
export const lastTune = () => kept;
export const keepTune = (tune: Tune) => void (kept = tune);
