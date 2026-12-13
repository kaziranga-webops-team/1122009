"use client";

import { useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { toDirectImageUrl } from "@/lib/content/api";
import { kindLabel } from "@/components/tak/memes";
import LikeButton from "@/components/tak/meme-wall/LikeButton";
import type { Meme } from "@/components/tak/meme-wall/types";
import { showDate } from "@/components/tak/meme-wall/utils";

/** A picture from the wall seen big, with the rest of its list a swipe or an arrow key away. */
export default function Lightbox({ list, index, onIndex, onClose }: { list: Meme[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const meme = list[index];
  const many = list.length > 1;
  const go = useCallback((step: number) => onIndex((index + step + list.length) % list.length), [index, list.length, onIndex]);

  // Focus moves in, the page behind stops scrolling, and focus goes back to
  // the picture that opened it on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && many) go(1);
      else if (e.key === "ArrowLeft" && many) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, many, onClose]);

  if (!meme) return null;
  const name = meme.row.Student?.trim() || "A member";
  const date = showDate(meme.time);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${kindLabel(meme.kind)} from ${name}`}
      className="kz-font fixed inset-0 z-[10000] flex flex-col bg-[#0d0905]/90 p-3 text-[#f5e9cf] backdrop-blur-sm sm:p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="kz-label text-[#f5e9cf]/70" aria-live="polite">
          {many ? `${index + 1} of ${list.length}` : "On the wall"}
        </span>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="kz-focus grid h-11 w-11 place-items-center rounded-full bg-[#f5e9cf]/10 hover:bg-[#f5e9cf]/20">
          <X size={20} />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center py-3" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={meme.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            drag={many ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            onDragEnd={(_, info) => {
              if (info.offset.x < -70) go(1);
              else if (info.offset.x > 70) go(-1);
            }}
            className="flex h-full max-h-full w-full max-w-4xl touch-pan-y items-center justify-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={toDirectImageUrl(meme.row.Image_url, 1600)}
              alt={`${kindLabel(meme.kind)} shared by ${name}`}
              draggable={false}
              className="max-h-full max-w-full select-none border-[6px] border-[#fffaf0] bg-[#ebd9b2] object-contain shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]"
            />
          </motion.div>
        </AnimatePresence>

        {many && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous picture" className="kz-focus absolute left-0 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#f6b51e] text-[#1c130c] shadow-lg sm:left-2">
              <ArrowLeft size={20} />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next picture" className="kz-focus absolute right-0 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#f6b51e] text-[#1c130c] shadow-lg sm:right-2">
              <ArrowRight size={20} />
            </button>
          </>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-[family-name:var(--kz-f-display)] text-[1.25rem] leading-tight">{name}</p>
          <p className="text-[0.85rem] text-[#f5e9cf]/65">
            {kindLabel(meme.kind)}
            {date ? ` · ${date}` : ""}
          </p>
        </div>
        <LikeButton id={meme.id} dark />
      </div>
    </motion.div>
  );
}
