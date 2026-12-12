"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import type { MapGeometry, StateShape } from "@/components/meetups/india-map/types";

/** The map's own controls: the way back to India, and the chip naming what is under the mouse. */
export default function MapChrome({
  geo,
  focus,
  focusShape,
  hoverState,
  hoverDistrict,
  countByState,
  onFocus,
}: {
  geo: MapGeometry | null;
  focus: string | null;
  focusShape: StateShape | null;
  hoverState: string | null;
  hoverDistrict: string | null;
  countByState: Map<string, number>;
  onFocus: (key: string | null) => void;
}) {
  const chip = (() => {
    // The page's caption already names the state in view, so zoomed in the
    // chip only speaks up for the district under the mouse.
    if (focus && focusShape) {
      return hoverDistrict ? { title: hoverDistrict, sub: `District in ${focusShape.name}` } : null;
    }
    if (hoverState) {
      const s = geo?.states.find((x) => x.key === hoverState);
      const n = countByState.get(hoverState) ?? 0;
      return { title: s?.name ?? "", sub: n ? `${n} meetup${n === 1 ? "" : "s"} · click to zoom in` : "No meetups yet · click to look" };
    }
    return null;
  })();

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3 sm:inset-x-5 sm:top-5">
      <div className="flex min-w-0 items-center gap-2">
        <AnimatePresence initial={false}>
          {focus && (
            <motion.button
              key="back"
              type="button"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              onClick={() => onFocus(null)}
              className="kz-focus pointer-events-auto inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#1c130c] px-4 text-[0.82rem] font-semibold text-[#f6b51e] transition-colors hover:bg-[#c8102e] hover:text-[#f5e9cf]"
            >
              <ArrowLeft size={15} /> India
            </motion.button>
          )}
        </AnimatePresence>
        {chip && (
          <div className="min-w-0 rounded-lg bg-[#fffaf0] px-3.5 py-2 shadow-[0_8px_20px_-10px_rgba(10,20,80,0.6)]">
            <p className="truncate text-[0.85rem] font-bold leading-tight">{chip.title}</p>
            <p className="truncate text-[0.7rem] font-semibold text-[#5e4a35]">{chip.sub}</p>
          </div>
        )}
      </div>
    </div>
  );
}
