"use client";

import { tenureLabel } from "@/lib/council/council";

export type TenureCount = { tenure: string; count: number };

/**
 * Whose meetups to show: everyone's (the default) or one council's year, so
 * each council is credited with its own. It stands twice on the page, on the
 * sea beside the map and on paper above the regions; both set the same choice.
 */
export default function TenurePicker({
  options,
  total,
  value,
  onChange,
  ground,
  className = "",
}: {
  /** Newest first. */
  options: TenureCount[];
  total: number;
  /** Null for all of them. */
  value: string | null;
  onChange: (tenure: string | null) => void;
  ground: "sea" | "paper";
  className?: string;
}) {
  // One council's meetups only: nothing to choose between.
  if (options.length < 2) return null;
  const on = ground === "sea" ? "bg-[#f6b51e] text-[#1c130c]" : "bg-[#1c130c] text-[#f6b51e]";
  const off = ground === "sea" ? "text-[#f5e9cf] hover:bg-[#f5e9cf]/15" : "text-[#1c130c] hover:bg-[#1c130c]/[0.07]";
  const frame = ground === "sea" ? "border-[#f5e9cf]/45" : "border-[#1c130c]/30 bg-[#fffaf0]";

  return (
    <div role="group" aria-label="Meetups by council year" className={`inline-flex max-w-full gap-1 rounded-[10px] border p-1 ${frame} ${className}`}>
      {[{ tenure: null, count: total }, ...options].map(({ tenure, count }) => (
        <button
          key={tenure ?? "all"}
          type="button"
          aria-pressed={value === tenure}
          onClick={() => onChange(tenure)}
          className={`kz-focus inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-[7px] px-3 text-[0.9rem] font-semibold tabular-nums transition-colors duration-200 sm:px-3.5 ${value === tenure ? on : off}`}
        >
          {tenure ? tenureLabel(tenure) : "All"}
          <span className="text-[0.8rem] font-medium opacity-75">{count}</span>
        </button>
      ))}
    </div>
  );
}
