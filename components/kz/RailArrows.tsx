"use client";

import { useCallback, useEffect, useState, type ReactNode, type RefObject } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const LOOK = {
  /** On cream paper. */
  paper: { button: "bg-[#1c130c] text-[#f5e9cf] active:bg-[#c8102e]", track: "bg-[#1c130c]/15", thumb: "bg-[#c8102e]" },
  /** On one of the site's colours. */
  color: { button: "bg-[#f5e9cf] text-[#1c130c] active:bg-[#f6b51e]", track: "bg-[#f5e9cf]/25", thumb: "bg-[#f6b51e]" },
  /** In the portal, light or dark. */
  portal: { button: "bg-ink text-surface active:opacity-80", track: "bg-ink/15", thumb: "bg-ink" },
};

/**
 * What stands under every row of cards that slides sideways: how far along you
 * are, and an arrow each way, one card at a time. It says at a glance that
 * there is more to see. A row that fits its screen (a laptop, or two cards)
 * has nothing to slide, so nothing shows. `children` comes last, at the right:
 * where to go when the row runs out.
 */
export default function RailArrows({ rail, tone = "paper", className = "", children }: { rail: RefObject<HTMLElement | null>; tone?: keyof typeof LOOK; className?: string; children?: ReactNode }) {
  // Until it is measured, a phone is taken to slide and a wider screen not to.
  const [at, setAt] = useState<{ slides: boolean; from: number; part: number } | null>(null);

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    const room = el.scrollWidth - el.clientWidth;
    setAt({ slides: room > 8, from: room > 8 ? Math.min(1, Math.max(0, el.scrollLeft / room)) : 0, part: el.clientWidth / el.scrollWidth });
  }, [rail]);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    // The row's own size, and its cards coming and going.
    const size = new ResizeObserver(measure);
    size.observe(el);
    const cards = new MutationObserver(measure);
    cards.observe(el, { childList: true });
    return () => {
      el.removeEventListener("scroll", measure);
      size.disconnect();
      cards.disconnect();
    };
  }, [rail, measure]);

  const step = (dir: 1 | -1) => {
    const el = rail.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const next = card.nextElementSibling as HTMLElement | null;
    const by = next ? Math.abs(next.offsetLeft - card.offsetLeft) || card.offsetWidth : card.offsetWidth;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * by, behavior: still ? "instant" : "smooth" });
  };

  const look = LOOK[tone];
  const slides = at?.slides;
  if (slides === false && !children) return null;
  const arrow = (dir: 1 | -1) => (
    <button
      type="button"
      onClick={() => step(dir)}
      disabled={at ? (dir < 0 ? at.from < 0.01 : at.from > 0.99) : dir < 0}
      aria-label={dir < 0 ? "Show the one before" : "Show the next one"}
      className={`kz-focus grid h-11 w-11 place-items-center rounded-[10px] transition-[opacity,background-color] duration-200 disabled:opacity-35 ${look.button}`}
    >
      {dir < 0 ? <ArrowLeft size={19} aria-hidden /> : <ArrowRight size={19} aria-hidden />}
    </button>
  );

  return (
    <div className={`flex items-center justify-end gap-3 sm:gap-4 ${slides === undefined && !children ? "sm:hidden" : ""} ${className}`}>
      {slides !== false && (
        <>
          <span aria-hidden className={`relative h-1 min-w-8 flex-1 overflow-hidden rounded-[2px] ${look.track}`}>
            <span
              className={`absolute inset-y-0 left-0 w-full origin-left rounded-[2px] ${look.thumb}`}
              style={{ transform: `translateX(${(at?.from ?? 0) * (1 - (at?.part ?? 0.3)) * 100}%) scaleX(${at?.part ?? 0.3})` }}
            />
          </span>
          <span className="flex shrink-0 gap-2">
            {arrow(-1)}
            {arrow(1)}
          </span>
        </>
      )}
      {children}
    </div>
  );
}
