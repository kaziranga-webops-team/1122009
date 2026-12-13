"use client";

import { LAND_CAP } from "@/components/meetups/india-map/constants";
import { LAND_GRADIENT, landFill } from "@/components/meetups/india-map/utils";
import type { States } from "./types";

/** Chips, tinted with the state's own colour on the map, so the list doubles
 *  as the map's key. A sideways row on a phone, wrapped on a laptop. */
export default function StateChips({ states, loading, onPick }: { states: States; loading: boolean; onPick: (key: string) => void }) {
  return (
    <div>
      {/* The chips are tinted like the map, so their key sits with them. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-[0.95rem] text-[#f5e9cf]/80">Pick a state</p>
        <p className="flex items-center gap-2 text-[0.72rem] font-semibold tabular-nums text-[#f5e9cf]/80">
          <span>Meetups</span>
          <span>1</span>
          <span aria-hidden="true" className="h-2 w-20 rounded-full" style={{ background: LAND_GRADIENT }} />
          <span>{LAND_CAP}+</span>
        </p>
      </div>
      <ul className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {loading && states.length === 0
          ? Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="h-9 w-28 shrink-0 animate-pulse rounded-full bg-[#f5e9cf]/20" />
            ))
          : states.map((s) => (
              <li key={s.key} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onPick(s.key)}
                  className="group inline-flex min-h-9 items-center gap-2 rounded-full bg-[#fffaf0] py-1.5 pl-2 pr-3 text-[0.82rem] font-semibold text-[#1c130c] transition-colors hover:bg-[#f6b51e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6b51e]"
                >
                  <span className="h-4 w-4 rounded-full ring-1 ring-[#1c130c]/15" style={{ background: landFill(s.items.length) }} />
                  {s.name}
                  <span className="tabular-nums text-[#5e4a35]">{s.items.length}</span>
                </button>
              </li>
            ))}
      </ul>
    </div>
  );
}
