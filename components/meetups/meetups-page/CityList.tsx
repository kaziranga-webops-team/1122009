"use client";

import { ArrowRight, MapPin } from "lucide-react";
import { JOIN_URL } from "@/components/kz/header/constants";
import { byCity, formatMeetupDate, newestFirst, type MeetupPin } from "@/lib/meetups/meetups";

export default function CityList({
  pins,
  name,
  onHover,
  onShow,
}: {
  pins: MeetupPin[];
  name: string | null;
  onHover: (key: string | null) => void;
  onShow: (key: string) => void;
}) {
  if (!pins.length) {
    return (
      <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--sm bg-[#f6b51e] text-[#1c130c]">
        Join the house <ArrowRight size={15} />
      </a>
    );
  }
  const cities = byCity(pins);
  return (
    <div
      aria-label={`Meetups in ${name ?? "this state"}`}
      // On a laptop the list scrolls inside the first screen, so the map
      // never moves while it is being read.
      className="rounded-xl bg-[#fffaf0] p-2 text-[#1c130c] lg:max-h-[min(40vh,26rem)] lg:overflow-y-auto"
    >
      {cities.map((c) => (
        <section key={c.key} className="px-2 py-2">
          <h2 className="flex items-center gap-2 pb-1">
            <MapPin size={13} className="text-[#c8102e]" />
            <span className="kz-h3 text-[0.74rem]">{c.name}</span>
            <span className="ml-auto text-[0.74rem] font-bold tabular-nums text-[#5e4a35]">{c.items.length}</span>
          </h2>
          <ul>
            {[...c.items].sort(newestFirst).map((m) => (
              <li key={m.key}>
                <button
                  type="button"
                  onPointerEnter={() => onHover(m.key)}
                  onPointerLeave={() => onHover(null)}
                  onFocus={() => onHover(m.key)}
                  onBlur={() => onHover(null)}
                  onClick={() => onShow(m.key)}
                  className="group flex w-full items-baseline gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-[#f6b51e]/40"
                >
                  <span className="kz-sign w-[5.4rem] shrink-0 text-[0.72rem] tabular-nums text-[#c8102e]">
                    {formatMeetupDate(m.date)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[0.88rem] font-semibold">{m.venue}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
