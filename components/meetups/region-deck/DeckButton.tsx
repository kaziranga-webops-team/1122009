import { ArrowLeft, ArrowRight } from "lucide-react";
import type { RegionPalette } from "@/components/meetups/regionColors";

/** Previous / next: a plain arrow on a square of the region's colour, like the arrows under every row. */
export default function DeckButton({ dir, label, onClick, palette }: { dir: "prev" | "next"; label: string; onClick: () => void; palette: RegionPalette }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{ background: palette.base, color: palette.onBase }}
      className="kz-focus grid h-11 w-11 shrink-0 place-items-center rounded-[10px] transition-transform duration-150 active:scale-95"
    >
      {dir === "prev" ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
    </button>
  );
}
