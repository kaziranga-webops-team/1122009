"use client";

import { ArrowUpRight, type LucideIcon } from "lucide-react";
import type { Hue } from "@/components/study/hub/tints";

/** The house's own colours, as on the Study zone's tool cards: the card, the folder's back a shade deeper, the name's colour and the text's. */
const COLOURS: Record<Hue, { front: string; back: string; title: string; deep: string }> = {
  forest: { front: "#0f5e48", back: "#0a3b2f", title: "#f6b51e", deep: "#f5e9cf" },
  cobalt: { front: "#2343b8", back: "#162b78", title: "#f6b51e", deep: "#f5e9cf" },
  red: { front: "#c8102e", back: "#8a0a1f", title: "#f5e9cf", deep: "#f5e9cf" },
  marigold: { front: "#f6b51e", back: "#c98d0b", title: "#1c130c", deep: "#1c130c" },
};

interface Page {
  label: string;
  url?: string;
}

const ease = "duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/**
 * A programme as a flat, wide folder: a sloped tab with its code, the
 * folder's back a step deeper than its card, and two pages tucked behind
 * the card that peek out on hover (on a touch screen they always peek).
 * The card holds an icon and the programme's name, then its two documents
 * as buttons side by side: one tap each, on any screen, no hover needed.
 */
export function ProgrammeFolder({
  name,
  short,
  hue,
  icon: Icon,
  pages,
}: {
  name: string;
  short: string;
  hue: Hue;
  icon: LucideIcon;
  pages: [Page, Page];
}) {
  const t = COLOURS[hue];
  return (
    <article className="group/folder relative flex h-full flex-col pt-[2.6rem] sm:pt-[3rem]">
      {/* The folder's tab (with its sloped shoulder) and its back. */}
      <svg aria-hidden="true" viewBox="0 0 170 52" className="absolute left-0 top-0 h-[2rem] w-auto sm:h-[2.35rem]" fill={t.back}>
        <path d="M0 52V20C0 9 9 0 20 0h86c9 0 15 4 20 11l9 15c5 9 12 14 23 14h12v12z" />
      </svg>
      <span
        aria-hidden="true"
        className="absolute left-0 top-0 flex h-[1.5rem] w-[4.6rem] items-center justify-center text-[0.7rem] font-bold tracking-[0.18em] sm:h-[1.75rem] sm:w-[5.4rem] sm:text-[0.74rem]"
        style={{ color: hue === "marigold" ? "#1c130c" : "#f5e9cf" }}
      >
        {short}
      </span>
      {/* The back: square where the tab rises from it, so the tab and the back read as one piece, and tucked a pixel under the tab's shoulder so no seam shows. */}
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 top-[1.5rem] rounded-[1.25rem] rounded-tl-none sm:top-[1.75rem] sm:rounded-[1.4rem] sm:rounded-tl-none" style={{ background: t.back }} />

      {/* Two pages tucked in: hidden behind the card, peeking on hover, and always peeking on a touch screen. */}
      {pages.map((p, i) => (
        <span
          key={p.label}
          aria-hidden="true"
          className={`absolute top-[1.85rem] h-10 w-[40%] max-w-[9rem] rounded-t-lg border border-[#1c130c]/[0.07] bg-white px-2.5 pt-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-[#1c130c]/70 transition-transform ${ease} translate-y-4 group-hover/folder:-translate-y-3 pointer-coarse:-translate-y-1 sm:top-[2.15rem] sm:text-[0.66rem] ${
            i === 0 ? "right-[48%] -rotate-2" : "right-[6%] rotate-2"
          }`}
          style={{ transitionDelay: `${i * 50}ms` }}
        >
          <span className="hidden sm:inline">{p.label}</span>
        </span>
      ))}

      {/* The card: icon and name, then the two documents side by side. */}
      <div
        className={`relative flex h-full flex-col justify-between gap-3 rounded-[1.25rem] p-3 shadow-[0_18px_30px_-26px_rgba(28,19,12,0.9)] transition-transform ${ease} group-hover/folder:-rotate-[0.6deg] sm:rounded-[1.4rem] sm:p-4`}
        style={{ background: t.front }}
      >
        <div className="flex items-center gap-3">
          <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl sm:grid sm:h-11 sm:w-11 lg:hidden xl:grid" style={{ color: t.title, background: "rgba(255,255,255,0.16)" }}>
            <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <h3 className="kz-serif min-w-0 flex-1 text-[0.95rem] leading-snug sm:text-[1.12rem]" style={{ color: t.title }}>
            {name}
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2 lg:grid-cols-1 2xl:grid-cols-2">
          {pages.map((p) =>
            p.url ? (
              <a
                key={p.label}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${name}: ${p.label.toLowerCase()} (opens a new tab)`}
                className="kz-focus group/doc flex h-9 items-center justify-between gap-1.5 rounded-full bg-[#fffaf0] pl-3.5 pr-1 text-[0.86rem] font-semibold text-[#1c130c] transition-colors duration-500 ease-out hover:bg-[#1c130c] hover:text-[#f5e9cf] focus-visible:bg-[#1c130c] focus-visible:text-[#f5e9cf] sm:h-10 sm:text-[0.9rem]"
              >
                {p.label}
                {/* The round arrow says "this opens"; the button softly turns dark and the circle marigold. */}
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--disc)] text-[var(--mark)] transition-colors duration-500 ease-out group-hover/doc:bg-[#f6b51e] group-hover/doc:text-[#1c130c] group-focus-visible/doc:bg-[#f6b51e] group-focus-visible/doc:text-[#1c130c] sm:h-8 sm:w-8"
                  style={{ ["--disc" as string]: t.front, ["--mark" as string]: t.deep }}
                >
                  <ArrowUpRight size={16} aria-hidden="true" />
                </span>
              </a>
            ) : (
              <span
                key={p.label}
                className="flex h-10 items-center justify-between rounded-full bg-white/20 px-4 text-[0.88rem] font-semibold opacity-70"
                style={{ color: t.deep }}
              >
                {p.label}
                <span className="text-[0.72rem] font-medium">Soon</span>
              </span>
            )
          )}
        </div>
      </div>
    </article>
  );
}
