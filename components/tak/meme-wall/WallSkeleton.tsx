"use client";

import { TILTS } from "@/components/tak/meme-wall/constants";

/** The front page and the board in outline while the gallery loads. */
export default function WallSkeleton() {
  const aspects = ["aspect-square", "aspect-[4/5]", "aspect-[3/4]", "aspect-[4/3]", "aspect-square", "aspect-[3/5]"];
  return (
    <div className="mt-12 space-y-12" aria-busy="true" aria-label="Loading the meme wall">
      <div className="h-[22rem] w-full animate-pulse rounded-md bg-[#f5e9cf]/10" />
      <div className="rounded-[1.1rem] border-[10px] border-[#5a3418] bg-[#b07b45]/70 p-5">
        <div className="columns-1 gap-5 min-[420px]:columns-2 lg:columns-3 xl:columns-4">
          {aspects.map((a, i) => (
            <div key={i} className="mb-6 break-inside-avoid bg-[#fffaf0]/80 p-2.5" style={{ rotate: `${TILTS[i]}deg` }}>
              <div className={`${a} w-full animate-pulse bg-[#ebd9b2]`} />
              <div className="mt-2.5 h-4 w-2/3 animate-pulse bg-[#ebd9b2]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
