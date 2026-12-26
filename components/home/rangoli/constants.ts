export const SRC = "/images/hero/rangoli.webp";
/** The same powder, 720 px wide: less than half the download on a phone. */
export const SRC_PHONE = "/images/hero/rangoli-720.webp";
/** The rendered rangoli is this many pixels square (scripts/draw-rangoli.cjs). */
export const SIZE = 960;
/** One grain of powder: a 2 px cell of the rendering, drawn as one screen pixel. */
export const CELL = 2;
export const COLS = SIZE / CELL;
/** A hand's reach, in CSS pixels on screen, whatever the rangoli's size. */
export const REACH_PX = 28;
/** How hard grains are flung sideways (rendering px per second, at the centre of the hand). */
export const KICK = 820;
/** How much of the hand's own speed the grains take with them. */
export const CARRY = 0.45;
/** How hard they are flicked up off the floor, px/s. */
export const LIFT = 260;
/** Gravity, px/s². */
export const GRAVITY = 1100;
/** Air drag per second, while airborne (light). */
export const AIR = 1.1;
/** Sliding friction on the floor, px/s² (low enough that a hard flick skids a long way). */
export const FRICTION = 760;
/** A grain landing faster than this bounces; the bounce keeps this much of the speed. */
export const BOUNCE_MIN = 90;
export const BOUNCE = 0.3;
/** How high a grain hops on its way home, px. */
export const HOP = 22;
export const HOLD_MS = 3000;
export const RETURN_MS = 1400;
/** Grains do not all leave for home at once. */
export const STAGGER_MS = 500;
/** Two pointer positions further apart in time than this are two strokes. */
export const STROKE_GAP_MS = 150;
