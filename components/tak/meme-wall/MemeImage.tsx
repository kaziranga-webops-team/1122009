"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { toDirectImageUrl } from "@/lib/content/api";
import { kindLabel } from "@/components/tak/memes";
import type { Meme } from "@/components/tak/meme-wall/types";

export default function MemeImage({ meme, width = 900, className = "", eager = false }: { meme: Meme; width?: number; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="flex aspect-square w-full flex-col items-center justify-center gap-2 bg-[#ebd9b2] text-[#5e4a35]">
        <ImageOff size={30} aria-hidden="true" />
        <span className="kz-label">Picture missing</span>
      </span>
    );
  }
  return (
    // A plain img: these come from Drive and other hosts through the CDN helper.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={toDirectImageUrl(meme.row.Image_url, width)}
      alt={`${kindLabel(meme.kind)} shared by ${meme.row.Student || "a member"}`}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`block h-auto w-full bg-[#ebd9b2] ${className}`}
    />
  );
}
