"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { toDirectImageUrl } from "@/lib/content/api";
import { formatMeetupDate, type MeetupPin } from "@/lib/meetups/meetups";

/**
 * One meetup, as the map shows it. It sits in the page beside the map (under
 * it on a phone) rather than on top of it, so it is flat and framed like the
 * list it replaces: poster on the left, the facts on the right. A marker can
 * stand for several meetups — Agra alone has eleven — so the card pages
 * through them instead of stacking eleven cards on one point.
 */
export default function MeetupCard({
  meetups,
  index,
  onIndex,
  onBack,
  backLabel,
  places,
  className = "",
}: {
  /** Newest first. Never empty. */
  meetups: MeetupPin[];
  index: number;
  onIndex: (i: number) => void;
  /** Puts the card away and brings back whatever it replaced. */
  onBack: () => void;
  backLabel: string;
  /** The towns one marker covers, when it covers more than one. */
  places?: string[];
  className?: string;
}) {
  const m = meetups[Math.min(index, meetups.length - 1)];
  const many = meetups.length > 1;
  const place = [m.city, m.state].filter(Boolean).join(", ");

  return (
    <article aria-label={m.venue || place} className={`kz-font scroll-mb-4 overflow-hidden rounded-xl bg-[#fffaf0] text-[#1c130c] ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-[#1c130c]/10 px-2 py-1">
        <button
          type="button"
          onClick={onBack}
          className="kz-focus inline-flex min-h-11 items-center gap-2 px-2 text-[0.85rem] font-semibold transition-colors hover:text-[#c8102e]"
        >
          <ArrowLeft size={15} /> {backLabel}
        </button>
        {places && places.length > 1 && (
          <p className="min-w-0 truncate px-2 text-[0.75rem] font-semibold text-[#5e4a35]" title={places.join(" · ")}>
            {places.join(" · ")}
          </p>
        )}
      </div>

      <div className="flex gap-4 p-3">
        <Poster key={m.key} src={m.poster} city={m.city} />

        <div className="flex min-w-0 flex-1 flex-col py-1">
          <p className="kz-sign text-[0.78rem] tabular-nums text-[#c8102e]">{formatMeetupDate(m.date) || "Date to come"}</p>
          <h2 className="kz-display mt-1.5 line-clamp-3 text-[1.25rem] leading-snug">{m.venue || place}</h2>
          {place && (
            <p className="mt-2 flex items-start gap-1.5 text-[0.82rem] font-semibold leading-snug text-[#5e4a35]">
              <MapPin size={14} className="mt-[0.12rem] shrink-0 text-[#0f5e48]" />
              <span>{place}</span>
            </p>
          )}
          {m.instagram && (
            <div className="mt-auto pt-4">
              <a
                href={m.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full bg-[#1c130c] px-4 text-[0.8rem] font-semibold text-[#f5e9cf] transition-colors hover:bg-[#0f5e48]"
              >
                <FaInstagram size={14} /> See the post
              </a>
            </div>
          )}
        </div>
      </div>

      {many && (
        <div className="flex items-center justify-between gap-3 border-t border-[#1c130c]/10 px-3 py-1">
          <span className="text-[0.78rem] font-bold tabular-nums text-[#5e4a35]">
            {index + 1} of {meetups.length} meetups here
          </span>
          <div className="flex items-center gap-1">
            <PageButton label="Newer meetup" disabled={index === 0} onClick={() => onIndex(index - 1)}>
              <ArrowLeft size={15} />
            </PageButton>
            <PageButton label="Older meetup" disabled={index === meetups.length - 1} onClick={() => onIndex(index + 1)}>
              <ArrowRight size={15} />
            </PageButton>
          </div>
        </div>
      )}
    </article>
  );
}

function PageButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="kz-focus grid h-11 w-11 place-items-center rounded-full transition-colors enabled:hover:bg-[#1c130c] enabled:hover:text-[#f5e9cf] disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/**
 * Posters are 4:5 or square. The frame is 4:5, which keeps the card one
 * height whichever meetup it is on; the poster always shows whole inside it.
 */
function Poster({ src, city }: { src: string; city: string }) {
  const [failed, setFailed] = useState(false);
  const url = src ? toDirectImageUrl(src) : "";

  return (
    <div className="relative aspect-[4/5] w-[7.5rem] shrink-0 self-start overflow-hidden rounded-md bg-[#dcebd8] sm:w-[9.5rem]">
      {url && !failed ? (
        // Plain imgs: posters come from several hosts, and next/image would
        // need each one allow-listed for no gain at this size.
        /* eslint-disable @next/next/no-img-element */
        <>
          {/* Whole, never cropped; a blurred copy fills any room left over. */}
          <img src={url} alt="" aria-hidden="true" decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-lg" />
          <img
            src={url}
            alt=""
            decoding="async"
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-contain"
          />
          {/* eslint-enable @next/next/no-img-element */}
        </>
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-[#0f5e48] p-3 text-center">
          <span className="kz-label text-[0.6rem] text-white/80">{city || "Meetup"}</span>
        </div>
      )}
    </div>
  );
}
