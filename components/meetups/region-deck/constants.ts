/* ─── Physics ─────────────────────────────────────────────────────── */

// Resting pose of each slot: the top card straight, the ones under it with a
// fixed tilt, like a pile squared up by hand.
export const TILTS = [0, -3, 2.2, -1.4];
export const SLOT_Y = 10;
export const SLOT_SCALE = 0.04;
export const MAX_SLOT = TILTS.length - 1;

export const MAX_DRAG_ROTATION = 18;
// A release throws when this fast (px/ms) or this far (share of card width).
export const THROW_VELOCITY = 0.5;
export const THROW_DISTANCE = 0.35;
// Pointer travel under this is a tap, which opens the card.
export const TAP_SLOP = 5;
export const VELOCITY_WINDOW = 90;

// Springs as stiffness / damping.
export const HOME = { k: 420, c: 30 };
export const FLIGHT = { k: 150, c: 15 };
export const RETURN = { k: 240, c: 26 };
export const TOP_Z = 1000;

/* ─── The post side ───────────────────────────────────────────────── */

/** The narrowest width Instagram's embedded post lays out at, plus its border. */
export const POST_WIDTH = 328;
/** A turned ticket left alone this long turns face up again. */
export const IDLE_MS = 4000;
