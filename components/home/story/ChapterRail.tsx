"use client";

import { useEffect, useState } from "react";

/* ═══ Chapter rail — in-page navigation for the long homepage ═══════
   Only from 112rem: on anything narrower the page margin is slimmer than
   the list, which would sit on the words. */

export const CHAPTERS = [
  { id: "top", label: "Arrival" },
  { id: "land", label: "The land" },
  { id: "doors", label: "The house" },
  { id: "steps", label: "Steps in" },
  { id: "posters", label: "Poster wall" },
  { id: "communities", label: "Communities" },
  { id: "events", label: "Events" },
  { id: "council", label: "Council" },
  { id: "join", label: "Come home" },
];

export function ChapterRail() {
  const [active, setActive] = useState("top");

  useEffect(() => {
    const els = CHAPTERS.map((c) => document.getElementById(c.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <nav aria-label="Chapters on this page" className="kz-font fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 min-[112rem]:block">
      <ol className="flex flex-col gap-1.5 rounded-[2px] bg-[#1c130c]/85 px-2.5 py-3 backdrop-blur-sm">
        {CHAPTERS.map((c, i) => {
          const on = active === c.id;
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                aria-current={on ? "true" : undefined}
                className={`kz-focus group flex items-center gap-2.5 px-1.5 py-1 font-[family-name:var(--kz-f-sign)] text-[0.68rem] uppercase tracking-[0.12em] transition-colors ${
                  on ? "text-[#f6b51e]" : "text-[#f5e9cf]/55 hover:text-[#f5e9cf]"
                }`}
              >
                <span className={`block h-[2px] transition-all duration-300 ${on ? "w-6 bg-[#f6b51e]" : "w-3 bg-current"}`} />
                <span className="sr-only">Chapter {i + 1}: </span>
                {c.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
