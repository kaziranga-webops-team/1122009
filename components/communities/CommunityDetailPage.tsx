"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, CalendarDays } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import CommunityMotif from "@/components/communities/CommunityMotif";
import CommunityPatch from "@/components/communities/CommunityPatch";
import JoinCommunity from "@/components/communities/join-community/JoinCommunity";
import { EventCard } from "@/components/events/events-page/EventCard";
import { EventModal } from "@/components/events/events-page/EventModal";
import TitleHeads, { headsOf } from "@/components/communities/heads/TitleHeads";
import { fetchEvents, getCachedEvents, type EventRow } from "@/lib/content/api";
import type { CommunityHead } from "@/lib/communities/heads";
import { COMMUNITIES, communityBySlug, GROUPS, INK } from "@/lib/communities/communities";
import { byWebsiteOrder, isSoon, toEvents, type EventItem } from "@/lib/events/events";
import { loadFeed } from "@/lib/core/feeds";
import { contrastCta } from "@/lib/core/contrastCta";
import { withPage, type CommunityPage } from "@/lib/portal/communityPages";

const SOFT = [0.22, 1, 0.36, 1] as const;

function EventGrid({ items, onOpen }: { items: EventItem[]; onOpen: (e: EventItem) => void }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((e, i) => (
        <EventCard key={`${e.id}-${e.title}`} event={e} index={i} onOpen={onOpen} />
      ))}
    </div>
  );
}

