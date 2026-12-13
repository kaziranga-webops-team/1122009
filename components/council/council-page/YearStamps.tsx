"use client";

import type { CSSProperties } from "react";
import { tenureLabel } from "@/lib/council/council";
import type { Person } from "@/components/council/council-page/types";

/** Every council year as a postage stamp; the one on show is inked in marigold. */
export default function YearStamps({ years, edition, people, onPick }: { years: string[]; edition: string; people: Person[]; onPick: (year: string) => void }) {
  return (
    <div role="group" aria-label="Council year" className="flex flex-wrap gap-4 md:justify-end">
      {years.map((y, i) => {
        const open = y === edition;
        const count = people.filter((p) => p.tenure === y).length;
        return (
          <button
            key={y}
            type="button"
            onClick={() => onPick(y)}
            aria-pressed={open}
            aria-label={`Council ${tenureLabel(y)}, ${count} people`}
            className="kz-focus kz-stamp block w-[10.5rem] text-left transition-transform duration-300 hover:-translate-y-1 hover:rotate-0"
            style={{ ["--stamp-bg" as string]: open ? "#f6b51e" : "#fffaf0", rotate: open ? "0deg" : `${i % 2 ? 2 : -2}deg` } as CSSProperties}
          >
            <span
              className="kz-halftone relative block overflow-hidden px-3 pb-3 pt-2.5 text-[#f5e9cf]"
              style={{ background: open ? "#c8102e" : "#0f5e48", ["--dot" as string]: "rgba(0,0,0,0.2)" } as CSSProperties}
            >
              {/* a woven border, like the hem of a gamosa */}
              <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(90deg,#f6b51e_0_6px,transparent_6px_10px,#f5e9cf_10px_12px,transparent_12px_16px)] opacity-90" />
              <span className="kz-display mt-2 block whitespace-nowrap text-[1.6rem] leading-none">{tenureLabel(y)}</span>
              <span className="mt-2 block text-[0.78rem] font-semibold opacity-90">Council</span>
            </span>
            <span className="mt-2 block text-[0.78rem] font-semibold text-[#1c130c]">
              {count} people{open ? " · on show" : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}
