import type { Region } from "@/lib/portal/regions";

/**
 * One colour per region, taken from that region's own illustration
 * (public/images/regions/<region>-640.webp), so a region's panel and every
 * ticket in its deck visibly belong to its picture. Sampled with sharp and
 * checked by eye; the sun is the same marigold in most pictures, so each
 * region takes the colour that is only its own:
 *
 *   Bengaluru   forest green of the Vidhana Soudha gardens
 *   Chandigarh  the open sky behind the Open Hand
 *   Chennai     the gopuram's temple red
 *   Delhi       the marigold sun the Qutub Minar stands against
 *   Hyderabad   the Charminar's pink
 *   Kolkata     the Howrah Bridge's night indigo
 *   Lucknow     Rumi Darwaza sandstone
 *   Mumbai      the cobalt sea and sky round the Gateway
 *   Patna       the sage of the Golghar and the Ganga
 *   Other       Kaziranga tea-garden green
 *
 * `base` is the colour itself (name plate, date chip), `onBase` the text set
 * on it, `tint` the panel ground, `deep` the text and edges on the tint.
 * Every text pair is AA (4.5:1 or better).
 */
export interface RegionPalette {
  base: string;
  onBase: string;
  tint: string;
  deep: string;
}

export const REGION_COLORS: Record<Region, RegionPalette> = {
  Bengaluru: { base: "#145c46", onBase: "#ffffff", tint: "#e4f0ea", deep: "#0c3b2d" },
  Chandigarh: { base: "#4fbfd3", onBase: "#0b3640", tint: "#e3f7fb", deep: "#0b4a57" },
  Chennai: { base: "#c9122d", onBase: "#ffffff", tint: "#fbe6e6", deep: "#7d0c1c" },
  Delhi: { base: "#f5b41d", onBase: "#1c130c", tint: "#fdf1d2", deep: "#5f4105" },
  Hyderabad: { base: "#e33b75", onBase: "#140a08", tint: "#fce6ee", deep: "#8a1640" },
  Kolkata: { base: "#222c58", onBase: "#ffffff", tint: "#e7e9f3", deep: "#222c58" },
  Lucknow: { base: "#9d6118", onBase: "#ffffff", tint: "#f7ecd9", deep: "#5c370a" },
  Mumbai: { base: "#2543b3", onBase: "#ffffff", tint: "#e5eafa", deep: "#1a2f80" },
  Patna: { base: "#97b3a3", onBase: "#163a2e", tint: "#e9f1ec", deep: "#1b4738" },
  Other: { base: "#296954", onBase: "#ffffff", tint: "#e5f0ea", deep: "#173f32" },
};

export const regionPalette = (r: Region): RegionPalette => REGION_COLORS[r] ?? REGION_COLORS.Other;