export default function CommunityDetailPage({ slug, heads }: { slug: string; /** Who runs it, from the current council list. */ heads: CommunityHead[] }) {
  const reduce = useReducedMotion();
  const base = communityBySlug(slug)!;
  const [page, setPage] = useState<CommunityPage | undefined>();
  const [rows, setRows] = useState<EventRow[]>(() => getCachedEvents() || []);
  const [sheetRows, setSheetRows] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(() => !getCachedEvents());
  const [selected, setSelected] = useState<EventItem | null>(null);
  const close = useCallback(() => setSelected(null), []);

  useEffect(() => {
    let alive = true;
    fetchEvents()
      .then((r) => alive && setRows(r))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    void loadFeed<Record<string, CommunityPage>>("/api/communities").then((p) => alive && setPage(p?.[slug]));
    void loadFeed<Record<string, EventRow[]>>("/api/communities/events").then((e) => alive && setSheetRows(e?.[slug] ?? []));
    return () => {
      alive = false;
    };
  }, [slug]);

  const c = withPage(base, page);
  const cta = contrastCta(c.bg);
  const people = headsOf(c, heads);

  // The main events feed and the community's own tab of the heads' sheet. An
  // event in both (same title, same day) is shown once.
  const { soon, past } = useMemo(() => {
    const mine = toEvents([...rows, ...sheetRows]).filter((e) => e.community?.slug === slug);
    const seen = new Set<string>();
    const unique = mine.filter((e) => {
      const key = `${e.title.trim().toLowerCase()}|${e.date.slice(0, 10)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return { soon: unique.filter(isSoon).sort(byWebsiteOrder), past: unique.filter((e) => !isSoon(e)).sort(byWebsiteOrder) };
  }, [rows, sheetRows, slug]);

  const others = useMemo(() => {
    const same = COMMUNITIES.filter((o) => o.group === base.group && o.slug !== slug);
    const rest = COMMUNITIES.filter((o) => o.group !== base.group);
    return [...same, ...rest].slice(0, 4);
  }, [base.group, slug]);

  const group = GROUPS.find((g) => g.value === base.group)?.label;
  const lift = (d = 0) => (reduce ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: d, ease: SOFT } });

  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      {/* the menu follows the community's colour: light text wherever the page's own text is light */}
      <KzHeader ground={c.ink === INK ? "paper" : "color"} />
      <main>
        {/* ── the community's own colour, like the matchbox label on its card ── */}
        <section className="kz-halftone relative pt-[var(--kz-header-h)]" style={{ background: c.bg, color: c.ink, ["--dot" as string]: "rgba(0,0,0,0.14)" }}>
          <div aria-hidden="true" className="absolute inset-0 [mask-image:linear-gradient(250deg,#000,transparent_58%)]">
            <CommunityMotif slug={slug} className="opacity-[0.15]" />
          </div>
          <div className="relative mx-auto max-w-[90rem] px-5 pb-7 pt-1 sm:px-8 md:px-12 md:pb-9 md:pt-2">
            <Link href="/communities" className="kz-focus inline-flex min-h-11 items-center gap-2 text-[0.95rem] font-semibold opacity-85 transition-opacity hover:opacity-100">
              <ArrowLeft size={17} /> All communities
            </Link>

            <div className={`mt-1.5 grid items-center gap-6 md:mt-2 ${people.length ? "lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12" : ""}`}>
              <div className="min-w-0">
                <div className="flex items-center gap-3.5 md:gap-6">
                  <motion.div {...lift(0)} className="shrink-0">
                    <CommunityPatch c={c} size={80} className="!h-[3.75rem] !w-[3.75rem] md:!h-[5.5rem] md:!w-[5.5rem]" />
                  </motion.div>
                  <div className="min-w-0">
                    <motion.h1 {...lift(0.05)} className="kz-display text-[clamp(2rem,5.2vw,4rem)]">
                      {c.name}
                    </motion.h1>
                    <motion.p {...lift(0.08)} className="mt-1 text-[1rem] font-semibold opacity-90 md:text-[1.05rem]">
                      {c.focus}
                      {group && <span className="font-normal opacity-80"> · {group}</span>}
                    </motion.p>
                  </div>
                </div>
                <motion.p {...lift(0.12)} className="mt-3.5 max-w-2xl text-[1.05rem] leading-snug opacity-90 md:mt-4 md:text-[1.15rem]">
                  {c.line}
                </motion.p>

                <motion.div {...lift(0.16)} className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-4 md:mt-5 md:gap-x-9">
                  <div className="flex flex-wrap items-center gap-3">
                    <Suspense fallback={<span className="kz-btn opacity-70" style={{ background: cta.bg, color: cta.ink }}>Join community</span>}>
                      <JoinCommunity c={c} tone={cta} />
                    </Suspense>
                    {c.instagramUrl && (
                      <a href={c.instagramUrl} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--outline">
                        <FaInstagram size={16} aria-hidden="true" /> Instagram
                      </a>
                    )}
                  </div>
                  <dl className="flex gap-x-4 md:gap-x-8">
                    {[
                      { n: past.length, l: past.length === 1 ? "event" : "events", more: " held" },
                      { n: soon.length, l: "coming up", more: "" },
                    ].map((s) => (
                      <div key={s.l} className="flex flex-col gap-1 md:flex-row md:items-baseline md:gap-2">
                        <dt className="sr-only">{s.l + s.more}</dt>
                        <dd className="kz-serif text-[1.7rem] leading-none tabular-nums md:text-[2.1rem]">{loading ? "–" : s.n}</dd>
                        <span className="text-[0.9rem] leading-none opacity-90 md:text-[0.95rem]">
                          {s.l}
                          {/* on a phone the word makes room for Join on the same line */}
                          <span className="hidden md:inline">{s.more}</span>
                        </span>
                      </div>
                    ))}
                  </dl>
                </motion.div>
              </div>

              {/* the people who run it */}
              {people.length > 0 && (
                <motion.div {...lift(0.2)}>
                  <TitleHeads c={c} people={people} />
                </motion.div>
              )}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[90rem] space-y-14 px-5 pb-14 pt-7 sm:px-8 md:space-y-20 md:px-12 md:pb-20 md:pt-9">
          {/* ── events ── */}
          {soon.length > 0 && (
            <section aria-labelledby="soon-title">
              <h2 id="soon-title" className="kz-h2 text-[clamp(1.8rem,3.4vw,2.6rem)]">
                Coming up
              </h2>
              <div className="mt-6">
                <EventGrid items={soon} onOpen={setSelected} />
              </div>
            </section>
          )}

          <section aria-labelledby="past-title">
            <h2 id="past-title" className="kz-h2 text-[clamp(1.8rem,3.4vw,2.6rem)]">
              Events so far
            </h2>
            <div className="mt-6">
              {past.length > 0 ? (
                <EventGrid items={past} onOpen={setSelected} />
              ) : (
                <div className="flex flex-col items-start gap-3 rounded-[16px] border border-dashed border-[#1c130c]/25 p-8 sm:flex-row sm:items-center">
                  <CalendarDays size={28} className="shrink-0 text-[#0f5e48]/60" aria-hidden="true" />
                  <p className="text-[1rem] text-[#4a3a29]">
                    {loading ? "Loading events…" : `${c.name}'s first event is on its way. Join to hear about it first.`}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* ── somewhere else to look ── */}
          <section aria-labelledby="more-title">
            <h2 id="more-title" className="kz-h2 text-[clamp(1.8rem,3.4vw,2.6rem)]">
              More communities
            </h2>
            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link
                    href={`/communities/${o.slug}`}
                    className="kz-focus group flex h-full items-center gap-4 rounded-[16px] border border-[#1c130c]/[0.08] bg-[#fffdf8] p-4 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-[#1c130c]/25"
                  >
                    <CommunityPatch c={o} size={56} />
                    <span className="min-w-0">
                      <span className="kz-serif block truncate text-[1.15rem] leading-tight">{o.name}</span>
                      <span className="block truncate text-[0.88rem] text-[#5e4a35]">{o.focus}</span>
                    </span>
                    <ArrowUpRight size={18} className="ml-auto shrink-0 text-[#1c130c]/40 group-hover:text-[#1c130c]" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <KzFooter />
      <AnimatePresence>{selected && <EventModal event={selected} onClose={close} />}</AnimatePresence>
    </div>
  );
}
