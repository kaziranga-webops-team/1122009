"use client";

/*
 * A region's meetups as a deck of cinema tickets you can throw through.
 *
 * The physics follow KokonutUI's card stack ("Throw Deck", MIT,
 * https://kokonutui.com/docs/cards/card-stack): each card is a small spring
 * body stepped on requestAnimationFrame. Drag the top card and release it
 * fast or far enough and it is thrown along the release velocity; at the top
 * of its arc it swaps beneath the pile and springs home as the bottom card.
 * The previous button pulls the bottom card back out and lands it on top.
 * The loop sleeps whenever every card has settled.
 *
 * Tapping the top ticket turns it over, in place, to the meetup's Instagram
 * post (no pop-up). The post loads only then, so the pile itself costs no
 * more than its posters.
 *
 * Shadows: one soft shadow under the whole pile and a hairline on the top
 * ticket. The tickets underneath carry none — thirty of them stacked on the
 * same spot used to add up to a dark smudge. A ticket in the hand or in
 * flight is a floating layer and gets the lifted shadow.
 *
 * Restyled for the kz system (a poster and a stub in the region's colour) and
 * wired to framer-motion's reduced-motion preference, under which cards jump
 * straight to their places with no flight.
 */

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, useReducedMotion } from "framer-motion";
import type { MeetupRow } from "@/lib/content/api";
import { formatMeetupDate } from "@/lib/meetups/meetups";
import type { RegionPalette } from "@/components/meetups/regionColors";
import { MAX_SLOT } from "@/components/meetups/region-deck/constants";
import DeckButton from "@/components/meetups/region-deck/DeckButton";
import PostSide from "@/components/meetups/region-deck/PostSide";
import TicketFace from "@/components/meetups/region-deck/TicketFace";
import { useDeckGestures } from "@/components/meetups/region-deck/useDeckGestures";
import { useThrowDeck } from "@/components/meetups/region-deck/useThrowDeck";
import { poseTransform, slotPose } from "@/components/meetups/region-deck/utils";

/* ─── The deck ────────────────────────────────────────────────────── */

