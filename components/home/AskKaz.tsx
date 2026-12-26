"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";

/**
 * The postcard's small secret: Kaz, who signs it, answers when pointed at or
 * tapped, with a small note that leads to the page about the forest. Nothing on
 * the card says so; finding it is the fun. A mouse leaving, a tap elsewhere or
 * Escape closes it.
 */
export default function AskKaz({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const leaving = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(leaving.current), []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (box.current?.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className="relative mt-auto w-fit"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        window.clearTimeout(leaving.current);
        setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        // Time for the pointer to travel from Kaz to the note.
        leaving.current = window.setTimeout(() => setOpen(false), 260);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label="Kaz the rhino"
        // A mouse has already opened it by pointing, so its click must not close it.
        onClick={(e) => setOpen((o) => ((e.nativeEvent as PointerEvent).pointerType === "mouse" ? true : !o))}
        className={`kz-focus flex min-h-11 cursor-pointer items-end transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? "-translate-y-0.5" : ""}`}
        style={{ gap: "1.4cqw" }}
      >
        {children}
      </button>
      {open && (
        <Link
          href="/kaziranga"
          // The ::after widens the tap area to a thumb's size without making the note bigger.
          className="kz-kaz-says kz-serif kz-focus absolute bottom-[calc(100%-0.15rem)] -left-[4.5cqw] z-10 whitespace-nowrap rounded-[4px] bg-[#fffaf0] px-1.5 pb-1.5 pt-2 text-[3.8cqw] leading-none text-[#1f3a8a] shadow-[0_0_0_1px_rgba(31,58,138,0.28),0_6px_12px_-6px_rgba(28,19,12,0.55)] transition-colors after:absolute after:-inset-2 after:content-[''] hover:text-[#c8102e]"
        >
          Wanna know about Kaziranga?
          {/* the tail, pointing at Kaz */}
          <span aria-hidden="true" className="absolute left-[64%] top-full h-1.5 w-3 bg-[#fffaf0] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
        </Link>
      )}
    </div>
  );
}
