"use client";

import { useState } from "react";
import { FaInstagram } from "react-icons/fa";
import { toDirectImageUrl, type MeetupRow } from "@/lib/content/api";
import { formatMeetupDate, instagramEmbedUrl, meetupHosts } from "@/lib/meetups/meetups";
import type { RegionPalette } from "@/components/meetups/regionColors";

/**
 * One white ticket, kept plain: the poster, one dashed tear line, then the
 * venue and under it the date and the place. A solid coloured stub was tried
 * and turned down. Every ticket in a deck is its region's colour.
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
  const [loaded, setLoaded] = useState(false);
  // Once shown it stays, so a ticket thrown to the bottom keeps its poster on the way.
  const [near, setNear] = useState(showImage);
  if (showImage && !near) setNear(true);
  /** The poster's own width ÷ height, so the ticket takes its shape; 4:5 until it loads. */
  const [ratio, setRatio] = useState(0.8);
  const [roomLeft, setRoomLeft] = useState(false);
  const src = meetup.Poster?.trim() && !/canva\.(com|link)\//.test(meetup.Poster) ? toDirectImageUrl(meetup.Poster.trim(), 640) : "";
  const date = formatMeetupDate(meetup.Date) || "Date to come";
  const hosts = meetupHosts(meetup);
  const place = (meetup.City || "").trim();
  const title = meetup.Venue || place || "A Kaziranga meetup";
  const detail = hosts.length ? `Hosted by @${hosts.join(", @")}` : place;

  return (
    <span className="pointer-events-none flex flex-col overflow-hidden rounded-[10px] border bg-[#fffdf8]" style={{ borderColor: `${palette.deep}33` }}>
      <span className="relative block overflow-hidden" style={{ background: palette.tint, aspectRatio: ratio }}>
        {src && near && !failed ? (
          // The poster is shown whole, never cropped: posters carry the date,
          // venue and time in their artwork. The ticket takes the poster's
          // shape; only an unusually long or wide one (outside the clamp) has
          // room left over, which a soft blurred copy of it fills.
          <>
            {/* The city holds the place until its poster arrives. */}
            {!loaded && (
              <span className="kz-display absolute inset-0 grid place-items-center p-5 text-center text-[1.5rem] leading-tight" style={{ color: palette.deep }}>
                {place || title}
              </span>
            )}
            {roomLeft && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" aria-hidden="true" draggable={false} decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-lg" />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              draggable={false}
              loading="lazy"
              decoding="async"
              onLoad={(e) => {
                setLoaded(true);
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                if (!w || !h) return;
                const shape = Math.min(1.2, Math.max(0.72, w / h));
                setRatio(shape);
                setRoomLeft(Math.abs(shape - w / h) > 0.005);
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

      {/* where the stub would tear */}
      <span aria-hidden="true" className="mx-4 mt-0 block shrink-0 border-t-2 border-dashed" style={{ borderColor: `${palette.deep}33` }} />

      <span className="block shrink-0 px-4 pb-4 pt-3" style={{ color: palette.deep }}>
        <span className="kz-display line-clamp-2 block text-[1.05rem] leading-snug">{title}</span>
        <span className="mt-2 flex items-center gap-2 text-[0.88rem] leading-tight">
          <span className="shrink-0 font-semibold tabular-nums">{date}</span>
          {detail && <span className="min-w-0 flex-1 truncate text-right opacity-85">{detail}</span>}
          {/* Says the ticket has a post on its back. */}
          {instagramEmbedUrl(meetup["Instagram Post"]) && <FaInstagram aria-hidden="true" size={14} className={`shrink-0 opacity-75 ${detail ? "" : "ml-auto"}`} />}
        </span>
      </span>
    </span>
  );
}
