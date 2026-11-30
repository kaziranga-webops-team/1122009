"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Loader2, MapPin, X } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { toDirectImageUrl, type MeetupRow } from "@/lib/api";
import { DateStamp } from "@/components/kz/TicketCard";
import { parseMeetupDate } from "@/lib/meetups";

/** "@ana, bob" from the sheet's host column, without the email addresses it also holds. */
export function meetupHosts(m: Pick<MeetupRow, "Host's ID">): string[] {
  return (m["Host's ID"] || "")
    .split(",")
    .map((h) => h.trim())
    .filter((h) => h && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(h))
    .map((h) => h.replace(/^@/, ""));
}

/**
 * Canva posters are shared as design links or canva.link short links; the
 * embeddable view needs the design id. Short links are resolved through a
 * redirect checker, as the gallery always did.
 */
function useCanvaEmbed(url: string) {
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = (url || "").trim();
    setEmbedUrl(null);
    if (!trimmed) return;

    const direct = trimmed.match(/canva\.com\/design\/([a-zA-Z0-9_-]+)/);
    if (direct) {
      setEmbedUrl(`https://www.canva.com/design/${direct[1]}/view?embed`);
      return;
    }
    if (!trimmed.includes("canva.link/")) return;

    let alive = true;
    setLoading(true);
    fetch(`https://www.redirectcheck.org/api/check?url=${encodeURIComponent(trimmed)}`)
      .then((res) => res.json())
      .then((data) => {
        const finalUrl: string | undefined = data?.final_result?.final_url || data?.redirects?.[0]?.to;
        const match = finalUrl?.match(/canva\.com\/design\/([a-zA-Z0-9_-]+)/);
        if (alive && match) setEmbedUrl(`https://www.canva.com/design/${match[1]}/view?embed`);
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [url]);

  return { embedUrl, loading };
}

/** The poster, whatever form it was shared in: a Canva design, an image, or failing that a link. */
export function MeetupPoster({ url, venue }: { url: string; venue: string }) {
  const { embedUrl, loading } = useCanvaEmbed(url);
  const [failed, setFailed] = useState(false);
  const trimmed = (url || "").trim();
  const isCanva = /canva\.(com|link)\//.test(trimmed);

  if (loading) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#fbf1d8] text-[#5e4a35]">
        <Loader2 className="animate-spin" size={28} aria-hidden="true" />
        <span className="kz-label">Finding the poster…</span>
      </div>
    );
  }
  if (embedUrl) {
    return <iframe src={embedUrl} className="absolute inset-0 h-full w-full border-none" allowFullScreen title={`Poster for the meetup at ${venue}`} />;
  }
  if (trimmed && !isCanva && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={toDirectImageUrl(trimmed)} alt={`Poster for the meetup at ${venue}`} onError={() => setFailed(true)} className="absolute inset-0 h-full w-full bg-[#f5e9cf] object-contain" />
    );
  }
  return (
    <div className="kz-cloth absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#c8102e] p-6 text-center text-white">
      <span className="kz-display text-[1.8rem] leading-tight">{venue || "Meetup"}</span>
      {trimmed ? (
        <a href={trimmed} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--sm kz-focus bg-[#f6b51e] text-[#1c130c]">
          View the poster <ArrowUpRight size={15} />
        </a>
      ) : (
        <span className="kz-label text-white/80">No poster for this one</span>
      )}
    </div>
  );
}

/**
 * One meetup, opened from a region's deck: the poster large on one side, and
 * on the other the date stamp, the venue, the hosts and where to see the
 * photos. It is a dialog: Escape or the backdrop closes it, and focus goes
 * back to the card that opened it.
 */
export default function MeetupDetails({ meetup, onClose, onShowOnMap }: { meetup: MeetupRow; onClose: () => void; onShowOnMap?: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const hosts = meetupHosts(meetup);
  const date = parseMeetupDate(meetup.Date);
  const place = [meetup.City, meetup.State].map((s) => (s || "").trim()).filter(Boolean).join(", ");
  const insta = meetup["Instagram Post"]?.trim();
  const region = (meetup.Region || "").trim();
  // Held in a ref so a parent passing a fresh arrow each render does not
  // re-run the focus and scroll-lock effect below.
  const closeFn = useRef(onClose);
  closeFn.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeFn.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="kz-font fixed inset-0 z-[10000] flex items-center justify-center bg-[#1c130c]/70 p-3 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ y: 24, rotate: -1.5, opacity: 0 }}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        transition={{ type: "spring", damping: 26, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92svh] w-full max-w-md flex-col overflow-y-auto border-[3px] border-[#1c130c] bg-[#fbf1d8] text-[#1c130c] shadow-[0_30px_60px_-20px_rgba(28,19,12,0.55)] lg:max-w-4xl lg:flex-row lg:overflow-hidden"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="kz-focus absolute right-3 top-3 z-30 grid h-10 w-10 place-items-center rounded-full border-2 border-[#1c130c] bg-[#fbf1d8] hover:bg-[#f6b51e]"
        >
          <X size={18} />
        </button>

        {/* Poster */}
        <div className="flex shrink-0 items-center justify-center border-b-[3px] border-dashed border-[#1c130c]/40 bg-[#ebd9b2] p-5 lg:w-[45%] lg:border-b-0 lg:border-r-[3px] lg:p-8">
          <div className="relative aspect-[4/5] h-[min(42svh,22rem)] max-w-full overflow-hidden border-2 border-[#1c130c] bg-[#f5e9cf] lg:h-auto lg:w-full">
            <MeetupPoster url={meetup.Poster} venue={meetup.Venue} />
          </div>
        </div>

        {/* The stub */}
        <div className="flex min-w-0 flex-1 flex-col p-6 lg:overflow-y-auto lg:p-9">
          <p className="flex flex-wrap items-center gap-2 pr-10">
            {region && <span className="kz-label rounded-full bg-[#0f5e48] px-3 py-1 text-[0.68rem] text-[#f5e9cf]">{region} region</span>}
          </p>

          <h2 id={titleId} className="kz-display mt-4 text-[clamp(1.9rem,4vw,2.8rem)] leading-[1.05]">
            {meetup.Venue || place || "A Kaziranga meetup"}
          </h2>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            {date ? <DateStamp date={date} className="text-[1.15rem]" /> : <span className="kz-label text-[#5e4a35]">{meetup.Date || "Date to come"}</span>}
            {place && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#5e4a35]">
                <MapPin size={15} className="text-[#0f5e48]" aria-hidden="true" /> {place}
              </span>
            )}
          </div>

          {hosts.length > 0 && (
            <div className="mt-7">
              <p className="kz-label text-[#5e4a35]">Hosted by</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {hosts.map((h) => (
                  <li key={h}>
                    <a
                      href={`https://instagram.com/${encodeURIComponent(h)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kz-focus inline-flex items-center gap-1.5 rounded-full border-2 border-[#1c130c] px-3 py-1.5 text-[0.9rem] font-semibold transition-colors hover:bg-[#f6b51e]"
                    >
                      <FaInstagram size={14} aria-hidden="true" /> @{h}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-auto flex flex-wrap gap-3 pt-8">
            {onShowOnMap && (
              <button type="button" onClick={onShowOnMap} className="kz-btn kz-btn--sm kz-focus bg-[#1c130c] text-[#f6b51e]">
                <MapPin size={15} /> Show on the map
              </button>
            )}
            {insta && (
              <a href={insta} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--sm kz-focus bg-[#c8102e] text-white">
                <FaInstagram size={15} /> See the photos
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
