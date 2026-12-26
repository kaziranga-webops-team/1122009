import type { View } from "@/components/meetups/india-map/types";

export const W = 1000;
/** India in Mercator is ~1.13 times taller than wide; this leaves a thin margin of sea. */
export const H = 1120;
/** Kept small so India fills the frame: the slab's wall and shadow need only a little. */
export const PAD = 12;

/** A state never zooms past this, so Delhi fills the frame without becoming a blur. */
export const MAX_ZOOM = 14;
/** Two pins closer than this, on screen, share one marker. */
export const CLUSTER_PX = 36;

export const EASE = [0.65, 0, 0.35, 1] as const;
/** One zoom, in or out. */
export const FLIGHT_MS = 900;

export const INK = "#1c130c";
export const CREAM = "#f5e9cf";

/** Land with no meetup yet: plain paper. */
export const NO_MEETUPS = "#f3e8cc";
/** Hovered land: marigold stands clear of every green. */
export const HOT = "#f6b51e";
/** The rest of India while one state is in focus. */
export const PALE = "#e7dfc8";
/** The state in focus, under its districts. */
export const FOCUS_LAND = "#fbf4e2";
const feather = (x: number, y: number): React.CSSProperties => {
  const mask = `linear-gradient(to right, transparent, #000 ${x}%, #000 ${100 - x}%, transparent), linear-gradient(to bottom, transparent, #000 ${y}%, #000 ${100 - y}%, transparent)`;
  return { maskImage: mask, WebkitMaskImage: mask, maskComposite: "intersect", WebkitMaskComposite: "source-in" };
};
export const FEATHER = feather(9, 8);
/** The same fade on the larger frame around the map, while a zoom is under way. */
export const FLIGHT_FEATHER = feather(6, 5);

/**
 * India as a slab of earth on the sea: the green land on top, a wall of soil
 * under it. The wall is the outline repeated a step lower each time, its
 * colour going from lit soil at the top to shadow at the foot, in steps fine
 * enough (1.5 px) to read as one smooth face. Offsets are screen pixels, so
 * the slab keeps its thickness at any zoom.
 */
export const WALL_STEPS = [1.5, 3, 4.5, 6, 7.5, 9, 10.5, 12];
export const WALL_TOP: [number, number, number] = [0xa8, 0x6a, 0x2c];
export const WALL_FOOT: [number, number, number] = [0x4a, 0x2a, 0x10];
/** A soft shadow on the water, built from a few faint offset copies rather
 *  than a blur, so a zoom costs no filter work on any frame. */
export const SEA_SHADOW = [
  { dx: 6, dy: 16, o: 0.1 },
  { dx: 10, dy: 22, o: 0.08 },
  { dx: 14, dy: 28, o: 0.06 },
];
/**
 * The island territories sit where they really are (Mercator, from the
 * boundary file: Andaman & Nicobar at 92–94°E, 7–14°N; Lakshadweep off
 * Kerala), but are far too thin for the mainland's 12 px wall, which smeared
 * them into brown streaks. They get a shallow wall of their own, a rim that
 * keeps the smallest atolls visible, and their name beside them.
 */
export const ISLANDS: Record<string, string> = {
  andamannicobar: "Andaman & Nicobar Islands",
  lakshadweep: "Lakshadweep",
};
export const ISLAND_WALL = [1.5, 3];

/** How far a chosen state rises out of the slab, and its own wall. */
export const LIFT = 10;
export const LIFT_WALL = [1.5, 3, 4.5, 6, 7.5, 9, 10];
/** Where a lifted state came out of the slab. */
export const CAVITY = "#5e3510";

/**
 * Meetups shade the land from young sage to deep forest green: Kaziranga's
 * own grassland, and the colour the red pins stand out on best. The scale is
 * logarithmic, so the difference between one meetup and three reads as
 * clearly as between ten and thirty; past LAND_CAP it stays darkest.
 */
export const LAND_CAP = 30;
export const RAMP: [number, number, number][] = [
  [0xdc, 0xeb, 0xc3],
  [0x9c, 0xc8, 0x86],
  [0x4c, 0x9a, 0x67],
  [0x0f, 0x5e, 0x48],
];

export const HOME: View = { cx: W / 2, cy: H / 2, k: 1 };
