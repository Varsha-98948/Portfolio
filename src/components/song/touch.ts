import type { Voice } from "./sound";

/** Everything on the site that makes a sound, and which. The first that fits counts. */
const THINGS: { is: string; voice: Voice; low: number }[] = [
  { is: ".hung", voice: "string", low: 0 },
  { is: ".me-stage button", voice: "wood", low: 2 },
  { is: ".bulb", voice: "bell", low: 2 },
  { is: ".badge", voice: "string", low: 2 },
  { is: ".skills-pile button", voice: "wood", low: 0 },
  { is: ".spiral-card, .print-frame, .cert-paper", voice: "string", low: 0 },
  { is: ".spiral-rail button, .ledge-prints button", voice: "bell", low: 0 },
  { is: ".words [data-word]", voice: "piano", low: 0 },
  { is: ".door, .telly, .printer, .contact-mat", voice: "drum", low: 0 },
  { is: ".toy button", voice: "wood", low: 1 },
];
const WORDS = "main h1, main h2, main h3";

/** One sound, written down so that it can be played again. */
export interface Note {
  /** Which kind of thing it was, or -1 for a letter of a headline. */
  kind: number;
  /** Which of them, counted down the page. */
  at: number;
  /** Which letter. */
  letter: number;
  voice: Voice;
  note: number;
  pan: number;
}

/** From low to high and down again, so that a long row never gets shrill. */
const climb = (i: number, low: number, span = 10) => low + span - Math.abs((i % (span * 2)) - span);

interface Letter {
  range: Range;
  box: DOMRect;
}
let read: { el: Element; when: number; letters: Letter[] } | null = null;
function lettersOf(el: Element) {
  if (read?.el === el && performance.now() - read.when < 260) return read.letters;
  const letters: Letter[] = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent ?? "";
    for (let i = 0; i < text.length; i++) {
      if (!text[i].trim()) continue;
      const range = document.createRange();
      range.setStart(n, i);
      range.setEnd(n, i + 1);
      const box = range.getBoundingClientRect();
      if (box.width > 1) letters.push({ range, box });
    }
  }
  read = { el, when: performance.now(), letters };
  return letters;
}

/** What is under this point of the window. */
export function soundAt(x: number, y: number, under: Element | null): Note | null {
  const pan = (x / window.innerWidth) * 1.4 - 0.7;
  if (under) {
    if (under.closest(".site-header, .song, .aion-launch, [role='dialog']")) return null;
    for (let kind = 0; kind < THINGS.length; kind++) {
      const el = under.closest(THINGS[kind].is);
      if (!el) continue;
      const at = [...document.querySelectorAll(THINGS[kind].is)].indexOf(el);
      return { kind, at, letter: 0, voice: THINGS[kind].voice, note: climb(at, THINGS[kind].low), pan };
    }
  }
  const all = [...document.querySelectorAll(WORDS)];
  for (let at = 0; at < all.length; at++) {
    const b = all[at].getBoundingClientRect();
    // The homepage headline is wider than its box: its first line lies on the wall.
    if (all[at].id !== "hero-title" && (x < b.left || x > b.right || y < b.top || y > b.bottom)) continue;
    const letters = lettersOf(all[at]);
    const letter = letters.findIndex(({ box }) => x >= box.left && x <= box.right && y >= box.top + box.height * 0.14 && y <= box.bottom - box.height * 0.1);
    if (letter < 0) continue;
    return { kind: -1, at, letter, voice: "kalimba", note: climb(letter, 0, 12), pan };
  }
  return null;
}

export const sameNote = (a: Note | null, b: Note | null) => !!a && !!b && a.kind === b.kind && a.at === b.at && a.letter === b.letter;

/** The letters that are lit now. Browsers without highlights only play. */
const lit = typeof Highlight === "undefined" || !CSS.highlights ? null : new Highlight();

/** Moves what sounds. During a replay it may be on another page, and then there is only the sound. */
export function show(n: Note, onLetter: (i: number) => void) {
  if (n.kind < 0) {
    const el = document.querySelectorAll(WORDS)[n.at];
    if (!el) return;
    if (el.id === "hero-title") onLetter(n.letter);
    const range = lettersOf(el)[n.letter]?.range;
    // The solid letters move instead.
    if (!range || !lit || range.startContainer.parentElement?.closest(".is-solid .hero-one")) return;
    CSS.highlights.set("song", lit);
    lit.add(range);
    window.setTimeout(() => lit.delete(range), 260);
    return;
  }
  const el = document.querySelectorAll<HTMLElement>(THINGS[n.kind].is)[n.at];
  const part = el?.querySelector<HTMLElement>(".hung-swing") ?? el;
  const hung = part !== el;
  part?.animate(
    hung
      ? [{ rotate: "0deg" }, { rotate: "2.6deg", offset: 0.16 }, { rotate: "-1.7deg", offset: 0.42 }, { rotate: "0.7deg", offset: 0.7 }, { rotate: "0deg" }]
      : [{ translate: "0 0" }, { translate: "0 -7px", offset: 0.2 }, { translate: "0 2px", offset: 0.55 }, { translate: "0 0" }],
    { duration: hung ? 900 : 380, easing: "ease-out" }
  );
}
