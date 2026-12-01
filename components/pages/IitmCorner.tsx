"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Briefcase, GraduationCap, LifeBuoy, PenLine, ScrollText, Search, Sparkles, X, type LucideIcon } from "lucide-react";
import KzHeader from "@/components/kz/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import { groupLinks, useIitmLinks, type IitmLink } from "@/lib/iitm";
import IitmCalendar from "@/components/iitm/IitmCalendar";
import ReportLink from "@/components/study/ReportLink";

const ICONS: Record<string, LucideIcon> = {
  "Your account": GraduationCap,
  Exams: PenLine,
  "Rules and guidelines": ScrollText,
  Help: LifeBuoy,
  "Student life": Sparkles,
  Careers: Briefcase,
};

const external = (url: string) => (url.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" });

/** "study.iitm.ac.in" from a link, so people can see where it goes. */
function host(url: string): string {
  if (url.startsWith("mailto:")) return url.slice(7);
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** One link in a list: what it is, a line on why, and where it goes. */
function LinkRow({ link }: { link: IitmLink }) {
  return (
    <a
      href={link.url}
      {...external(link.url)}
      className="kz-focus group flex items-start gap-3 rounded-[8px] px-3 py-2.5 transition-colors duration-200 hover:bg-[#2343b8]/[0.06]"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug text-[#1c130c] group-hover:text-[#2343b8]">{link.title}</span>
        {link.description && <span className="mt-0.5 block text-[0.85rem] leading-snug text-[#5e4a35]">{link.description}</span>}
      </span>
      <ArrowUpRight size={16} className="mt-1 shrink-0 text-[#5e4a35]/60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#2343b8]" aria-hidden="true" />
    </a>
  );
}

/**
 * IITM corner: the official IIT Madras BS links, plainly. The four used most
 * sit on top; everything else is in short lists by what it's for; one search
 * box finds any of them.
 */
export default function IitmCorner() {
  const links = useIitmLinks();
  const [q, setQ] = useState("");

  const query = q.trim().toLowerCase();
  const matches = (l: IitmLink) => !query || `${l.title} ${l.description ?? ""} ${l.group}`.toLowerCase().includes(query);

  const key = useMemo(() => links.filter((l) => l.key && l.url).slice(0, 4), [links]);
  const groups = groupLinks(links.filter(matches));
  const total = groups.reduce((n, g) => n + g.links.length, 0);

  return (
    <div className="kz-font relative min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <style>{`
        .iitm-dots { background-image: radial-gradient(rgb(35 67 184 / 0.13) 1.2px, transparent 1.4px); background-size: 28px 28px; animation: iitm-drift 40s linear infinite; }
        @keyframes iitm-drift { to { background-position: 28px 28px; } }
        .iitm-rise { animation: iitm-rise 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @keyframes iitm-rise { from { opacity: 0; transform: translateY(12px); } }
        @media (prefers-reduced-motion: reduce) { .iitm-dots, .iitm-rise { animation: none; } }
      `}</style>
      <div aria-hidden="true" className="iitm-dots pointer-events-none fixed inset-0 [mask-image:linear-gradient(to_bottom,transparent,#000_30%,#000_70%,transparent)]" />
      <KzHeader />
      <main className="relative">
        <PageHero ground="cobalt" title={["IITM corner"]} intro="The official IIT Madras BS links in one place: your portal, exams, rules, help and student life." />

        <div className="mx-auto max-w-[90rem] space-y-10 px-5 pb-24 pt-10 sm:px-8 md:px-12 md:pb-32">
          {/* Search */}
          <label className="relative block max-w-xl">
            <span className="sr-only">Search the links</span>
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5e4a35]" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search: hall ticket, grading, placements…"
              className="h-12 w-full rounded-[12px] border border-[#1c130c]/15 bg-[#fffaf0] pl-11 pr-11 text-[0.95rem] outline-none transition-colors placeholder:text-[#5e4a35]/70 focus:border-[#2343b8]"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[6px] text-[#5e4a35] hover:bg-[#1c130c]/5">
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </label>

          {/* Most used */}
          {!query && key.length > 0 && (
            <section aria-labelledby="most-used" className="space-y-3">
              <h2 id="most-used" className="text-[0.9rem] font-semibold text-[#5e4a35]">
                Most used
              </h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {key.map((l, i) => (
                  <li key={l.url}>
                    <a
                      href={l.url}
                      {...external(l.url)}
                      style={{ animationDelay: `${i * 60}ms` }}
                      className="iitm-rise kz-focus group flex h-full flex-col justify-between gap-4 rounded-[16px] border border-[#1c130c]/10 bg-[#fffaf0] p-4 transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-1 hover:border-[#2343b8]/40 hover:shadow-[0_12px_24px_-16px_rgba(35,67,184,0.45)]"
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="font-semibold leading-snug">{l.title}</span>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#2343b8]/10 text-[#2343b8] transition-transform duration-300 group-hover:rotate-45"><ArrowUpRight size={16} aria-hidden="true" /></span>
                      </span>
                      <span className="truncate text-[0.8rem] text-[#5e4a35]">{host(l.url)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* The academic calendar, from the programme's Google Calendar */}
          {!query && <IitmCalendar />}

          {/* Everything, by what it's for */}
          {total === 0 ? (
            <p className="text-[#5e4a35]">
              Nothing matches “{q}”. Try another word, or look on the official portal at study.iitm.ac.in.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {groups.map((g, i) => {
                const Icon = ICONS[g.title] ?? ScrollText;
                return (
                  <section key={g.title} aria-labelledby={`g-${g.title}`} className="iitm-rise rounded-[16px] border border-[#1c130c]/10 bg-[#fffaf0] p-2" style={{ animationDelay: `${120 + i * 60}ms` }}>
                    <h2 id={`g-${g.title}`} className="mb-1 flex items-center gap-2.5 border-b border-[#1c130c]/10 px-3 pb-3 pt-2">
                      <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[#2343b8] text-[#f6b51e]"><Icon size={16} aria-hidden="true" /></span>
                      <span className="kz-serif text-[1.25rem]">{g.title}</span>
                    </h2>
                    <ul>
                      {g.links.map((l) => (
                        <li key={l.url}>
                          <LinkRow link={l} />
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}

          <ReportLink page="iitm" links={Array.from(new Map(links.filter((l) => l.url).map((l) => [l.url, { title: l.title, url: l.url }])).values())} />
        </div>
      </main>
      <KzFooter />
    </div>
  );
}
