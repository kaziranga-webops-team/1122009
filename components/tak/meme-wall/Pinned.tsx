"use client";

import { kindLabel } from "@/components/tak/memes";
import { PINS, TILTS } from "@/components/tak/meme-wall/constants";
import LikeButton from "@/components/tak/meme-wall/LikeButton";
import MemeImage from "@/components/tak/meme-wall/MemeImage";
import type { Meme } from "@/components/tak/meme-wall/types";
import { showDate } from "@/components/tak/meme-wall/utils";

/**
 * One meme on the board. Most go up as polaroids on a coloured pin; every
 * third is a clipping cut from the paper, taped on, with a torn bottom edge.
 */
export default function Pinned({ meme, index, onOpen }: { meme: Meme; index: number; onOpen: () => void }) {
  const tilt = TILTS[index % TILTS.length];
  const clipping = index % 3 === 1;
  const name = meme.row.Student?.trim() || "A member";
  const date = showDate(meme.time);

  const picture = (
    <button type="button" onClick={onOpen} aria-label={`Open the ${kindLabel(meme.kind).toLowerCase()} from ${name}`} className="kz-focus relative block w-full cursor-zoom-in">
      <MemeImage meme={meme} />
      {meme.kind !== "meme" && meme.kind !== "other" && <span className="kz-label absolute left-2 top-2 bg-[#1c130c]/80 px-2 py-1 text-[0.62rem] text-[#f5e9cf]">{kindLabel(meme.kind)}</span>}
    </button>
  );

  if (clipping) {
    return (
      <figure
        className="group relative bg-[#f1e8d4] px-3 pb-6 pt-3 text-[#1c130c] shadow-[0_14px_24px_-12px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:-translate-y-1 hover:rotate-0 motion-reduce:transition-none"
        style={{ rotate: `${tilt}deg`, clipPath: "polygon(0 0,100% 0,100% calc(100% - 8px),94% 100%,86% calc(100% - 6px),76% 100%,66% calc(100% - 7px),55% 100%,45% calc(100% - 6px),34% 100%,24% calc(100% - 7px),14% 100%,6% calc(100% - 5px),0 100%)" }}
      >
        <span aria-hidden="true" className="absolute -top-0.5 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-3 bg-[#f6e7b8]/85 shadow-sm" />
        <p className="kz-label flex items-center justify-between border-b-2 border-double border-[#1c130c]/60 pb-1.5 pt-2 text-[0.62rem]">
          <span>Kaziranga Tak</span>
          <span className="text-[#c8102e]">{meme.likes >= 5 ? "Viral" : "Breaking"}</span>
        </p>
        <div className="mt-2.5 grayscale-[15%] sepia-[10%]">{picture}</div>
        <figcaption className="mt-2.5 flex items-end justify-between gap-2">
          <span className="min-w-0">
            <span className="kz-serif block truncate text-[1.05rem] leading-tight">Sent in by {name}</span>
            {date && <span className="text-[0.78rem] text-[#5e4a35]">{date}</span>}
          </span>
          <LikeButton id={meme.id} />
        </figcaption>
      </figure>
    );
  }

  return (
    <figure
      className="group relative bg-[#fffaf0] p-2.5 pb-3 text-[#1c130c] shadow-[0_14px_24px_-12px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:-translate-y-1 hover:rotate-0 motion-reduce:transition-none"
      style={{ rotate: `${tilt}deg` }}
    >
      <span
        aria-hidden="true"
        className="absolute -top-2.5 left-1/2 z-10 h-5 w-5 -translate-x-1/2 rounded-full shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
        style={{ background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.7) 0 2px, ${PINS[index % PINS.length]} 3px)` }}
      />
      {picture}
      <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
        <span className="min-w-0">
          <span className="block truncate font-[family-name:var(--kz-f-display)] text-[1.05rem] leading-tight">{name}</span>
          {date && <span className="text-[0.78rem] text-[#5e4a35]">{date}</span>}
        </span>
        <LikeButton id={meme.id} />
      </figcaption>
    </figure>
  );
}
