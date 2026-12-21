/**
 * The Study zone's card colours: light tints of the house's four colours,
 * so the cards stay quiet on the cream page and the page's ink leads. Each
 * card carries one hue: `front` is the card, `back` the folder behind it
 * (a step deeper), `deep` its text and icons.
 */
export type Hue = "forest" | "cobalt" | "red" | "marigold";

export const TINTS: Record<Hue, { front: string; back: string; deep: string }> = {
  forest: { front: "#e4f0ea", back: "#c7e0d3", deep: "#0b4a39" },
  cobalt: { front: "#e8ecfa", back: "#cdd6f3", deep: "#1b2f8a" },
  red: { front: "#fae8e9", back: "#f2cdd1", deep: "#8f0d24" },
  marigold: { front: "#fdf3da", back: "#f5dea3", deep: "#674500" },
};
