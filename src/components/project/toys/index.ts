import type { ComponentType } from "react";
import type { Project } from "../../../data/portfolio";

/**
 * The thing to play with at the top of a project page. One file for each project, fetched only on its own page.
 *
 *   export default function Toy({ project, still, dark }: ToyProps)
 *   export const hint = "Close a road";         what to do, in a few plain words, shown under the toy
 *   export const means = "Pravaaha replans it"  what that shows about the project, in one plain sentence
 *   export const load = () => images(...)       optional: awaited before the toy replaces the cover
 *
 * - It fills its parent, .toy, which is as wide as the window. From 320 by 300 up to 1920 by 700.
 *   var(--edge) is the margin the rest of the page keeps on each side. It may run right to the bottom of the wall,
 *   but the hint is written over its lowest 56 pixels.
 *   A toy that needs more height on a phone gets it in detail.css, next to the others, so that nothing jumps.
 * - It has no background of its own. It stands on a wall painted in the project's colour.
 *   Colours are --pf (the wall), --pi (ink) and --pa (accent). In the dark theme a pale wall is dark and its ink pale,
 *   so read them from the page (getComputedStyle), not from project.colors.
 * - still means reduced motion: every state can still be reached, but nothing moves there by itself.
 * - It draws nothing at rest or off screen. makeStage in stage.ts takes care of that, and of size and sharpness.
 * - touch-action stays pan-y, so a finger moving up or down always scrolls the page.
 * - Everything in it can be done with the keyboard, on real buttons. steer in stage.ts moves between many of them.
 * - Aion sits in the bottom right corner of the window, so nothing to press goes there.
 *
 * Someone who has never heard of the project should understand it at a glance: say what every part stands for in
 * everyday words, let one press do something you can see, and say afterwards what happened.
 *
 * A project that isn't listed keeps its cover in the same place.
 */
export interface ToyProps {
  project: Project;
  still: boolean;
  dark: boolean;
}

export interface ToyModule {
  default: ComponentType<ToyProps>;
  hint: string;
  means: string;
  load?: () => Promise<unknown>;
}

export const TOYS: Record<string, () => Promise<ToyModule>> = {
  greengrid: () => import("./GreenGridToy"),
  nivaara: () => import("./NivaaraToy"),
  lunaops: () => import("./LunaOpsToy"),
  pravaaha: () => import("./PravaahaToy"),
  gallimart: () => import("./GalliMartToy"),
  orbyt: () => import("./OrbytToy"),
  medicore: () => import("./MediCoreToy"),
  synczone: () => import("./SyncZoneToy"),
  tally: () => import("./TallyToy"),
  aion: () => import("./AionToy"),
  triggerly: () => import("./TriggerlyToy"),
  braviaboost: () => import("./BraviaBoostToy"),
  wanderwave: () => import("./WanderWaveToy"),
};
