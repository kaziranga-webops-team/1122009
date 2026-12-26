"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Search, X } from "lucide-react";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import AnnouncementBar from "@/components/kz/announcement/AnnouncementBar";
import PageHero, { Segmented } from "@/components/kz/PageHero";
import CommunityPatch from "@/components/communities/CommunityPatch";
import type { BarItem } from "@/lib/content/announcementBar";
import type { EventRow } from "@/lib/content/api";
import { communityBySlug } from "@/lib/communities/communities";
import { EventCard } from "@/components/events/events-page/EventCard";
import { EventModal } from "@/components/events/events-page/EventModal";
import { useEventsPage } from "@/components/events/events-page/useEventsPage";

/** Three rows on a laptop. The archive is long; nobody should scroll past all of it to reach the footer. */
const PAGE = 9;

export default function EventsPage({ news, initial }: { news?: BarItem[]; initial?: EventRow[] }) {
  const { events, loading, error, tab, setTab, onlyCommunity, setOnlyCommunity, query, setQuery, selected, setSelected, close, soon, counts, sections } = useEventsPage(initial);

  const shownCount = sections.reduce((n, s) => n + s.items.length, 0);
  const focused = onlyCommunity ? communityBySlug(onlyCommunity) : undefined;
  let tile = 0;
  // A new tab, community or search starts from its first rows again.
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => setLimit(PAGE), [tab, onlyCommunity, query]);

  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <PageHero
          title={["Events &", "sessions"]}
          intro={
            loading
              ? "Guest sessions, Curiosity Hour, Aarohan and community events."
              : soon.length > 0
                ? `${soon.length} coming up, and ${events.length - soon.length} sessions in the archive, recordings included.`
                : `Nothing scheduled right now. ${events.length - soon.length} past sessions, recordings included.`
          }
          aside={
            <label className="relative block w-full md:w-[22rem]">
              <span className="sr-only">Search events</span>
              <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5e4a35]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search events or speakers"
                className="h-12 w-full rounded-full border-2 border-[#1c130c] bg-[#fffaf0] pl-11 pr-11 text-[1rem] outline-none transition-shadow placeholder:text-[#5e4a35]/75 focus:shadow-[3px_3px_0_#c8102e]"
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[#5e4a35] hover:bg-[#1c130c]/5">
                  <X size={15} />
                </button>
              )}
            </label>
          }
        />

        {/* ── big news from the announcement bar, as a card ── */}
        {!query && (
          <div className="mx-auto max-w-[90rem] px-5 pt-6 sm:px-8 md:px-12">
            <AnnouncementBar place="events" variant="card" initial={news} />
          </div>
        )}

        {/* ── the four kinds of event ── */}
        {!query && (
          <section className="relative mx-auto max-w-[90rem] px-5 pt-8 sm:px-8 md:px-12">
            <Segmented
              id="evt-tab"
              value={tab}
              onChange={(v) => {
                setTab(v);
                setOnlyCommunity(null);
              }}
              options={[
                { label: "Guest sessions", value: "guest-sessions", count: loading ? undefined : counts.guest },
                { label: "Curiosity Hour", value: "curiosity-hour", count: loading ? undefined : counts.curiosity },
                { label: "Aarohan", value: "aarohan", count: loading ? undefined : counts.aarohan },
                { label: "Communities", value: "communities", count: loading ? undefined : counts.communities },
              ]}
            />
            {focused && (
              <button
                type="button"
                onClick={() => setOnlyCommunity(null)}
                className="kz-focus ml-2 mt-3 inline-flex items-center gap-2 border-2 border-[#1c130c] bg-[#1c130c] py-1 pl-1 pr-3 text-[0.88rem] font-semibold text-[#f6b51e] lg:mt-0"
              >
                <CommunityPatch c={focused} size={26} /> {focused.name} <X size={14} />
              </button>
            )}
          </section>
        )}

        {/* ── the sections ── */}
        <section className="mx-auto max-w-[90rem] px-5 pb-24 pt-10 sm:px-8 md:px-12 md:pb-32">
          {error && !loading && (
            <div className="mx-auto flex max-w-md items-center gap-3 border-2 border-[#c8102e] p-5 text-[#8a0016]">
              <AlertTriangle size={20} className="shrink-0" />
              <span className="font-semibold">{error}</span>
            </div>
          )}

          {loading && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="border-2 border-[#1c130c]/15">
                  <div className="aspect-[16/9] animate-pulse bg-[#ebd9b2]" />
                  <div className="space-y-2.5 p-4">
                    <div className="h-3 w-16 animate-pulse bg-[#ebd9b2]" />
                    <div className="h-5 w-4/5 animate-pulse bg-[#ebd9b2]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && !error && (
            <div className="space-y-14">
              {sections.map((s) => (
                <div key={`${tab}-${s.key}`}>
                  {s.label && (
                  <div className="mb-8 flex items-center gap-4">
                    <h2 className="kz-h2 shrink-0 text-[1.8rem]">{s.label}</h2>
                    <span className="h-[2px] flex-1 bg-[#1c130c]" />
                    <span className="kz-sign shrink-0 bg-[#1c130c] px-2.5 py-1 text-[0.78rem] text-[#f6b51e]">{s.items.length}</span>
                  </div>
                  )}
                  <motion.div layout className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                      {s.items.slice(0, limit).map((e) => (
                        <EventCard key={e.id} event={e} index={tile++} onOpen={setSelected} />
                      ))}
                    </AnimatePresence>
                  </motion.div>
                  {s.items.length > limit && (
                    <div className="mt-12 flex justify-center">
                      <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="kz-btn kz-btn--outline kz-focus">
                        Show {Math.min(PAGE, s.items.length - limit)} more
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {!loading && !error && shownCount === 0 && (
            <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
              <h3 className="kz-h2 text-[1.8rem]">{query ? `Nothing matches “${query}”` : "Nothing here yet"}</h3>
              <p className="kz-body mt-2 text-[#5e4a35]">{query ? "Try a speaker's name or a shorter word." : "The next one will show up here."}</p>
            </div>
          )}
        </section>
      </main>
      <KzFooter />

      <AnimatePresence>{selected && <EventModal event={selected} onClose={close} />}</AnimatePresence>
    </div>
  );
}
