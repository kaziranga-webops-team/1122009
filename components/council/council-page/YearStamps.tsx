"use client";

import type { CSSProperties } from "react";
import { personSlug, tenureLabel } from "@/lib/council/council";
import type { Person } from "@/components/council/council-page/types";

/** Every council year as a postage stamp; the one on show is inked in marigold. */
export default function YearStamps({ years, edition, people, onPick }: { years: string[]; edition: string; people: Person[]; onPick: (year: string) => void }) {
  return (
    <div role="group" aria-label="Council year" className="flex flex-wrap gap-3 md:gap-4">
      {years.map((y, i) => {
        const open = y === edition;
        const count = new Set(people.filter((p) => p.tenure === y).map((p) => personSlug(p.name))).size;
        return (
          <button
            key={y}
            type="button"
            onClick={() => onPick(y)}
            aria-pressed={open}
            aria-label={`Council ${tenureLabel(y)}, ${count} people`}
            className="kz-focus kz-stamp block w-[calc(50%-0.375rem)] max-w-[10.5rem] text-left md:w-[10.5rem] lg:w-auto lg:min-w-[8.25rem] lg:[--perf:6px] transition-transform duration-300 hover:-translate-y-1 hover:rotate-0"
            style={{ ["--stamp-bg" as string]: open ? "#f6b51e" : "#fffaf0", rotate: open ? "0deg" : `${i % 2 ? 2 : -2}deg` } as CSSProperties}
          >
            <span
              className="kz-halftone relative block overflow-hidden px-3 pb-3 pt-2.5 text-[#f5e9cf] lg:pb-2 lg:pt-2"
              style={{ background: open ? "#c8102e" : "#0f5e48", ["--dot" as string]: "rgba(0,0,0,0.2)" } as CSSProperties}
            >
              {/* a woven border, like the hem of a gamosa */}
              <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(90deg,#f6b51e_0_6px,transparent_6px_10px,#f5e9cf_10px_12px,transparent_12px_16px)] opacity-90" />
              <span className="kz-display mt-2 block whitespace-nowrap text-[1.4rem] leading-none md:text-[1.6rem] lg:text-[1.35rem]">{tenureLabel(y)}</span>
              <span className="mt-2 block text-[0.78rem] font-semibold opacity-90 lg:hidden">Council</span>
              <span className="mt-1 hidden text-[0.78rem] font-semibold lg:block">{count} people</span>
            </span>
            <span className="mt-2 block text-[0.78rem] font-semibold text-[#1c130c] lg:hidden">
              {count} people{open ? " · on show" : ""}
            </span>
          </button>
        );
      })}
    </div>
  );
}
