"use client";

import { motion } from "framer-motion";
import { ArrowRight, CalendarDays } from "lucide-react";
import { formatMeetupDate, type MeetupPin } from "@/lib/meetups/meetups";
import { swap } from "./constants";

/** The headline carries the numbers: a sentence, not a row of counters. */
export default function IndiaHead({
  meetups,
  cities,
  loading,
  next,
  onShowNext,
}: {
  meetups: number;
  cities: number;
  loading: boolean;
  /** The next meetup on the calendar, if any. */
  next: MeetupPin | null;
  onShowNext: (key: string) => void;
}) {
  const ready = !loading || meetups > 0;
  return (
    <motion.div {...swap}>
      <h1 className="kz-display kz-offset text-[clamp(2.6rem,4.6vw,4.8rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#e2387a" }}>
        {ready && cities ? (
          <>
            We&rsquo;ve met up in <span className="whitespace-nowrap">{cities} {cities === 1 ? "city" : "cities"}</span>
          </>
        ) : (
          "We meet up all over India"
        )}
        <span className="text-[#f5e9cf]">.</span>
      </h1>
      {next && (
        <button
          type="button"
          onClick={() => onShowNext(next.key)}
          className="kz-focus group mt-6 inline-flex min-h-11 max-w-full items-center gap-3 rounded-full bg-[#f6b51e] py-2 pl-3 pr-4 text-left text-[#1c130c] transition-colors hover:bg-[#f5e9cf]"
        >
          <CalendarDays size={17} className="shrink-0" />
          <span className="min-w-0 truncate text-[0.9rem]">
            <span className="font-bold">Next meetup:</span> {next.city || next.venue} · {formatMeetupDate(next.date)}
          </span>
          <ArrowRight size={15} className="shrink-0 transition-transform group-hover:translate-x-0.5" />
        </button>
      )}
    </motion.div>
  );
}
