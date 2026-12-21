"use client";

import { ArrowUpRight } from "lucide-react";
import { getResourceKind, type Resource } from "@/lib/study/resources";
import { formatSubjectTitle, getSubjectShortName } from "@/lib/study/subjects";
import type { ViewMode } from "./types";
import { TINTS, type Hue } from "@/components/study/hub/tints";

/** Each kind's hue, for its small icon tile only, and the word for opening it. */
const KIND_STYLE: Record<string, { hue: Hue; verb: string }> = {
  PDF: { hue: "red", verb: "Open PDF" },
  Video: { hue: "red", verb: "Watch" },
  Drive: { hue: "marigold", verb: "Open folder" },
  Doc: { hue: "cobalt", verb: "Read" },
  Link: { hue: "cobalt", verb: "Open" },
  Notes: { hue: "forest", verb: "Read" },
};

/**
 * A note or study material, as a card or a row, read in one order: the
 * title first (the one strong thing), then one quiet line of what it is,
 * which subject and who shared it, then how to open it. Colour is kept to
 * the small tile of its kind. The whole card is the link.
 */
export default function ResourceCard({ resource, view, showSubject }: { resource: Resource; view: ViewMode; showSubject: boolean }) {
  const kind = getResourceKind(resource);
  const Icon = kind.icon;
  const style = KIND_STYLE[kind.label] ?? KIND_STYLE.Link;
  const subjectShort = getSubjectShortName(resource.subject) || formatSubjectTitle(resource.subject);
  const tags = resource.tags ?? [];
  const label = `${resource.title}, ${kind.label}, ${formatSubjectTitle(resource.subject)} (opens in a new tab)`;
  const tint = TINTS[style.hue];
  const meta = [kind.label, showSubject ? subjectShort : "", resource.author ? `by ${resource.author}` : ""].filter(Boolean).join(" · ");

  if (view === "list") {
    return (
      <a
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className="kz-focus group flex items-center gap-3 rounded-xl border border-[#1c130c]/10 bg-[#fffaf0] px-3 py-2.5 transition-colors duration-200 hover:border-[#1c130c]/25 sm:gap-3.5 sm:px-4 sm:py-3"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: tint.front, color: tint.deep }}>
          <Icon size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[0.92rem] font-semibold text-[#1c130c] sm:text-[0.95rem]">{resource.title}</h3>
          <p className="mt-0.5 truncate text-[0.78rem] text-[#5e4a35]">{meta}</p>
        </div>
        {tags.length > 0 && <p className="hidden shrink-0 text-[0.75rem] text-[#5e4a35]/75 lg:block">{tags.slice(0, 2).join(" · ")}</p>}
        <span className="inline-flex shrink-0 items-center gap-1 text-[0.8rem] font-semibold text-[#1c130c]">
          <span className="hidden sm:inline">{style.verb}</span>
          <span className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-[#1c130c]/[0.05] transition-colors group-hover:bg-[#1c130c] group-hover:text-[#f5e9cf]">
            <ArrowUpRight size={14} className="kz-whoosh" aria-hidden="true" />
          </span>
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
      className="kz-focus group flex h-full flex-col rounded-[1.25rem] border border-[#1c130c]/10 bg-[#fffaf0] p-4 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#1c130c]/25"
    >
      <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: tint.front, color: tint.deep }}>
        <Icon size={18} aria-hidden="true" />
      </span>
      <h3 className="mt-3 line-clamp-2 text-[0.98rem] font-semibold leading-snug text-[#1c130c]">{resource.title}</h3>
      <p className="mt-1 truncate text-[0.78rem] text-[#5e4a35]">{meta}</p>

      <div className="min-h-3 flex-1" aria-hidden="true" />

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#1c130c]/[0.08] pt-3">
        <span className="text-[0.85rem] font-semibold text-[#1c130c]">{style.verb}</span>
        <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[#1c130c]/[0.05] text-[#1c130c] transition-colors group-hover:bg-[#1c130c] group-hover:text-[#f5e9cf]">
          <ArrowUpRight size={15} aria-hidden="true" className="kz-whoosh" />
        </span>
      </div>
    </a>
  );
}