export default function RegionDeck({
  meetups,
  label,
  onShowOnMap,
  palette,
  className = "",
}: {
  /** Already in the order the deck should deal them, top first. */
  meetups: MeetupRow[];
  /** The region, for the deck's accessible name. */
  label: string;
  /** Takes the visitor to this meetup on the map; undefined for one the map cannot place. */
  onShowOnMap?: (m: MeetupRow) => (() => void) | undefined;
  /** The region's colours: every ticket in the deck wears them, and the panel's tint shows through the notches. */
  palette: RegionPalette;
  className?: string;
}) {
  const count = meetups.length;
  /** The ticket turned over to its post, by index into `meetups`. */
  const [flipped, setFlipped] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();

  const { order, orderRef, bodies, nodes, drag, progress, suppressClick, focusTop, kick, throwTop, bringBack } =
    useThrowDeck(meetups, reduceMotion);

  const cycle = useCallback(
    (direction: 1 | -1) => {
      // A turned-over ticket goes back on its face before the pile moves.
      setFlipped(null);
      if (direction === 1) throwTop(1.3, -0.35, 1, 0);
      else bringBack();
    },
    [throwTop, bringBack],
  );

  const { onPointerDown, onPointerMove, onPointerUp, onKeyDown } = useDeckGestures({
    orderRef,
    bodies,
    drag,
    progress,
    suppressClick,
    focusTop,
    kick,
    throwTop,
    cycle,
  });

  // Only tickets in reach are built: the ones that show, the next one down and
  // the bottom one (the previous button deals it). A pile of a hundred then
  // opens as fast as a pile of five. Once built, a ticket stays.
  const built = useRef(new Set<MeetupRow>());
  order.forEach((index, depth) => {
    if (depth <= MAX_SLOT + 1 || depth === count - 1) built.current.add(meetups[index]);
  });

  if (!count) return null;
  const topIndex = order[0] ?? 0;
  const top = meetups[topIndex];
  const many = count > 1;
  const pad = (n: number) => String(n).padStart(2, "0");
  const turned = flipped != null && flipped === topIndex ? meetups[flipped] : null;

  /** Face up again; `refocus` returns keyboard focus to the ticket (not after a tap elsewhere, which put focus where it wanted it). */
  const turnBack = (refocus: boolean) => {
    setFlipped(null);
    if (refocus) requestAnimationFrame(() => nodes.current[topIndex]?.focus({ preventScroll: true }));
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Previous and next sit out at the panel's edges, level with the
          middle of the ticket: clear of the pile, so a thrown ticket never
          lands on them, and clear of a post's own photo arrows. */}
      <div className="flex w-full items-center justify-between gap-1">
      {many ? (
        <DeckButton dir="prev" label={`Previous ${label} meetup`} onClick={() => cycle(-1)} palette={palette} />
      ) : (
        <span aria-hidden="true" className="w-11 shrink-0" />
      )}
      <section
        aria-label={`${label}: ${count} meetup ${count === 1 ? "ticket" : "tickets"}.${many ? " Drag the top ticket away, or use the arrow keys, to deal the next." : ""} Press Enter to open one.`}
        aria-roledescription="card deck"
        // Every ticket sits in the same grid cell, so the pile is as tall as
        // its tallest ticket without measuring anything: each ticket's height
        // follows its own poster's shape. They line up along the bottom, so a
        // taller ticket underneath shows a strip of poster above the pile
        // rather than its text below it.
        // grid-cols-1: otherwise a long name widens the ticket over the arrow.
        className="relative grid w-[min(15rem,calc(100%-7rem))] grid-cols-1"
      >
        {/* The pile's one shadow, under its bottom ticket. */}
        <span
          aria-hidden="true"
          className="pointer-events-none col-start-1 row-start-1 rounded-[10px] shadow-[0_22px_30px_-20px_rgba(28,19,12,0.55)]"
          style={{ transform: poseTransform(slotPose(Math.min(count - 1, MAX_SLOT))), zIndex: 0 }}
        />
        {meetups.map((m, index) => {
          const depth = order.indexOf(index);
          const isTop = depth === 0;
          const date = formatMeetupDate(m.Date) || "date to come";
          return (
            <button
              key={`${m.Date}|${m.Venue}|${index}`}
              ref={(node) => {
                nodes.current[index] = node;
              }}
              type="button"
              aria-label={`${m.Venue || "Meetup"}, ${date}. Show its Instagram post`}
              data-state="rest"
              inert={!isTop || flipped === index}
              tabIndex={isTop ? 0 : -1}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                if (orderRef.current[0] === index) setFlipped(index);
              }}
              onKeyDown={onKeyDown}
              onPointerDown={(e) => onPointerDown(e, index)}
              onPointerMove={onPointerMove}
              onPointerUp={(e) => onPointerUp(e)}
              onPointerCancel={(e) => onPointerUp(e, true)}
              onLostPointerCapture={(e) => onPointerUp(e, true)}
              style={{ transform: poseTransform(slotPose(index)), zIndex: count - index }}
              className={`relative col-start-1 row-start-1 self-end origin-bottom touch-pan-y select-none rounded-[10px] text-left outline-none [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e3a936] data-[state=drag]:shadow-[0_24px_40px_-16px_rgba(28,19,12,0.5)] data-[state=fly]:shadow-[0_24px_40px_-16px_rgba(28,19,12,0.5)] ${
                isTop ? "shadow-[0_1px_2px_rgba(28,19,12,0.12)]" : ""
              } ${
                // Below the four that show, a ticket is not drawn at all unless it is in flight: 132 of
                // them, each on a sheet of its own, weighed on every scroll and zoom of the page.
                depth <= MAX_SLOT ? "will-change-transform" : "invisible data-[state=fly]:visible"
              } ${isTop && many ? "cursor-grab data-[state=drag]:cursor-grabbing" : ""}`}
            >
              {/* Turns edge-on while its post turns face-up over it. */}
              <span
                className="block transition-[transform,opacity] duration-150 ease-in"
                style={
                  flipped === index
                    ? reduceMotion
                      ? { opacity: 0 }
                      : { transform: "perspective(900px) rotateY(90deg)" }
                    : undefined
                }
              >
                {built.current.has(m) && <TicketFace meetup={m} palette={palette} showImage={depth >= 0 && depth <= MAX_SLOT} />}
              </span>
            </button>
          );
        })}

        <AnimatePresence>
          {turned && (
            <PostSide
              key={flipped}
              meetup={turned}
              palette={palette}
              reduce={!!reduceMotion}
              onBack={turnBack}
              onShowOnMap={onShowOnMap?.(turned)}
            />
          )}
        </AnimatePresence>

      </section>
      {many ? (
        <DeckButton dir="next" label={`Next ${label} meetup`} onClick={() => cycle(1)} palette={palette} />
      ) : (
        <span aria-hidden="true" className="w-11 shrink-0" />
      )}
      </div>

      {/* Where we are in the pile. */}
      <p aria-live="polite" aria-atomic="true" className="mt-10 text-center">
        <span className="kz-sign block text-[1rem] tabular-nums" style={{ color: palette.deep }}>
          {pad(topIndex + 1)} <span className="opacity-70">/ {pad(count)}</span>
        </span>
        <span className="sr-only">
          {top ? `: ${top.Venue}, ${formatMeetupDate(top.Date) || "date to come"}` : ""}
        </span>
      </p>
    </div>
  );
}
