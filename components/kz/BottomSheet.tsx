"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useScrollLock } from "@/lib/core/scrollLock";

/** A slow, gentle ease: quick to start, long soft landing. */
const GLIDE = [0.32, 0.72, 0, 1] as const;

/**
 * A panel that rises from the bottom of the screen and settles gently. Pull
 * it down by its handle, tap outside or press Escape to close. Put it inside
 * <AnimatePresence> so it glides away too.
 *
 * It is drawn at the end of the page, not inside the section that opens it:
 * a section with a transform or filter (the homepage's council carousel)
 * would otherwise make "fixed" count from that section, and the sheet would
 * rise from the section's bottom instead of the screen's.
 *
 * `flush`: the contents run to the sheet's own edges, under the handle, and
 * lay themselves out.
 */
export default function BottomSheet({ label, onClose, flush = false, children }: { label: string; onClose: () => void; flush?: boolean; children: ReactNode }) {
  const reduce = useReducedMotion();
  useScrollLock(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Only ever drawn after a tap, so the page exists by then.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="kz-font fixed inset-0 z-[70] flex items-end justify-center" data-lenis-prevent>
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-[#1c130c]/45"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0.15 : 0.45, ease: "easeOut" }}
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        initial={reduce ? { opacity: 0 } : { y: "100%" }}
        animate={reduce ? { opacity: 1 } : { y: 0 }}
        exit={reduce ? { opacity: 0 } : { y: "100%" }}
        transition={{ duration: reduce ? 0.15 : 0.6, ease: GLIDE }}
        drag={reduce ? false : "y"}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.5 }}
        onDragEnd={(_, info) => (info.offset.y > 120 || info.velocity.y > 600) && onClose()}
        className={`relative flex max-h-[92svh] w-full max-w-4xl md:max-h-[85svh] flex-col overflow-hidden rounded-t-[24px] bg-[#fffdf8] text-[#1c130c] shadow-[0_-20px_60px_-30px_rgba(28,19,12,0.6)] ${flush ? "max-md:min-h-[60svh]" : ""}`}
      >
        {/* the handle */}
        <div className={`flex shrink-0 cursor-grab justify-center pb-2 pt-3 active:cursor-grabbing ${flush ? "absolute inset-x-0 top-0 z-10 md:hidden" : ""}`}>
          <span className={`h-1.5 w-11 rounded-full ${flush ? "bg-white/60" : "bg-[#1c130c]/20"}`} />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={`kz-focus absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center bg-[#1c130c]/80 text-[#f5e9cf] transition-colors hover:bg-[#1c130c] ${flush ? "rounded-[10px]" : "rounded-full"}`}
        >
          <X size={18} />
        </button>
        {/* Laptops: picture beside the details, so everything is seen at once. */}
        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${
            flush ? "" : "px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:px-6 md:grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] md:items-start md:gap-6 md:pr-16"
          }`}
        >
          {children}
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
