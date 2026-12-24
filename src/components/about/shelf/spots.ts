/**
 * What the page needs to know about the shelf before the 3D has arrived.
 * One unit is about 100 pixels on a laptop. x is 0 in the middle, y is 0 on the shelf, z is 0 on the wall.
 */
export type ThingId = "photo" | "books" | "trophy" | "mic" | "plant" | "rover" | "lamp";

export interface View {
  /** The part of the wall that the still picture shows: its left edge, top edge, width and height. */
  left: number;
  top: number;
  w: number;
  h: number;
  /** Where the camera stands along the shelf. */
  cam: number;
  /** Where the light rests until someone moves it, by day and by night. */
  day: [number, number];
  night: [number, number];
}
export const VIEWS: Record<"wide" | "tall", View> = {
  wide: { left: -11, top: 3.6, w: 22, h: 5.7, cam: 0, day: [1.5, 4.3], night: [-4.3, 1.9] },
  tall: { left: -6.85, top: 3.6, w: 9, h: 5.7, cam: -4.2, day: [-2.4, 4.2], night: [-4.6, 1.8] },
};

/** Where each thing is in the still picture, in hundredths of it: left, top, width, height. Measured from the live scene. */
export const PLACES: Record<"wide" | "tall", Record<ThingId | "perch", [number, number, number, number]>> = {
  wide: { photo: [19.38, 12.91, 12.32, 52.43], books: [32.84, 43.27, 8.39, 22.96], trophy: [41.55, 41.06, 5.7, 24.93], mic: [48.11, 29.59, 3.6, 36.17], plant: [57.04, 29.73, 6.85, 36.33], rover: [64.97, 42.76, 7.19, 26.58], lamp: [71.99, 21.68, 7.62, 44.46], perch: [54.69, 66.48, 0, 0] },
  tall: { photo: [2.89, 12.91, 30.12, 52.43], books: [36.44, 43.27, 20.51, 22.96], trophy: [57.54, 41.06, 13.93, 24.93], mic: [73.41, 29.59, 8.79, 36.17], plant: [95.46, 29.73, 16.74, 36.33], rover: [117.28, 42.76, 17.57, 26.58], lamp: [132.06, 21.68, 18.62, 44.46], perch: [45.98, 42.94, 0, 0] },
};
