import { ArrowLeft, ArrowRight } from "lucide-react";
import type { RegionPalette } from "@/components/meetups/regionColors";

/** Previous / next: a plain arrow in a circle of the region's colour. */
export default function DeckButton({ dir, label, onClick, palette }: { dir: "prev" | "next"; label: string; onClick: () => void; palette: RegionPalette }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{ background: palette.base, color: palette.onBase }}
      className="kz-focus grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-150 hover:scale-105 active:scale-95"
    >
      {dir === "prev" ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
    </button>
  );
}
