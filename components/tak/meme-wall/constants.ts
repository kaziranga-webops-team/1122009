/** How many go up on the board at once; "Pin up more" adds the next lot. */
export const PAGE = 12;
export const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Hand-pinned, so never quite straight. Fixed per position, not random, so it does not jitter on re-render. */
export const TILTS = [-2.4, 1.8, -1.1, 2.6, -1.9, 1.2, -0.6, 2.1];
export const PINS = ["#c8102e", "#f6b51e", "#2343b8", "#0f5e48", "#e2387a"];
