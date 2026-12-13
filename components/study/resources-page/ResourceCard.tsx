"use client";

import { ArrowUpRight } from "lucide-react";
import { getResourceKind, type Resource } from "@/lib/study/resources";
import { formatSubjectTitle, getSubjectShortName } from "@/lib/study/subjects";
import type { ViewMode } from "./types";

/** Each kind's quiet colour, for its small icon only, and the word for opening it. */
const KIND_STYLE: Record<string, { ink: string; verb: string }> = {
  PDF: { ink: "text-[#c8102e]", verb: "Open PDF" },
  Video: { ink: "text-[#c8102e]", verb: "Watch" },
  Drive: { ink: "text-[#9c5d14]", verb: "Open folder" },
  Doc: { ink: "text-[#0f5e48]", verb: "Read" },
  Link: { ink: "text-[#5e4a35]", verb: "Open" },
  Notes: { ink: "text-[#0f5e48]", verb: "Read" },
};

/**
 * A note or study material, as a card or a row, read in one order: the
 * title first (the one strong thing), then one quiet line of what it is,
 * which subject and who shared it, then its tags, faintest of all. Colour is
 * kept to the small icon of its kind. The whole card is the link.
 */
export default function ResourceCard({ resource, view, showSubject }: { resource: Resource; view: ViewMode; showSubject: boolean }) {
  const kind = getResourceKind(resource);
  const Icon = kind.icon;
  const style = KIND_STYLE[kind.label] ?? KIND_STYLE.Link;
  const subjectShort = getSubjectShortName(resource.subject) || formatSubjectTitle(resource.subject);
  const tags = resource.tags ?? [];
  const label = `${resource.title}, ${kind.label}, ${formatSubjectTitle(resource.subject)} (opens in a new tab)`;
  const meta = [kind.label, showSubject ? subjectShort : "", resource.author ? `by ${resource.author}` : ""].filter(Boolean).join(" · ");

  if (view === "list") {
    return (
      <a
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className="kz-focus group flex items-center gap-3.5 rounded-xl border border-[#1c130c]/10 bg-[#fffaf0] px-4 py-3 transition-[border-color,box-shadow] duration-200 hover:border-[#1c130c]/20 hover:shadow-[0_12px_24px_-20px_rgba(28,19,12,0.55)]"
      >
        <Icon size={18} className={`shrink-0 ${style.ink}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[0.95rem] font-semibold text-[#1c130c] group-hover:text-[#0f5e48]">{resource.title}</h3>
          <p className="mt-0.5 truncate text-[0.78rem] text-[#5e4a35]">{meta}</p>
        </div>
        {tags.length > 0 && <p className="hidden shrink-0 text-[0.75rem] text-[#5e4a35]/75 lg:block">{tags.slice(0, 2).join(" · ")}</p>}
        <span className="inline-flex shrink-0 items-center gap-1 text-[0.8rem] font-semibold text-[#0f5e48]">
          {style.verb} <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      </a>
    );
  }

  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="kz-focus group flex h-full flex-col rounded-2xl border border-[#1c130c]/10 bg-[#fffaf0] p-4 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#1c130c]/20 hover:shadow-[0_16px_30px_-24px_rgba(28,19,12,0.55)]"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#1c130c]/[0.05]">
          <Icon size={16} className={style.ink} aria-hidden="true" />
        </span>
        <h3 className="line-clamp-2 min-w-0 flex-1 text-[0.98rem] font-semibold leading-snug text-[#1c130c] group-hover:text-[#0f5e48]">{resource.title}</h3>
      </div>
      <p className="mt-2 truncate pl-11 text-[0.78rem] text-[#5e4a35]">{meta}</p>

      <div className="min-h-3 flex-1" aria-hidden="true" />

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#1c130c]/[0.07] pt-3">
        <p className="min-w-0 truncate text-[0.74rem] text-[#5e4a35]/75">{tags.slice(0, 3).join(" · ")}</p>
        <span className="inline-flex shrink-0 items-center gap-1 text-[0.8rem] font-semibold text-[#0f5e48]">
          {style.verb}
          <ArrowUpRight size={14} aria-hidden="true" className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </a>
  );
}
