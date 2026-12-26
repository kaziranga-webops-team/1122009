"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, MapPin, RotateCcw } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { toDirectImageUrl, type MeetupRow } from "@/lib/content/api";
import { formatMeetupDate, instagramEmbedUrl } from "@/lib/meetups/meetups";
import type { RegionPalette } from "@/components/meetups/regionColors";
import { IDLE_MS, POST_WIDTH, TOP_Z } from "@/components/meetups/region-deck/constants";

/**
 * The back of a ticket: the meetup's Instagram post, live, so its photos can
 * be swiped right here. While it is showing, a swipe moves the photos, not
 * the pile; the turn-back button (or Escape) puts the ticket face up again.
 * Instagram's frame cannot tell us when a post was deleted or made private,
 * so "Open in Instagram" is always there as the way out.
 */
export default function PostSide({
  meetup,
  palette,
  reduce,
  onBack,
  onShowOnMap,
}: {
  meetup: MeetupRow;
  palette: RegionPalette;
  reduce: boolean;
  onBack: (refocus: boolean) => void;
  onShowOnMap?: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const link = (meetup["Instagram Post"] || "").trim();
  const embed = instagramEmbedUrl(link);
  const [loaded, setLoaded] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  // Instagram lays its post out no narrower than ~326 px; a ticket is
  // narrower, so the post is drawn at that width and scaled down to fit
  // rather than scrolling sideways inside the ticket.
  const frameRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = box.w ? Math.min(1, box.w / POST_WIDTH) : 1;

  // The post's frame says how tall it is (a MEASURE message). Drawn at that
  // full height it has no scrollbars of its own; the ticket's back scrolls
  // instead, with its bar hidden. Until it reports, it fills the back.
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [postH, setPostH] = useState(0);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== "https://www.instagram.com" || e.source !== iframeRef.current?.contentWindow) return;
      try {
        const data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        const h = Number(data?.details?.height);
        if (data?.type === "MEASURE" && h > 0) setPostH(h);
      } catch {
        // Not one of Instagram's messages.
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  const frameH = postH || box.h / scale;

  // The ticket turns back by itself: at a tap anywhere outside it, or after
  // IDLE_MS left alone. It waits while the pointer is over it or the post
  // has focus (a tap inside Instagram's frame moves focus into it, which is
  // the only sign of use the frame lets through), and every scroll of the
  // post starts the wait again.
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const hovered = useRef(false);
  const idle = useRef<number | undefined>(undefined);
  const arm = useCallback(() => {
    window.clearTimeout(idle.current);
    // Only the post's own frame holds the wait: the turn-back button has
    // focus from the start, for keyboard users, and must not hold it.
    if (hovered.current || document.activeElement === iframeRef.current) return;
    idle.current = window.setTimeout(() => onBackRef.current(false), IDLE_MS);
  }, []);
  useEffect(() => {
    arm();
    const onDown = (e: globalThis.PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) onBackRef.current(false);
    };
    // Focus moving into the post's frame shows up here as the page losing it.
    const onFocusChange = () => window.setTimeout(arm, 0);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("blur", onFocusChange);
    window.addEventListener("focus", onFocusChange);
    return () => {
      window.clearTimeout(idle.current);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("blur", onFocusChange);
      window.removeEventListener("focus", onFocusChange);
    };
  }, [arm]);
  const title = meetup.Venue || meetup.City || "A Kaziranga meetup";
  const poster = meetup.Poster?.trim() && !/canva\.(com|link)\//.test(meetup.Poster) ? toDirectImageUrl(meetup.Poster.trim(), 640) : "";

  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, []);

  const iconButton =
    "kz-focus grid h-11 w-11 shrink-0 place-items-center rounded-[8px] transition-colors hover:bg-black/10";

  return (
    <motion.div
      ref={rootRef}
      role="group"
      aria-label={`${title}: Instagram post`}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onBack(true);
        } else arm();
      }}
      onPointerEnter={() => {
        hovered.current = true;
        arm();
      }}
      onPointerLeave={() => {
        hovered.current = false;
        arm();
      }}
      onBlur={() => window.setTimeout(arm, 0)}
      className="absolute inset-0 flex flex-col overflow-hidden rounded-[10px] border bg-white shadow-[0_1px_2px_rgba(28,19,12,0.12)]"
      style={{ zIndex: TOP_Z + 10, borderColor: `${palette.deep}33`, transformPerspective: 900 }}
      initial={reduce ? { opacity: 0 } : { rotateY: -90 }}
      animate={reduce ? { opacity: 1 } : { rotateY: 0, transition: { duration: 0.15, delay: 0.15, ease: "easeOut" } }}
      exit={reduce ? { opacity: 0 } : { rotateY: -90, transition: { duration: 0.12, ease: "easeIn" } }}
    >
      <div className="flex shrink-0 items-center gap-0.5 px-1" style={{ background: palette.base, color: palette.onBase }}>
        <button ref={backRef} type="button" onClick={() => onBack(true)} aria-label="Turn the ticket back" className={iconButton}>
          <RotateCcw size={17} />
        </button>
        <span className="kz-sign min-w-0 flex-1 truncate px-1 text-[0.85rem] tabular-nums">{formatMeetupDate(meetup.Date) || "Date to come"}</span>
        {onShowOnMap && (
          <button type="button" onClick={onShowOnMap} aria-label="Show on the map" title="Show on the map" className={iconButton}>
            <MapPin size={17} />
          </button>
        )}
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Open in Instagram" title="Open in Instagram" className={iconButton}>
            <FaInstagram size={17} />
          </a>
        )}
      </div>

      <div ref={frameRef} className="relative min-h-0 flex-1 overflow-hidden" style={{ background: palette.tint }}>
        {embed ? (
          <>
            {!loaded && (
              <span className="absolute inset-0 grid place-items-center" style={{ color: palette.deep }}>
                <Loader2 size={22} className="animate-spin" />
              </span>
            )}
            <div onScroll={arm} className="absolute inset-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="relative" style={{ height: frameH * scale }}>
                <iframe
                  ref={iframeRef}
                  src={embed}
                  title={`Instagram post: ${title}`}
                  scrolling="no"
                  onLoad={() => setLoaded(true)}
                  allow="encrypted-media; picture-in-picture; clipboard-write"
                  style={{ width: POST_WIDTH, height: frameH, transform: `scale(${scale})`, transformOrigin: "0 0" }}
                  className={`absolute left-0 top-0 border-0 bg-white transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col">
            {poster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={poster} alt="" className="min-h-0 w-full flex-1 object-contain" />
            )}
            <p className="shrink-0 px-4 py-3 text-center text-[0.85rem]" style={{ color: palette.deep }}>
              No Instagram post for this meetup yet.
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
