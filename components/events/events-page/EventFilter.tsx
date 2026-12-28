"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Tab } from "@/components/events/events-page/types";

/** Each kind of event wears one of the house's colours, the same one in the pill and its marker. */
const INKS: Record<Tab, { fill: string; text: string }> = {
  all: { fill: "#1c130c", text: "#f5e9cf" },
  "guest-sessions": { fill: "#f6b51e", text: "#1c130c" },
  "curiosity-hour": { fill: "#c8246a", text: "#fff8e6" },
  aarohan: { fill: "#2343b8", text: "#fff8e6" },
  communities: { fill: "#0f5e48", text: "#fff8e6" },
};

const LABELS: [Tab, string][] = [
  ["all", "All events"],
  ["guest-sessions", "Guest sessions"],
  ["curiosity-hour", "Curiosity Hour"],
  ["aarohan", "Aarohan"],
  ["communities", "Communities"],
];

/**
 * The events filter, with a coloured pill that glides to the chosen kind. Every
 * kind is always in sight: one line on a laptop, two across on a phone.
 */
export default function EventFilter({ value, onChange, counts }: { value: Tab; onChange: (v: Tab) => void; counts?: Record<Tab, number> }) {
  const still = useReducedMotion();

  return (
    <div className="rounded-[26px] border-2 border-[#1c130c] bg-[#fffaf0] p-1 lg:w-fit lg:rounded-full">
      <div role="tablist" aria-label="Kind of event" className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:flex">
        {LABELS.map(([v, label]) => {
          const active = v === value;
          const ink = INKS[v];
          return (
            <motion.button
              key={v}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(v)}
              whileTap={still ? undefined : { scale: 0.95 }}
              className={`kz-focus group relative inline-flex h-11 min-w-0 items-center justify-center whitespace-nowrap rounded-full px-2 text-[0.9rem] font-semibold transition-colors duration-300 sm:px-5 sm:text-[0.95rem] ${v === "all" ? "col-span-2 sm:col-span-1" : ""} ${active ? "" : "text-[#1c130c] hover:bg-[#1c130c]/[0.07]"}`}
              style={active ? { color: ink.text } : undefined}
            >
              {active && (
                <motion.span
                  layoutId="event-filter-pill"
                  aria-hidden
                  className="absolute inset-0 rounded-full"
                  style={{ background: ink.fill }}
                  transition={still ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 28, mass: 0.9 }}
                />
              )}
              <span className="relative inline-flex items-center gap-1.5 sm:gap-2.5">
                <span aria-hidden className="h-2 w-2 rotate-45 transition-transform duration-500 group-hover:rotate-[225deg]" style={{ background: active ? ink.text : ink.fill }} />
                {label}
                {counts && (
                  <span className={`min-w-6 rounded-full px-1.5 text-center text-[0.76rem] leading-5 tabular-nums ${active ? "bg-black/15" : "bg-[#1c130c]/[0.08]"}`}>{counts[v]}</span>
                )}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
