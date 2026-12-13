"use client";

import { Burst, ChapterTitle } from "@/components/kz/Motifs";

/** Chapter opener: a numeral on a small sunburst, the title off-register. */
export default function ChapterHead({ n, id, title, line, dark = false }: { n: number; id: string; title: string; line?: string; dark?: boolean }) {
  return (
    <header className="mb-10 flex items-center gap-5 md:mb-12">
      <span className="relative grid h-16 w-16 shrink-0 place-items-center md:h-20 md:w-20">
        <Burst className="absolute inset-0 h-full w-full" rays={20} />
        <span className="kz-sign relative grid h-9 w-9 place-items-center rounded-full bg-[#1c130c] text-[1.1rem] text-[#f6b51e] md:h-11 md:w-11">{n}</span>
      </span>
      <div>
        <ChapterTitle as="h2" offset={dark ? "#e2387a" : "rgba(200,16,46,0.28)"} className={`text-[clamp(1.9rem,3.6vw,3rem)] ${dark ? "text-[#f6b51e]" : ""}`}>
          <span id={`${id}-title`}>{title}</span>
        </ChapterTitle>
        {line && <p className={`mt-1.5 text-[1rem] ${dark ? "text-[#f5e9cf]/75" : "text-[#5e4a35]"}`}>{line}</p>}
      </div>
    </header>
  );
}
