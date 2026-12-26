"use client";

import { ChapterTitle } from "@/components/kz/Motifs";

/** The chapter opener used across the site: a hanging title, then a short intro. */
export function SectionHead({
  title,
  intro,
  dark = false,
}: {
  title: string[] | React.ReactNode;
  intro?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div className="mx-auto max-w-[90rem] px-5 pb-8 pt-16 sm:px-8 md:px-12 md:pb-12 md:pt-24">
      <ChapterTitle className={dark ? "text-[#f6b51e]" : ""} offset={dark ? "#c8102e" : undefined}>
        {Array.isArray(title) ? (title as string[]).join(" ") : title}
      </ChapterTitle>
      {intro && <p className={`kz-lead mt-6 max-w-xl ${dark ? "text-[#e9dcc0]" : "text-[#5e4a35]"}`}>{intro}</p>}
    </div>
  );
}

/** Gamosa border strip — the chapter mark between sections. */
export function Gamosa({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return <div aria-hidden="true" className={`kz-gamosa ${dark ? "kz-gamosa--dark" : ""} ${className}`} />;
}
