"use client";

import LikeButton from "@/components/tak/meme-wall/LikeButton";
import MemeImage from "@/components/tak/meme-wall/MemeImage";
import type { Meme } from "@/components/tak/meme-wall/types";
import { showDate } from "@/components/tak/meme-wall/utils";

/**
 * The front page of the Kaziranga Tak Times, full width above the board:
 * the masthead across the top, the headline meme large on one side, and the
 * kicker, headline and caption on the other. Stacks on a phone.
 */
export default function FrontPage({ meme, kicker, total, onOpen }: { meme: Meme; kicker: string; total: number; onOpen: () => void }) {
  const name = meme.row.Student?.trim() || "A member";
  const date = showDate(meme.time);
  const stamp = meme.likes >= 5 ? "Viral" : "Breaking";
  return (
    <article aria-label={`${kicker}: the Kaziranga Tak Times`} className="mt-12 rounded-md bg-[#f3ead6] p-4 text-[#1c130c] sm:p-6 md:p-8">
      <header className="border-b-[3px] border-double border-[#1c130c] pb-3 text-center">
        <p className="kz-display text-[clamp(1.8rem,5vw,3.2rem)] leading-none">The Kaziranga Tak Times</p>
        <p className="kz-label mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-[#1c130c]/40 pt-2 text-[0.62rem]">
          <span>{date || "This week"}</span>
          <span>{total} on the wall</span>
          <span>Price: one heart</span>
        </p>
      </header>

      <div className="mt-6 grid items-center gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-10">
        <button type="button" onClick={onOpen} aria-label={`Open the headline meme from ${name}`} className="kz-focus block w-full cursor-zoom-in border-2 border-[#1c130c] bg-[#ebd9b2]">
          <MemeImage meme={meme} width={1200} eager className="max-h-[32rem] object-contain" />
        </button>

        <div>
          <p className="flex flex-wrap items-center gap-2">
            <span className="kz-label rounded-sm bg-[#c8102e] px-2 py-1 text-[0.66rem] text-white">{stamp}</span>
            <span className="kz-label text-[0.72rem] text-[#c8102e]">{kicker}</span>
          </p>
          <h3 className="kz-serif mt-3 text-[clamp(1.6rem,3vw,2.4rem)] leading-tight">
            {meme.likes > 0 ? `${name} has the house in splits` : `New on the wall, from ${name}`}
          </h3>
          <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-[#5e4a35]">
            {meme.likes > 0 ? `${meme.likes} ${meme.likes === 1 ? "heart" : "hearts"} so far. ` : "No hearts yet. "}
            {date ? `Pinned up on ${date}, sent in by ${name}. ` : `Sent in by ${name}. `}Tap it to see it big.
          </p>
          <div className="mt-5 flex items-center gap-3 border-t border-[#1c130c]/25 pt-4">
            <LikeButton id={meme.id} />
            <span className="text-[0.85rem] text-[#5e4a35]">Most hearts wins the front page.</span>
          </div>
        </div>
      </div>
    </article>
  );
}
