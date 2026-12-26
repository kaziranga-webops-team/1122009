"use client";

import { PHONE_WIDE, smallerCopies } from "@/lib/content/api";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, CalendarDays, Mic, Trophy } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import { DateStamp, TicketCard } from "@/components/kz/TicketCard";
import CommunityPatch from "@/components/communities/CommunityPatch";
import { hasResults, isSoon, parseDate, seriesLabel, type EventItem } from "@/lib/events/events";
import { SOFT } from "@/components/events/events-page/constants";
import { stockFor } from "@/components/events/events-page/utils";

/* ═══ Event card ═══════════════════════════════════════════════════ */

export function EventCard({ event, index, onOpen }: { event: EventItem; index: number; onOpen: (e: EventItem) => void }) {
  const reduce = useReducedMotion();
  const [broken, setBroken] = useState(false);
  const d = parseDate(event.date);
  const c = event.community;

  return (
    <motion.article
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
      transition={{ duration: 0.5, delay: Math.min(index, 10) * 0.035, ease: SOFT }}
      className="h-full"
    >
      <TicketCard
        stock={stockFor(event)}
        poster={
          <div className="relative aspect-[16/9]" style={{ background: c?.bg ?? "#ebd9b2" }}>
            {event.imageUrl && !broken ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.imageUrl}
                {...smallerCopies(event.imageUrl, `${PHONE_WIDE}, (max-width: 1024px) 46vw, 30vw`)}
                alt=""
                loading={index < 2 ? "eager" : "lazy"}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => setBroken(true)}
              />
            ) : c ? (
              <span className="grid h-full w-full place-items-center">
                <CommunityPatch c={c} size={76} />
              </span>
            ) : (
              <span className="grid h-full w-full place-items-center">
                <CalendarDays size={36} className="text-[#0f5e48]/45" />
              </span>
            )}
            {event.status === "live-now" && (
              <span className="absolute right-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-[#c8102e] px-2.5 py-1 text-[0.8rem] font-semibold text-white">
                <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> Live now
              </span>
            )}
            {hasResults(event) && (
              <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-[#1c130c] px-2.5 py-1 text-[0.8rem] font-semibold text-[#f6b51e]">
                <Trophy size={13} /> Results
              </span>
            )}
          </div>
        }
      >
        <div className="flex items-start justify-between gap-3">
          <span className="text-[0.88rem] font-semibold text-[#1c130c]/75">{seriesLabel(event)}</span>
          <DateStamp date={d} className="shrink-0" />
        </div>
        <h3 className="kz-serif mt-2 text-[1.2rem] leading-snug text-[#1c130c]">
          {/* the whole ticket opens the details; this is its one real control */}
          <button type="button" onClick={() => onOpen(event)} className="kz-focus text-left after:absolute after:inset-0">
            {event.title}
          </button>
        </h3>
        {event.speaker && (
          <p className="mt-1 flex items-center gap-1.5 truncate text-[0.9rem] text-[#1c130c]/75">
            <Mic size={14} className="shrink-0" /> <span className="truncate">{event.speaker}</span>
          </p>
        )}
        {/* A few lines only; the card opens the full text (EventModal). */}
        {event.description && (
          <p className="mt-1.5 line-clamp-2 sm:line-clamp-3 text-[0.85rem] leading-snug text-[#1c130c]/65">{event.description.replace(/<[^>]+>/g, " ")}</p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          {isSoon(event) ? (
            event.meetLink ? (
              <a
                href={event.meetLink}
                target="_blank"
                rel="noopener noreferrer"
                className="kz-focus relative z-10 inline-flex h-10 items-center gap-2 rounded-full bg-[#c8102e] px-4 text-[0.92rem] font-semibold text-white transition-transform duration-300 hover:-translate-y-0.5"
              >
                {event.status === "live-now" ? "Join live" : "Join session"} <ArrowUpRight size={15} />
              </a>
            ) : (
              <span />
            )
          ) : event.youtubeLink ? (
            <a
              href={event.youtubeLink}
              target="_blank"
              rel="noopener noreferrer"
              className="kz-focus relative z-10 inline-flex h-10 items-center gap-2 rounded-full bg-[#ff0000] pl-3 pr-4 text-[0.92rem] font-semibold text-white transition-transform duration-300 hover:bg-[#d90000]"
            >
              <FaYoutube size={18} aria-hidden="true" />
              Watch
            </a>
          ) : (
            <span className="text-[0.88rem] text-[#1c130c]/60">{event.status === "past-unrecorded" ? "Not recorded" : "Recording soon"}</span>
          )}
          <span className="grid h-9 w-9 place-items-center rounded-full border border-[#1c130c]/20 bg-[#fffaf0]/70 text-[#1c130c] transition-colors duration-300 group-hover:border-[#1c130c] group-hover:bg-[#1c130c] group-hover:text-[#f6b51e]">
            <ArrowUpRight size={16} aria-hidden="true" />
          </span>
        </div>
      </TicketCard>
    </motion.article>
  );
}
