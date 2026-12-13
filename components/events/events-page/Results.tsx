"use client";

import { Trophy } from "lucide-react";
import type { EventItem } from "@/lib/events/events";

/** An event's winners, runners-up and mentions, on a marigold card; nothing when there are none. */
export default function Results({ event }: { event: EventItem }) {
  const rows = [
    { medal: "🥇", role: "Winner", name: event.winner },
    { medal: "🥈", role: "1st runner-up", name: event.runnerUp1 },
    { medal: "🥉", role: "2nd runner-up", name: event.runnerUp2 },
    { medal: "🎖️", role: "Honourable mentions", name: event.honourableMentions },
  ].filter((r) => r.name);
  if (!rows.length) return null;
  return (
    <div className="kz-halftone mt-6 border-2 border-[#1c130c] bg-[#f6b51e] p-5" style={{ ["--dot" as string]: "rgba(120,60,0,0.2)" }}>
      <p className="kz-label flex items-center gap-2 text-[#1c130c]">
        <Trophy size={14} /> Results
      </p>
      <ul className="mt-3 space-y-2.5">
        {rows.map((r) => (
          <li key={r.role} className="flex items-start gap-3">
            <span className="text-xl leading-none">{r.medal}</span>
            <span>
              <span className="kz-label block text-[0.62rem] text-[#7a3d06]">{r.role}</span>
              <span className="font-semibold text-[#1c130c]">{r.name}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
