"use client";

import { memo, useMemo, useRef, useState, type TouchEvent } from "react";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { PHONE_WIDE, smallerCopies, toDirectImageUrl } from "@/lib/content/api";
import { formatMeetupDate, isUpcoming, newestFirst, placeKey, type MeetupPin } from "@/lib/meetups/meetups";

const REEL = 8;

/**
 * The latest meetups on a big screen: one poster in front, the next ones
 * waiting behind it, and the room lit by the poster itself. The light is the
 * poster at 48 px wide, stretched, so it costs next to nothing.
 *
 * One meetup per city, so the reel shows how far apart they happen.
 */
function LatestScreen({ pins, onShowOnMap }: { pins: MeetupPin[]; onShowOnMap: (key: string) => void }) {
  const reel = useMemo(() => {
    const cities = new Set<string>();
    return pins
      .filter((p) => p.poster?.trim() && !/canva\.(com|link)\//.test(p.poster) && !isUpcoming(p))
      .sort(newestFirst)
      .filter((p) => {
        const k = placeKey(p.city || p.venue);
        return !cities.has(k) && !!cities.add(k);
      })
      .slice(0, REEL);
  }, [pins]);
  const [picked, setPicked] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);

  if (reel.length < 2) return null;
  const at = Math.min(picked, reel.length - 1);
  const now = reel[at];
  const go = (dir: 1 | -1) => setPicked((at + dir + reel.length) % reel.length);

  const onTouchEnd = (e: TouchEvent) => {
    const from = touch.current;
    touch.current = null;
    const to = e.changedTouches[0];
    if (!from || !to) return;
    const dx = to.clientX - from.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(to.clientY - from.y) * 1.4) go(dx < 0 ? 1 : -1);
  };

  const arrow = (dir: 1 | -1) => (
    <button
      type="button"
      onClick={() => go(dir)}
      aria-label={dir < 0 ? "Previous meetup" : "Next meetup"}
      className="kz-focus grid h-11 w-11 place-items-center rounded-[10px] bg-[#f5e9cf] text-[#1c130c] transition-colors duration-200 hover:bg-[#f6b51e]"
    >
      {dir < 0 ? <ArrowLeft size={19} aria-hidden /> : <ArrowRight size={19} aria-hidden />}
    </button>
  );

  return (
    <section aria-labelledby="latest-title" className="relative isolate overflow-hidden bg-[#1c130c] text-[#f5e9cf]">
      {/* The poster's own light on the walls */}
      {reel.map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={p.key}
          src={toDirectImageUrl(p.poster.trim(), 48)}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 -z-10 h-full w-full scale-110 object-cover blur-md transition-opacity duration-700 sm:blur-2xl ${i === at ? "opacity-70" : "opacity-0"}`}
        />
      ))}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(28,19,12,0.86),rgba(28,19,12,0.42))]" />
      {/* The light fades out towards the wave above and the page below, so neither meets it at an edge. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#1c130c_0,#1c130c_2px,rgba(28,19,12,0)_14rem,rgba(28,19,12,0)_calc(100%-9rem),#1c130c_100%)]" />

      <div className="mx-auto grid max-w-[90rem] grid-cols-1 gap-9 px-4 py-14 sm:px-8 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14 lg:py-16">
        <div className="flex flex-col lg:h-full lg:justify-between">
          <h2 id="latest-title" className="kz-h2 text-[clamp(1.9rem,3.2vw,2.7rem)]">
            Fresh from our meetups
          </h2>

          <div className="hidden lg:block">
            <Caption meetup={now} onShowOnMap={onShowOnMap} />
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            {arrow(-1)}
            {arrow(1)}
          </div>
        </div>

        {/* The posters. The one in front never leaves the left edge of its
            column; the rest stand in a line behind it, smaller and dimmer. */}
        <div
          className="relative h-[calc((100vw-7.5rem)*1.25)] max-h-[32rem] touch-pan-y sm:h-[30rem]"
          onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={onTouchEnd}
        >
          {reel.map((p, i) => {
            const step = (i - at + reel.length) % reel.length;
            // (a short reel has no spare poster to send round)
            const last = reel.length > 4 && step === reel.length - 1;
            const seen = step < 4;
            // The one just passed slips off to the left as it fades.
            const x = last ? -18 : [0, 62, 108, 144][Math.min(step, 3)];
            const scale = last ? 0.98 : [1, 0.8, 0.64, 0.51][Math.min(step, 3)];
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPicked(i)}
                aria-label={`${p.venue || p.city}, ${formatMeetupDate(p.date)}`}
                aria-current={step === 0 || undefined}
                tabIndex={seen && step > 0 ? 0 : -1}
                className="kz-focus absolute bottom-0 left-0 aspect-[4/5] h-full origin-bottom-left overflow-hidden rounded-[10px] bg-[#0f0a06] shadow-[0_24px_50px_-18px_rgba(0,0,0,0.8)] motion-safe:transition-[transform,opacity] motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translateX(${x}%) scale(${scale})`,
                  zIndex: last ? REEL + 1 : REEL - step,
                  opacity: seen && !last ? 1 : 0,
                  pointerEvents: seen && step > 0 && !last ? "auto" : "none",
                }}
              >
                {(seen || last) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={toDirectImageUrl(p.poster.trim(), 800)} {...smallerCopies(toDirectImageUrl(p.poster.trim(), 800), `${PHONE_WIDE}, 480px`)} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-contain" />
                )}
                <span aria-hidden="true" className="absolute inset-0 bg-[#1c130c] motion-safe:transition-opacity motion-safe:duration-700" style={{ opacity: last ? 0 : Math.min(step, 3) * 0.14 }} />
              </button>
            );
          })}
        </div>

        <div className="lg:hidden">
          <div className="mb-6 flex items-center gap-2">
            {arrow(-1)}
            {arrow(1)}
          </div>
          <Caption meetup={now} onShowOnMap={onShowOnMap} />
        </div>
      </div>
    </section>
  );
}

/** Memoised: it does not change when the map is used. */
export default memo(LatestScreen);

function Caption({ meetup, onShowOnMap }: { meetup: MeetupPin; onShowOnMap: (key: string) => void }) {
  const title = meetup.venue || meetup.city;
  const link = meetup.instagram?.trim();
  const action = "kz-focus inline-flex min-h-11 items-center gap-2 text-[1rem] font-semibold underline decoration-[#f6b51e] decoration-2 underline-offset-[6px] transition-colors duration-200 hover:text-[#f6b51e]";
  return (
    <div aria-live="polite">
      {/* Fades in with its poster; the room for two lines is always kept. */}
      <div key={meetup.key} className="kz-fade-in">
        <p className="kz-display kz-offset flex min-h-[2.1em] items-end text-[clamp(2rem,3.6vw,3.4rem)] leading-[1.05] text-[#f6b51e]" style={{ ["--offset" as string]: "#c8102e" }}>
          <span className="line-clamp-3 pb-[0.08em]">{title}</span>
        </p>
        <p className="mt-4 text-[1.15rem]">
          {formatMeetupDate(meetup.date)}
          {meetup.city && meetup.city !== title ? `, ${meetup.city}` : ""}
        </p>
        <div className="mt-4 flex flex-wrap gap-x-7 gap-y-1">
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer" className={action}>
              <FaInstagram size={17} aria-hidden /> See the photos
            </a>
          )}
          <button type="button" onClick={() => onShowOnMap(meetup.key)} className={action}>
            <MapPin size={17} aria-hidden /> Show on the map
          </button>
        </div>
      </div>
    </div>
  );
}
