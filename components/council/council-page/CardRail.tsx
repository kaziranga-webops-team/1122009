"use client";

import { useRef, type ReactNode } from "react";
import RailArrows from "@/components/kz/RailArrows";

/**
 * People side by side. On a phone it is a simple carousel: one big card at a
 * time with the next one peeking in, so faces stay large and nine people take
 * one screen, with arrows under it (`tone` is the ground they stand on). From
 * 640px up the cards fill rows, a short last row centred.
 */
export default function CardRail({ label, columns, tone = "paper", children }: { label: string; columns: 3 | 4; tone?: "paper" | "color"; children: ReactNode }) {
  const rail = useRef<HTMLUListElement>(null);
  return (
    <>
    <ul
      ref={rail}
      aria-label={label}
      className={`no-scrollbar kz-settle -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto overscroll-x-contain px-5 pb-6 max-sm:[&>li]:w-[min(76vw,19rem)] max-sm:[&>li]:shrink-0 max-sm:[&>li]:snap-start sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-6 sm:overflow-visible sm:p-0 ${
        columns === 3 ? "sm:[&>li]:w-[calc(50%-0.75rem)] lg:pb-16 lg:[&>li]:w-[calc(33.333%-1rem)] lg:[&>li:nth-child(3n+2)]:top-16" : "sm:[&>li]:w-[calc(33.333%-1rem)] lg:[&>li]:w-[calc(25%-1.125rem)]"
      }`}
    >
      {children}
    </ul>
    <RailArrows rail={rail} tone={tone} />
    </>
  );
}
