"use client";

import { useState } from "react";
import { FaInstagram } from "react-icons/fa";
import { toDirectImageUrl, type MeetupRow } from "@/lib/content/api";
import { formatMeetupDate, instagramEmbedUrl, meetupHosts } from "@/lib/meetups/meetups";
import type { RegionPalette } from "@/components/meetups/regionColors";

/**
 * One ticket, kept plain: the poster, a single perforation with a notch at
 * each end, then the venue (Yatra), the date (Akasha) and one detail line
 * (Mukta). Every ticket in a deck is its region's colour.
 */
export default function TicketFace({
  meetup,
  palette,
  showImage,
}: {
  meetup: MeetupRow;
  palette: RegionPalette;
  /** Only the cards near the top load their poster. */
  showImage: boolean;
}) {
  const [failed, setFailed] = useState(false);
  /** The poster's own width ÷ height, so the ticket takes its shape; 4:5 until it loads. */
  const [ratio, setRatio] = useState(0.8);
  const src = meetup.Poster?.trim() && !/canva\.(com|link)\//.test(meetup.Poster) ? toDirectImageUrl(meetup.Poster.trim(), 640) : "";
  const date = formatMeetupDate(meetup.Date) || "Date to come";
  const hosts = meetupHosts(meetup);
  const place = (meetup.City || "").trim();
  const title = meetup.Venue || place || "A Kaziranga meetup";
  const detail = hosts.length ? `Hosted by @${hosts.join(", @")}` : place;

  return (
    <span className="pointer-events-none flex flex-col overflow-hidden rounded-[10px] border bg-[#fffdf8]" style={{ borderColor: `${palette.deep}33` }}>
      <span className="relative block overflow-hidden" style={{ background: palette.tint, aspectRatio: ratio }}>
        {src && showImage && !failed ? (
          // The poster is shown whole, never cropped: posters carry the date,
          // venue and time in their artwork. The ticket takes the poster's
          // shape; only an unusually long or wide one (outside the clamp) has
          // room left over, which a soft blurred copy of it fills.
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" aria-hidden="true" draggable={false} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-lg" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              draggable={false}
              loading="lazy"
              decoding="async"
              onLoad={(e) => {
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                if (w && h) setRatio(Math.min(1.2, Math.max(0.6, w / h)));
              }}
              onError={() => setFailed(true)}
              className="absolute inset-0 h-full w-full object-contain"
            />
          </>
        ) : (
          <span className="absolute inset-0 grid place-items-center p-5 text-center" style={{ background: palette.base }}>
            <span className="kz-display text-[1.5rem] leading-tight" style={{ color: palette.onBase }}>
              {place || title}
            </span>
          </span>
        )}
      </span>

      {/* the one perforation, with a notch at each end */}
      <span aria-hidden="true" className="relative block h-0 shrink-0">
        <span className="absolute inset-x-4 top-0 border-t-2 border-dashed" style={{ borderColor: `${palette.deep}40` }} />
        <span className="absolute -left-2 top-0 h-4 w-4 -translate-y-1/2 rounded-full" style={{ background: palette.tint }} />
        <span className="absolute -right-2 top-0 h-4 w-4 -translate-y-1/2 rounded-full" style={{ background: palette.tint }} />
      </span>

      <span className="block shrink-0 px-4 pb-3.5 pt-3" style={{ color: palette.deep }}>
        <span className="kz-display line-clamp-2 block text-[1rem] leading-snug">{title}</span>
        <span className="mt-1.5 flex items-center justify-between gap-3">
          <span className="kz-sign shrink-0 text-[0.9rem] tabular-nums">{date}</span>
          {detail && <span className="min-w-0 flex-1 truncate text-right text-[0.8rem] opacity-80">{detail}</span>}
          {/* Says the ticket has a post on its back. */}
          {instagramEmbedUrl(meetup["Instagram Post"]) && <FaInstagram aria-hidden="true" size={13} className="shrink-0 opacity-70" />}
        </span>
      </span>
    </span>
  );
}
