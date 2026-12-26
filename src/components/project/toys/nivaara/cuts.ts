/** Where each picture lies on its sheet: x, y, width, height, and its middle. */
export type Cut = [number, number, number, number, number, number];

/** Pixels to a unit. The dial is 1.56 units from its middle to its rim. */
export const DIAL_UNIT = 190;
export const KNOB_UNIT = 125;

export const DIAL: Record<"light" | "dark", Cut> = { light: [1, 1, 607, 611, 297, 297], dark: [1, 1, 605, 612, 297, 297] };
/** The knob, turned from the first level to the last. */
export const KNOB: Record<"light" | "dark", Cut[]> = {
  light: [[1, 223, 220, 210, 82, 82], [223, 223, 220, 210, 82, 82], [805, 1, 214, 217, 82, 82], [1, 1, 199, 220, 82, 82], [202, 1, 199, 220, 82, 82], [403, 1, 199, 220, 82, 82], [604, 1, 199, 220, 82, 82], [1021, 1, 215, 217, 82, 82], [445, 223, 220, 210, 82, 82], [667, 223, 220, 210, 82, 82]],
  dark: [[1, 223, 212, 210, 82, 82], [215, 223, 212, 210, 82, 82], [781, 1, 205, 216, 82, 82], [1, 1, 193, 220, 82, 82], [196, 1, 193, 220, 82, 82], [391, 1, 193, 220, 82, 82], [586, 1, 193, 220, 82, 82], [988, 1, 205, 216, 82, 82], [429, 223, 215, 210, 82, 82], [646, 223, 215, 210, 82, 82]],
};
export const LAMP: Record<"light" | "dark", { off: Cut; hook: Cut }> = {
  light: { off: [889, 223, 124, 132, 56, 56], hook: [1141, 223, 33, 36, 15, 15] },
  dark: { off: [863, 223, 119, 132, 56, 56], hook: [1105, 223, 31, 36, 15, 15] },
};
