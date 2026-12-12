import type { GalleryRow } from "@/lib/content/api";

/**
 * The gallery page is gone: everything members send in through the gallery
 * form (memes, chat screenshots, photographs, creativity, stickers) is
 * pinned to the meme wall on the Kaziranga Tak page. The rows still come
 * from the gallery sheet / gallery_items table, and their Category decides
 * which filter chip they sit under.
 */
export type WallKind = "meme" | "photo" | "creativity" | "sticker" | "screenshot" | "other";

/** The chips, in the order they are shown, with their labels. */
export const WALL_KINDS: { kind: WallKind; label: string; one: string }[] = [
  { kind: "meme", label: "Memes", one: "Meme" },
  { kind: "photo", label: "Photos", one: "Photo" },
  { kind: "creativity", label: "Creativity", one: "Artwork" },
  { kind: "sticker", label: "Stickers", one: "Sticker" },
  { kind: "screenshot", label: "Screenshots", one: "Screenshot" },
];

/** A row's kind, forgiving of how the category was typed ("Photograph", "photos", "Meme "). */
export function kindOf(row: Pick<GalleryRow, "Category">): WallKind {
  const c = (row.Category || "").trim().toLowerCase();
  if (/^memes?$/.test(c)) return "meme";
  if (/^screenshots?$/.test(c)) return "screenshot";
  if (/^(photo|photos|photograph|photographs|meetup|meetups)$/.test(c)) return "photo";
  if (/^(creativity|art|artwork|drawing)s?$/.test(c)) return "creativity";
  if (/^stickers?$/.test(c)) return "sticker";
  return "other";
}

/** "Meme", "Photo", ... for captions and alt text. */
export const kindLabel = (k: WallKind) => WALL_KINDS.find((w) => w.kind === k)?.one ?? "Picture";

/** Only rows a moderator has approved are shown anywhere. */
export const isApprovedRow = (row: Pick<GalleryRow, "Approved">) => String(row.Approved).trim().toUpperCase() === "TRUE";

/** The one form for submissions: photos, art, stickers and memes alike. */
export const GALLERY_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSd-_J0oyeosBlrEkVFYDyUPvKOIhighKdzm_ngR2j4kFuAZyw/viewform?usp=header";
