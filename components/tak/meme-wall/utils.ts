import type { GalleryRow } from "@/lib/content/api";
import { isApprovedRow } from "@/components/tak/memes";

export const parseTime = (t: string) => {
  const n = Date.parse(t || "");
  return Number.isFinite(n) ? n : 0;
};

export function showDate(time: number): string {
  if (!time) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(time));
}

export const wallRows = (rows: GalleryRow[] | null) => (rows || []).filter((r) => isApprovedRow(r) && r.Image_url?.trim());
