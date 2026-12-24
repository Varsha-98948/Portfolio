import type { Cut } from "../sprite";

/** How wide the sheet is, and where each part lies on it: x, y, width, height, and the point it stands on. */
export const SHEET = 1300;
const cut = (...c: Cut) => c;
export const CUTS = {
  up: cut(697, 256, 145, 145, 70, 66),
  down: cut(844, 256, 145, 143, 70, 66),
  rail: cut(79, 551, 441, 77, 196, -1),
  gutter: cut(267, 445, 447, 90, 196, -1),
  ledge: cut(1, 445, 264, 104, 98, 0),
  can: cut(700, 1, 224, 195, 114, 46),
  plant0: cut(411, 256, 134, 163, 40, 75),
  plant1: cut(325, 1, 139, 211, 46, 123),
  plant2: cut(1, 1, 154, 253, 53, 165),
  bell: cut(157, 1, 166, 235, 50, -11),
  hook: cut(1123, 256, 83, 105, 23, 34),
  toaster: cut(466, 1, 232, 206, 79, 95),
  lever: cut(522, 551, 40, 18, 20, -18),
  toast: cut(547, 256, 148, 146, 52, 78),
  printer: cut(1, 256, 408, 187, 163, 96),
  mouth: cut(991, 256, 130, 108, 40, 43),
  /** A quarter of a turn. After that the bands on the ball look the same again. */
  balls: [[716, 445, 80, 86, 25, 18], [798, 445, 79, 86, 25, 18], [961, 445, 77, 85, 23, 17], [1040, 445, 76, 84, 23, 16], [1197, 445, 76, 83, 23, 16], [1, 551, 76, 83, 23, 16], [1118, 445, 77, 84, 23, 17], [879, 445, 80, 86, 25, 18]] as Cut[],
};
