"use client";

import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useLikes } from "@/lib/tak/useLikes";

/** A heart, live from the likes database. */
export default function LikeButton({ id, dark = false }: { id: string; dark?: boolean }) {
  const { likeCount, hasLiked, toggleLike } = useLikes(id);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.85 }}
      onClick={(e) => {
        e.stopPropagation();
        void toggleLike();
      }}
      aria-pressed={hasLiked}
      aria-label={`${hasLiked ? "Unlike" : "Like"} (${likeCount} ${likeCount === 1 ? "heart" : "hearts"})`}
      className={`kz-focus inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-[0.85rem] font-bold tabular-nums transition-colors ${
        hasLiked
          ? "border-[#c8102e] bg-[#c8102e] text-white"
          : dark
            ? "border-[#f5e9cf]/40 text-[#f5e9cf] hover:border-[#f5e9cf]"
            : "border-[#1c130c] text-[#1c130c] hover:bg-[#f6b51e]"
      }`}
    >
      <Heart size={14} aria-hidden="true" className={hasLiked ? "fill-white" : ""} strokeWidth={hasLiked ? 0 : 2.2} />
      {likeCount}
    </motion.button>
  );
}
