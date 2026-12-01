"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

/**
 * A rail of cards that scrolls sideways and settles card by card (after
 * KokonutUI's carousel-cards "momentum rail"). It is the browser's own
 * scrolling, so it is smooth on every phone: swipe it, drag it with a mouse,
 * use a trackpad, the arrow keys or the buttons. Cards ease up as they reach
 * the middle (CSS scroll-driven animation where supported; plain elsewhere).
 */
export default function MomentumRail({ items, label }: { items: { key: string; node: ReactNode }[]; label: string }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, items.length]);

  /** One card's width (plus the gap) in either direction. */
  const step = (dir: 1 | -1) => {
    const el = rail.current;
    const card = el?.querySelector<HTMLElement>("[data-rail-card]");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.offsetWidth + 20), behavior: "smooth" });
  };

  // Mouse drag (touch already scrolls natively). Snapping is off while held.
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 5) return;
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.scrollSnapType = "none";
    }
    e.currentTarget.scrollLeft = d.left - dx;
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    const el = e.currentTarget;
    el.style.scrollSnapType = "";
    // A click at the end of a drag should not open a card.
    const stop = (ev: Event) => ev.stopPropagation();
    el.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0);
  };

  return (
    <div className="relative">
      <style>{`
        .kz-rail { scrollbar-width: none; }
        .kz-rail::-webkit-scrollbar { display: none; }
        @supports (animation-timeline: view()) {
          @media (prefers-reduced-motion: no-preference) {
            .kz-rail-card {
              animation: kz-rail-focus linear both;
              animation-timeline: view(inline);
              animation-range: cover 0% cover 100%;
            }
            @keyframes kz-rail-focus {
              0%, 100% { transform: scale(0.92); opacity: 0.55; }
              35%, 65% { transform: scale(1); opacity: 1; }
            }
          }
        }
      `}</style>

      <div
        ref={rail}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onScroll={measure}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") (e.preventDefault(), step(1));
          if (e.key === "ArrowLeft") (e.preventDefault(), step(-1));
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="kz-rail kz-focus flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain scroll-smooth px-[max(1.25rem,calc(50%-125px))] pb-6 pt-2 [cursor:grab] active:[cursor:grabbing]"
        style={{
          maskImage: "linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)",
          WebkitMaskImage: "linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)",
        }}
      >
        {items.map((item, i) => (
          <div
            key={item.key}
            data-rail-card
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}`}
            className="kz-rail-card flex w-[min(250px,70vw)] shrink-0 snap-center [&>*]:w-full"
          >
            {item.node}
          </div>
        ))}
      </div>

      {/* Laptops: arrows on the edges, over the middle of the cards. */}
      {[-1, 1].map((dir) => {
        const off = dir < 0 ? edges.start : edges.end;
        return (
          <button
            key={dir}
            type="button"
            onClick={() => step(dir as 1 | -1)}
            disabled={off}
            aria-label={dir < 0 ? "Previous" : "Next"}
            className={`kz-focus absolute top-[calc(50%-0.5rem)] z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-[#1c130c]/15 bg-[#fffdf8] text-[#1c130c] shadow-[0_10px_24px_-12px_rgba(28,19,12,0.55)] transition-[opacity,transform,background-color,color] duration-300 hover:scale-105 hover:bg-[#1c130c] hover:text-[#f6b51e] disabled:pointer-events-none disabled:opacity-0 lg:grid ${
              dir < 0 ? "left-6 xl:left-10" : "right-6 xl:right-10"
            }`}
          >
            {dir < 0 ? <ArrowLeft size={20} aria-hidden="true" /> : <ArrowRight size={20} aria-hidden="true" />}
          </button>
        );
      })}

      {/* Phones and tablets: arrows under the rail, in reach of the thumb. */}
      <div className="mt-2 flex justify-center gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={edges.start}
          aria-label="Previous"
          className="kz-focus grid h-11 w-11 place-items-center rounded-full border border-[#1c130c]/20 bg-[#fffdf8] transition-opacity disabled:opacity-30"
        >
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          disabled={edges.end}
          aria-label="Next"
          className="kz-focus grid h-11 w-11 place-items-center rounded-full bg-[#1c130c] text-[#f5e9cf] transition-opacity disabled:opacity-30"
        >
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
