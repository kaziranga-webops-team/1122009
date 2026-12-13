"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Mic, Play } from "lucide-react";
import BottomSheet from "@/components/kz/BottomSheet";
import CommunityPatch from "@/components/communities/CommunityPatch";
import { formatDate, primaryAction, seriesLabel, type EventItem } from "@/lib/events/events";
import Results from "@/components/events/events-page/Results";

/* ═══ Detail sheet ═════════════════════════════════════════════════ */

export function EventModal({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const action = primaryAction(event);
  const c = event.community;


  return (
    <BottomSheet label={event.title} onClose={onClose}>
        <div className="relative aspect-video w-full overflow-hidden rounded-[16px]" style={{ background: c?.bg ?? "#ebd9b2" }}>
          {event.imageUrl ? (
            <Image src={event.imageUrl} alt="" fill sizes="(max-width: 768px) 100vw, 520px" className="object-cover" unoptimized />
          ) : c ? (
            <span className="grid h-full min-h-[14rem] w-full place-items-center">
              <CommunityPatch c={c} size={120} />
            </span>
          ) : (
            <span className="grid h-full w-full place-items-center">
              <CalendarDays size={56} className="text-[#0f5e48]/40" />
            </span>
          )}
        </div>

        <div className="px-1 pt-4 md:pt-0">
          <p className="text-[0.9rem] font-semibold text-[#c8102e]">
            {seriesLabel(event)}
            {event.date && <span className="text-[#5e4a35]"> · {formatDate(event.date)}</span>}
          </p>
          <h2 className="kz-h2 kz-offset mt-2 text-[clamp(1.3rem,2.2vw,1.7rem)]" style={{ ["--offset" as string]: "rgba(200,16,46,0.28)" }}>{event.title}</h2>
          {event.speaker && (
            <p className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-[#1c130c]/20 px-3 py-1.5 text-[0.85rem] font-semibold text-[#1c130c]">
              <Mic size={14} className="text-[#c8102e]" /> {event.speaker}
            </p>
          )}
          <Results event={event} />
          {event.description && <p className="mt-3 whitespace-pre-line text-[0.95rem] leading-relaxed text-[#4a3a29]">{event.description}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            {action && (
              <a
                href={action.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`kz-btn ${action.kind === "join" ? "kz-btn--forest" : "kz-btn--red"}`}
              >
                {action.kind === "watch" && <Play size={15} fill="currentColor" />}
                {action.label}
              </a>
            )}
            {c && (
              <Link href={`/communities/${c.slug}`} className="kz-btn kz-btn--outline">
                More from {c.name} <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
    </BottomSheet>
  );
}
