/**
 * Where everything on the stand is. One unit is the width of a card at the post, y is 0 on the floor and z is 0 at the post.
 * The page and the 3D scene both read this, so the real covers lie exactly on the 3D cards. work.css has the same
 * EYE, AWAY and WALL.
 */
export const EYE = 0.62;
export const AWAY = 4.6;
export const WALL = 2;
/** Radians between two neighbours. */
export const TURN = 0.86;
/** How many places from the front a card can still be seen. */
export const REACH = 3.65;
export const CARD = { w: 1, h: 0.625, thick: 0.034, round: 0.017, drop: 0.075 };
export const TOP = 1.27;

const RADIUS = 1.04;
const OUT = 0.31;
const FALL = 0.4;
/** How much bigger a card looks in front than at the post. The covers are laid out at this size, so they are sharp there. */
export const NEARER = AWAY / (AWAY - RADIUS - OUT);

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface Spot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** A place on the rail, counted from the front: it winds down to the right and up to the left, and bends out towards the visitor. */
export function spot(d: number, squeeze = 1): Spot {
  const yaw = d * TURN;
  const front = Math.abs(d) < 1 ? Math.cos((d * Math.PI) / 2) ** 2 : 0;
  const r = RADIUS + OUT * front;
  return { x: Math.sin(yaw) * r * squeeze, y: TOP - FALL * Math.sin(clamp(d / REACH, -1, 1) * Math.PI * 0.5), z: Math.cos(yaw) * r, yaw };
}

export interface Pose extends Spot {
  /** Swung away from the post, and rocked to one side. */
  swing: number;
  roll: number;
  /** 0 is not on the stand. */
  size: number;
}
