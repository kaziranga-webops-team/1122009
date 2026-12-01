"use client";

import type { ReactNode } from "react";

/** Ticket stock: the paper colours single-screen cinemas printed tickets on. */
export const TICKET_STOCK = {
  marigold: "#f6c453",
  pink: "#f4b3c8",
  sky: "#b9e3ee",
  mint: "#bfe3c7",
  cream: "#fbf1d8",
} as const;

export type TicketStock = keyof typeof TICKET_STOCK;

/** "22 AUG 2026", inked on with a rubber stamp. */
export function DateStamp({ date, className = "" }: { date: Date | null; className?: string }) {
  if (!date) return null;
  // Always the house's own calendar day, wherever the visitor is.
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o }).format(date);
  const text = `${part({ day: "numeric" })} ${part({ month: "short" }).toUpperCase()} ${part({ year: "numeric" })}`;
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-[8px] bg-[#c8102e]/[0.08] px-2 py-1 font-[family-name:var(--kz-f-sign)] text-[0.78rem] leading-none tracking-[0.04em] text-[#c8102e] ${className}`}
    >
      <time dateTime={iso}>{text}</time>
    </span>
  );
}

/**
 * An event ticket: the poster on top, a tear line in the colour of the
 * event's kind (notched at both edges), and the details below on a bright
 * card that stands off the cream page. 16px card, 16px padding inside.
 */
export function TicketCard({
  stock,
  poster,
  children,
  paper = "#f5e9cf",
  className = "",
}: {
  stock: TicketStock;
  poster: ReactNode;
  children: ReactNode;
  /** The colour behind the card, for the notches. */
  paper?: string;
  className?: string;
}) {
  const band = TICKET_STOCK[stock];
  return (
    <div
      className={`group relative flex h-full flex-col rounded-[16px] border border-[#1c130c]/[0.08] bg-[#fffdf8] shadow-[0_6px_18px_-12px_rgba(28,19,12,0.35)] transition-[transform,box-shadow,border-color] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#1c130c]/20 hover:shadow-[0_22px_40px_-24px_rgba(28,19,12,0.55)] ${className}`}
    >
      <div className="relative overflow-hidden rounded-t-[15px]">{poster}</div>

      {/* the tear line */}
      <div aria-hidden="true" className="relative h-2.5" style={{ background: band }}>
        <span className="absolute inset-x-4 top-1/2 border-t-[1.5px] border-dashed border-[#1c130c]/20" />
        <span className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-r border-[#1c130c]/10" style={{ background: paper }} />
        <span className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-l border-[#1c130c]/10" style={{ background: paper }} />
      </div>

      {/* the details. Not positioned, so a stretched link inside covers the whole ticket. */}
      <div className="flex flex-1 flex-col rounded-b-[15px] bg-[#fffdf8] px-4 pb-4 pt-3">
        {children}
      </div>
    </div>
  );
}
