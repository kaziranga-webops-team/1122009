"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Postmark } from "@/components/home/story/three-steps/Postmark";
import type { Step } from "@/components/home/story/three-steps/constants";

/**
 * One step as a postage stamp, worth ₹0 because joining costs nothing. The
 * whole thing is one link; taking it postmarks the stamp. Phones: a row,
 * small stamp beside the words. Wider screens: the stamp above its words.
 */
export function StepStamp({ step: s, n, taken, thump, onTake }: { step: Step; n: number; taken?: string; thump: boolean; onTake: () => void }) {
  const Tag = s.external ? "a" : Link;
  return (
    <Tag
      href={s.href}
      {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onClick={onTake}
      aria-label={`${s.title}: ${s.cta}${taken ? " (done)" : ""}`}
      className="kz-focus group flex items-center gap-5 sm:flex-col sm:items-stretch sm:gap-6"
    >
      <span
        className="relative block w-[6.5rem] shrink-0 transition-[rotate,translate] duration-500 [rotate:var(--tilt)] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-hover:[rotate:0deg] sm:w-full"
        style={{ ["--tilt" as string]: `${s.tilt}deg` }}
      >
        <span className="kz-stamp block" style={{ ["--stamp-bg" as string]: "#f5e9cf", ["--perf" as string]: "8px" }}>
          <span
            className="kz-halftone relative flex aspect-[4/5] flex-col justify-between overflow-hidden p-2.5 sm:p-5"
            style={{ backgroundColor: s.ground, color: s.ink, ["--dot" as string]: "rgba(0,0,0,0.13)" }}
          >
            {/* the printed frame line every stamp has */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-1 border border-current opacity-35 sm:inset-2" />
            <span className="flex items-start justify-between">
              <span className="kz-sign text-[0.8rem] leading-none sm:text-[1.15rem]">₹0</span>
              <span className="kz-display text-[1.2rem] leading-none opacity-30 sm:text-[clamp(2.2rem,3.4vw,3.4rem)]" aria-hidden="true">
                {n}
              </span>
            </span>
            <span
              className="kz-display kz-offset block text-[1.3rem] leading-[0.95] sm:text-[clamp(1.8rem,2.9vw,2.9rem)]"
              style={{ ["--offset" as string]: s.offset }}
            >
              {s.title}
            </span>
            <span className="kz-sign flex justify-between gap-1 text-[0.5rem] uppercase leading-none tracking-[0.12em] opacity-85 sm:text-[0.68rem]">
              <span lang="hi">काज़ीरंगा</span>
              <span>Kaziranga</span>
            </span>
          </span>
        </span>
        {/* Phones: over the stamp's top-left, so the wavy lines stay on the stamp and off the words. */}
        {taken && <Postmark when={taken} thump={thump} className="-left-2 -top-5 w-[5.25rem] sm:-right-12 sm:-top-7 sm:left-auto sm:w-[11.5rem]" />}
      </span>

      <span className="min-w-0 flex-1">
        <span className="kz-body block text-[#f5e9cf]/90">{s.text}</span>
        <span className="kz-sign mt-2.5 inline-flex items-center gap-1.5 text-[0.84rem] uppercase tracking-[0.1em] text-[#f6b51e] underline-offset-4 group-hover:underline">
          {s.cta}
          <ArrowUpRight size={15} aria-hidden="true" className="transition-transform duration-300 group-hover:rotate-45" />
        </span>
      </span>
    </Tag>
  );
}
