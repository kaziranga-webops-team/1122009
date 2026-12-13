"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useInView, useReducedMotion } from "framer-motion";

const ROLL_EVERY = 4500;

/**
 * A looping carousel: one card in the middle, its neighbours either side,
 * smaller and dimmed. It always opens on the first card and rolls on by
 * itself, round and round, while it is on screen. It holds still while a
 * pointer or keyboard focus is on it, starts its count again after someone
 * moves it, and never rolls on its own for people who turn motion off.
 *
 * Every card sits in the same grid cell, so the row is as tall as the
 * tallest poster and no poster is cropped. Tap the middle card to open it;
 * tap a side card to bring it to the middle; swipe or use the arrows.
 */
export function CouncilCarousel({
  label,
  count: n,
  render,
  name,
  after,
}: {
  label: string;
  count: number;
  render: (i: number, centre: boolean) => React.ReactNode;
  name: (i: number) => string;
  after?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const onScreen = useInView(box, { amount: 0.5 });
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  // bumped on every manual move, so the rolling count starts again
  const [nudge, setNudge] = useState(0);
  const swipe = useRef<number | null>(null);
  // a swipe that ends on the middle card must not also open it
  const swiped = useRef(false);

  const go = (to: number) => {
    setActive(((to % n) + n) % n);
    setNudge((x) => x + 1);
  };

  useEffect(() => {
    if (reduce || held || !onScreen || n < 2) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % n), ROLL_EVERY);
    return () => window.clearInterval(t);
  }, [reduce, held, onScreen, n, nudge]);

  if (n === 0) return null;

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <div
        ref={box}
        className="kz-loop grid touch-pan-y select-none place-items-center px-5 pb-4 pt-3"
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHeld(false)}
        onPointerDown={(e) => {
          swipe.current = e.clientX;
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          if (swipe.current === null) return;
          const dx = e.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(dx) > 40) {
            swiped.current = true;
            go(active + (dx < 0 ? 1 : -1));
          }
        }}
        onClickCapture={(e) => {
          if (swiped.current) {
            e.preventDefault();
            e.stopPropagation();
            swiped.current = false;
          }
        }}
      >
        {Array.from({ length: n }, (_, i) => {
          // 0 the middle, 1 to the right, n-1 to the left; with more than three, the rest wait behind
          const pos = (i - active + n) % n;
          const side = pos === 1 ? 1 : pos === n - 1 ? -1 : 0;
          const centre = pos === 0;
          const hidden = !centre && side === 0;
          return (
            <div
              key={i}
              className="kz-loop__card w-[min(76vw,17rem)] sm:w-[19rem]"
              style={{ ["--side" as string]: side, ["--far" as string]: side ? 1 : 0, zIndex: centre ? 3 : hidden ? 1 : 2, opacity: centre ? 1 : hidden ? 0 : 0.55 }}
              aria-hidden={hidden || undefined}
              aria-label={centre ? `${i + 1} of ${n}` : undefined}
              data-centre={centre || undefined}
            >
              {centre ? (
                render(i, true)
              ) : (
                // a side card brings itself to the middle instead of opening
                <div
                  role="button"
                  tabIndex={hidden ? -1 : 0}
                  aria-label={`Show ${name(i)}`}
                  className="kz-focus block cursor-pointer"
                  onClick={() => go(i)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go(i))}
                >
                  <div className="pointer-events-none" inert>
                    {render(i, false)}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-center gap-x-8 gap-y-6 px-5 pt-8 sm:px-8 md:px-12">
        <div className="flex items-center gap-3">
          <Arrow dir={-1} onClick={() => go(active - 1)} />
          <span className="sr-only" aria-live="polite">
            {name(active)}
          </span>
          <Arrow dir={1} onClick={() => go(active + 1)} />
        </div>
        {after}
      </div>
    </div>
  );
}

function Arrow({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  const Icon = dir === 1 ? ArrowRight : ArrowLeft;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === 1 ? "Next person" : "Previous person"}
      className="kz-focus grid h-12 w-12 place-items-center rounded-full bg-[#f5e9cf] text-[#1c130c] transition-transform duration-200 hover:scale-105"
    >
      <Icon size={20} />
    </button>
  );
}
