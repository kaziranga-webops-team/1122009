"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import { groupLinks, useIitmLinks, type IitmLink } from "@/lib/study/iitm";
import GroupCard from "@/components/iitm/GroupCard";
import { useLeavingNote } from "@/components/iitm/LeavingNote";
import OfficialChannels from "@/components/iitm/OfficialChannels";
import SectionHead from "@/components/iitm/SectionHead";
import StudentLife from "@/components/iitm/StudentLife";
import UsedMost from "@/components/iitm/UsedMost";
import ReportLink from "@/components/study/ReportLink";

type Group = { title: string; links: IitmLink[] };

/** Search, in the opener's right-hand side. */
function SearchBox({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  return (
    <label className="relative block w-full md:w-[26rem]">
      <span className="sr-only">Search the official links</span>
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5e4a35]" aria-hidden="true" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search the official pages"
        className="h-12 w-full rounded-[10px] border border-[#1c130c]/45 bg-[#fffaf0] pl-11 pr-12 text-[1rem] outline-none transition-colors placeholder:text-[#5e4a35] hover:border-[#1c130c] focus:border-[#2343b8] [&::-webkit-search-cancel-button]:hidden"
      />
      {q && (
        <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-0.5 top-0.5 grid h-11 w-11 place-items-center rounded-[8px] text-[#5e4a35] hover:bg-[#1c130c]/5">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </label>
  );
}

/** The order of the cards; kinds the portal adds later follow. */
const ORDER = ["Exams", "Account and careers", "Help", "Rules and guidelines"];
const place = (title: string) => (ORDER.includes(title) ? ORDER.indexOf(title) : ORDER.length);

/** "Careers" is a single link, so it shares a card with the account rather than leave one nearly empty. */
function officialCards(groups: Group[]): Group[] {
  const pair = groups.filter((g) => g.title === "Your account" || g.title === "Careers");
  const rest = groups.filter((g) => !pair.includes(g) && g.title !== "Student life");
  const shared = pair.length === 2 ? [{ title: "Account and careers", links: pair.flatMap((g) => g.links) }] : pair;
  return [...rest, ...shared].sort((a, b) => place(a.title) - place(b.title));
}

/**
 * IITM corner: IIT Madras, for its BS students, from the everyday to the
 * occasional: the links used most, every other official page in a card by
 * kind, student life, then IIT Madras's own YouTube channels. Each link is
 * shown once. A search shows only the matching links. The academic calendar
 * lives in the Study zone.
 */
export default function IitmCorner({ links: first }: { links: IitmLink[] }) {
  const all = useIitmLinks(first);
  // The FAQ stays off this page: the portal's link is only the Data Science one, and each degree has its own.
  const links = useMemo(() => all.filter((l) => !/\/faq\.html$/.test(l.url)), [all]);
  const [q, setQ] = useState("");
  const leaving = useLeavingNote();

  const query = q.trim().toLowerCase();
  const matches = (l: IitmLink) => `${l.title} ${l.description ?? ""} ${l.group}`.toLowerCase().includes(query);

  const key = useMemo(() => links.filter((l) => l.key && l.url).slice(0, 4), [links]);
  const found = query ? groupLinks(links.filter(matches)) : [];
  const groups = groupLinks(links.filter((l) => !key.some((k) => k.url === l.url)));
  const life = groups.find((g) => g.title === "Student life");
  const official = officialCards(groups);

  // The report form has its box under the Help card; a search, which may not show Help, has it underneath.
  const reportable = Array.from(new Map(links.filter((l) => l.url).map((l) => [l.url, { title: l.title, url: l.url }])).values());
  const inHelp = !query && official.some((g) => g.title === "Help");

  return (
    <div className="kz-font relative min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main className="relative" onClickCapture={leaving.onClickCapture}>
        <PageHero
          ground="cobalt"
          title={["IITM corner"]}
          intro="Every official IIT Madras page a BS student needs, in one place."
          aside={<SearchBox q={q} setQ={setQ} />}
        />

        <div className="mx-auto max-w-[90rem] space-y-14 px-5 pb-24 pt-8 sm:px-8 md:space-y-20 md:px-12 md:pb-32">
          {query ? (
            found.length === 0 ? (
              <p className="text-[1.05rem] text-[#5e4a35]">Nothing matches &ldquo;{q}&rdquo;. Try another word, or look on the official portal at study.iitm.ac.in.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {found.map((g) => (
                  <GroupCard key={g.title} {...g} />
                ))}
              </div>
            )
          ) : (
            <>
              {key.length > 0 && <UsedMost links={key} />}
              {official.length > 0 && (
                <section aria-labelledby="official-pages" className="space-y-5">
                  <SectionHead id="official-pages" title="Official pages" line="Exams, your documents, help and the programme&rsquo;s rules." />
                  {/* With the form open, the card beside it keeps its own height instead of stretching to match. */}
                  <div className="grid gap-4 md:grid-cols-2 [&:has([data-report=open])>:not(:has([data-report]))]:self-start">
                    {official.map((g) =>
                      g.title === "Help" ? (
                        <div key={g.title} className="flex min-w-0 flex-col gap-4">
                          <GroupCard {...g} />
                          <ReportLink page="iitm" links={reportable} beside />
                        </div>
                      ) : (
                        <GroupCard key={g.title} {...g} />
                      )
                    )}
                  </div>
                </section>
              )}
              {life && <StudentLife links={life.links} />}
              <OfficialChannels />
            </>
          )}

          {!inHelp && <ReportLink page="iitm" links={reportable} />}
        </div>
      </main>
      {leaving.note}
      <KzFooter />
    </div>
  );
}
