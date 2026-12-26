import { useSyncExternalStore } from "react";

/** Sent on the window when a letter of the homepage headline sounds. Its detail is which one, counted from the left. */
export const LETTER_EVENT = "song:letter";
/** Sent on the window when the site falls asleep (true) and when it wakes (false). */
export const SLEEP_EVENT = "room:sleep";

let ctx: AudioContext | null = null;
export const audio = () => ctx;

let on = false;
const watching = new Set<() => void>();
const turn = (next: boolean) => {
  on = next;
  watching.forEach((tell) => tell());
};
const watch = (tell: () => void) => {
  watching.add(tell);
  return () => void watching.delete(tell);
};

export const stopSong = () => turn(false);
/** Called straight from a press, because browsers only let a press start sound. */
export function toggleSong() {
  if (on) return stopSong();
  if (typeof AudioContext === "undefined") return;
  ctx ??= new AudioContext();
  void ctx.resume();
  turn(true);
}
/** True while the page is being played. */
export const useSong = () => useSyncExternalStore(watch, () => on);
