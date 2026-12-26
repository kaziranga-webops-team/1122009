"use client";

import { PHONE_WIDE, smallerCopies } from "@/lib/content/api";
import Link from "next/link";
import { ArrowRight, MapPin, Mic, Trophy } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import { asDate, type Item, type Kind } from "@/components/home/lately/feed";
import BottomSheet from "@/components/kz/BottomSheet";
import { DateStamp, TicketCard, type TicketStock } from "@/components/kz/TicketCard";

const KIND: Record<Exclude<Kind, "results">, { label: string; stock: TicketStock }> = {
  open: { label: "Registration open", stock: "pink" },
  event: { label: "House event", stock: "cream" },
  session: { label: "Session", stock: "sky" },
  meetup: { label: "Meetup", stock: "mint" },
  tak: { label: "Kaziranga Tak", stock: "marigold" },
};

/* ─── Cards ─────────────────────────────────────────────────────────── */

/** The grounds for an event with no poster, so two side by side are not twins. */
const PLAIN = [
  { background: "#2343b8", color: "#f6b51e" },
  { background: "#0f5e48", color: "#f5e9cf" },
  { background: "#f6b51e", color: "#1c130c" },
];

function Poster({ item }: { item: Item }) {
  return item.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.image} {...smallerCopies(item.image, `${PHONE_WIDE}, 33vw`)} alt="" loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
  ) : (
    <span
      className="kz-halftone grid aspect-video w-full place-items-center px-6 text-center font-[family-name:var(--kz-f-display)] text-[1.5rem] leading-tight"
      style={{ ...PLAIN[item.title.length % PLAIN.length], ["--dot" as string]: "rgba(28,19,12,0.16)" }}
    >
      {item.title}
    </span>
  );
}

function Action({ item, className = "" }: { item: Item; className?: string }) {
  if (!item.href || !item.cta) return null;
  const watch = /youtube/i.test(item.cta);
  // A recording: YouTube red with its logo, so it reads as "this opens a video".
  const cls = watch
    ? `kz-focus inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#ff0000] pl-3 pr-4 text-[0.88rem] font-semibold text-white transition-colors hover:bg-[#d90000] ${className}`
    : `kz-btn kz-btn--sm ${item.kind === "open" ? "kz-btn--red" : "kz-btn--ink"} ${className}`;
  const body = watch ? (
    <>
      <FaYoutube size={18} aria-hidden="true" /> {item.cta}
    </>
  ) : (
    <>
      {item.cta} <ArrowRight size={14} />
    </>
  );
  return item.internal ? (
    <Link href={item.href} className={cls} onClick={(e) => e.stopPropagation()}>
      {body}
    </Link>
  ) : (
    <a href={item.href} target="_blank" rel="noopener noreferrer" className={cls} onClick={(e) => e.stopPropagation()}>
      {body}
    </a>
  );
}

/** An event, session, meetup or episode, as a cinema ticket. */
export function FeedTicket({ item, onOpen }: { item: Item; onOpen: (i: Item) => void }) {
  const kind = KIND[item.kind as Exclude<Kind, "results">];
  return (
    <TicketCard stock={kind.stock} poster={<Poster item={item} />}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[0.78rem] font-semibold text-[#1c130c]/70">{item.series ?? kind.label}</span>
        <DateStamp date={asDate(item.time)} className="shrink-0" />
      </div>
      <h3 className="kz-serif mt-1.5 text-[1.05rem] leading-snug text-[#1c130c]">
        <button type="button" onClick={() => onOpen(item)} className="kz-focus text-left after:absolute after:inset-0 after:content-['']">
          {item.title}
        </button>
      </h3>
      {item.description && <p className="mt-1 line-clamp-3 text-[0.8rem] leading-snug text-[#1c130c]/65">{item.description}</p>}
      {item.place && (
        <p className="mt-1 inline-flex min-w-0 items-center gap-1.5 text-[0.78rem] font-semibold text-[#5e4a35]">
          {item.kind === "meetup" ? <MapPin size={12} /> : <Mic size={12} />}
          <span className="truncate">{item.place}</span>
        </p>
      )}
      <div className="relative z-[1] mt-auto pt-3">
        <Action item={item} />
      </div>
    </TicketCard>
  );
}

const MEDALS = ["#f6b51e", "#cfd4dc", "#d08a4a"];

/** A finished event with its winners: a results board, not a ticket. */
export function ResultsBoard({ item }: { item: Item }) {
  const podium = item.podium ?? [];
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[6px] bg-[#1c130c] p-2 text-[#f5e9cf] shadow-[0_2px_0_rgba(28,19,12,0.15)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[6px_6px_0_#c8102e]">
      <div className="relative overflow-hidden rounded-[3px]">
        <Poster item={item} />
        <span className="kz-label absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-[6px] bg-[#f6b51e] px-2.5 py-1 text-[0.62rem] text-[#1c130c]">
          <Trophy size={12} aria-hidden="true" /> Results
        </span>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="kz-serif text-[1.3rem] leading-tight text-[#f6b51e]">{item.title}</h3>
          <DateStamp date={asDate(item.time)} className="shrink-0 border-[#f6b51e]/80 text-[0.78rem] text-[#f6b51e] mix-blend-normal" />
        </div>
        {item.series && <p className="kz-label mt-1 text-[#f5e9cf]/60">{item.series}</p>}
        <ol className="mt-3 space-y-2">
          {podium.map((p, i) => (
            <li key={p.place} className="flex items-center gap-3">
              <span
                className="kz-sign grid h-7 w-7 shrink-0 place-items-center rounded-full text-[0.8rem] text-[#1c130c]"
                style={{ background: MEDALS[i] }}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="sr-only">{p.place}: </span>
                <span className="block truncate font-semibold">{p.who}</span>
              </span>
            </li>
          ))}
        </ol>
        {item.mentions && <p className="mt-3 line-clamp-2 text-[0.8rem] text-[#f5e9cf]/65">Honourable mentions: {item.mentions}</p>}
        {item.href && item.cta && (
          <div className="mt-auto pt-4">
            <Action item={{ ...item, kind: "event" }} className="!bg-[#f5e9cf] !text-[#1c130c]" />
          </div>
        )}
      </div>
    </article>
  );
}


/** An event's full details, in a sheet that rises gently from the bottom. */
export function FeedSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const kind = item.kind === "results" ? null : KIND[item.kind as Exclude<Kind, "results">];
  return (
    <BottomSheet label={item.title} onClose={onClose}>
      <div className="aspect-video w-full overflow-hidden rounded-[16px] bg-[#ebd9b2]">
        <Poster item={item} />
      </div>
      <div className="px-1 pt-4 md:pt-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[0.9rem] font-semibold text-[#c8102e]">{item.series ?? kind?.label}</span>
          <DateStamp date={asDate(item.time)} />
        </div>
        <h2 className="kz-serif mt-2 text-[clamp(1.3rem,2.2vw,1.7rem)] leading-tight">{item.title}</h2>
        {item.place && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-[0.95rem] font-semibold text-[#5e4a35]">
            {item.kind === "meetup" ? <MapPin size={15} /> : <Mic size={15} />}
            {item.place}
          </p>
        )}
        {item.description && <p className="mt-3 whitespace-pre-line text-[0.95rem] leading-relaxed text-[#1c130c]/85">{item.description}</p>}
        <div className="mt-5">
          <Action item={item} />
        </div>
      </div>
    </BottomSheet>
  );
}
