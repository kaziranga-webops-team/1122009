import { Lilita_One } from "next/font/google";
import { cdnImage } from "@/lib/content/api";
import type { BarTheme } from "@/lib/content/announcementBar";

/** Margazhi's own display face, for the ribbon and the card's title. */
export const lilita = Lilita_One({ weight: "400", subsets: ["latin"], display: "swap", preload: false });

/**
 * Margazhi's sky: the photograph from margazhi.iitmparadox.org, served
 * resized through Cloudinary. The gradient under it is the same sky, so the
 * look holds if the photo is ever missing.
 */
const SKY_PHOTO = "https://margazhi.iitmparadox.org/assets/sky.webp";
/** One copy for the strip and the card, so it is fetched once. Soft clouds: 1000 wide is plenty. */
export const SKY = `url("${cdnImage(SKY_PHOTO, 1000)}")`;
export const SKY_FALLBACK = "linear-gradient(180deg, #5db7ee 0%, #a9dcfa 100%)";

export interface Look {
  ground: string;
  ink: string;
  ribbon: string;
  ribbonInk: string;
  star: [string, string];
  button: string;
  buttonInk: string;
  /** The colour under the bar's × button, so the strip fades into it. */
  edge: string;
}

export const LOOK: Record<BarTheme, Look> = {
  // Margazhi's site: sky and clouds, a pale yellow ribbon with blue letters, yellow and pink stars.
  sky: {
    ground: `linear-gradient(180deg, rgba(120,196,240,0.35), rgba(160,218,250,0.2)), ${SKY} 50% 38% / cover, ${SKY_FALLBACK}`,
    ink: "#0b3d63",
    ribbon: "#fdec94",
    ribbonInk: "#0e6ab4",
    star: ["#f5c518", "#f06aa8"],
    button: "#ffffff",
    buttonInk: "#0e6ab4",
    edge: "#8fd0f7",
  },
  house: { ground: "#1c130c", ink: "#f5e9cf", ribbon: "#f6b51e", ribbonInk: "#1c130c", star: ["#f6b51e", "#e2387a"], button: "#f6b51e", buttonInk: "#1c130c", edge: "#1c130c" },
  festive: { ground: "linear-gradient(90deg, #a50d26, #c8102e 50%, #a50d26)", ink: "#fff6e6", ribbon: "#f6b51e", ribbonInk: "#7a0a1c", star: ["#f6b51e", "#ffffff"], button: "#fff6e6", buttonInk: "#a50d26", edge: "#a50d26" },
};
