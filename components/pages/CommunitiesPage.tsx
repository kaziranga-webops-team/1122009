"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { loadFeed } from "@/lib/core/feeds";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero, { Segmented } from "@/components/kz/PageHero";
import CommunityPatch from "@/components/communities/CommunityPatch";
import CommunityMotif from "@/components/communities/CommunityMotif";
import JoinCommunity from "@/components/communities/join-community/JoinCommunity";
import { fetchEvents, getCachedEvents } from "@/lib/content/api";
import { COMMUNITIES, GROUPS, type CommunityGroup } from "@/lib/communities/communities";
import { toEvents } from "@/lib/events/events";
import { withPage, type CommunityPage, type ShownCommunity } from "@/lib/portal/communityPages";

const SOFT = [0.22, 1, 0.36, 1] as const;


/**
 * A community as a matchbox label: its own colour with its own drawing behind
 * (code, circuits, a chessboard…), the badge up top, and a stub along the foot
 * with what it has done. The whole card opens its page.
 */
function CommunityCard({ c, events, index }: { c: ShownCommunity; events: number; index: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      transition={{ duration: 0.5, delay: Math.min(index, 12) * 0.04, ease: SOFT }}
      className="group relative flex cursor-pointer flex-col overflow-hidden text-center shadow-[0_14px_30px_-22px_rgba(28,19,12,0.6)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[0_30px_50px_-28px_rgba(28,19,12,0.7)]"
      style={{ background: c.bg, color: c.ink }}
    >
      <CommunityMotif slug={c.slug} className="opacity-[0.13] transition-opacity duration-500 group-hover:opacity-[0.2]" />
      {/* the printed frame of a matchbox label */}
      <span aria-hidden className="pointer-events-none absolute inset-x-[9px] top-[9px] bottom-[58px] border-[1.5px] border-dashed border-current opacity-35" />

      <div className="relative flex flex-1 flex-col items-center px-7 pb-7 pt-9">
        <span className="relative inline-block transition-transform duration-500 [transition-timing-function:cubic-bezier(0.34,1.6,0.64,1)] group-hover:-rotate-[10deg] group-hover:scale-110">
          <CommunityPatch c={c} size={92} />
        </span>
        {/* The name is the card's link: its overlay makes the whole card open the community's page. */}
        <h3 className="kz-serif mt-6 text-[1.75rem] leading-tight">
          <Link href={`/communities/${c.slug}`} className="kz-focus after:absolute after:inset-0 after:z-[1]">
            {c.name}
          </Link>
        </h3>
        <p className="mt-1 text-[0.95rem] font-semibold opacity-90">{c.focus}</p>
        <p className="kz-body mt-3 opacity-90">{c.line}</p>
      </div>

      {/* the stub: what it has done, a shade deeper in the card's own colour */}
      <div className="relative flex h-[50px] items-center justify-between border-t-[1.5px] border-dashed border-current/30 bg-black/[0.12] px-6 text-[0.92rem] font-semibold" style={{ borderColor: "color-mix(in srgb, currentColor 30%, transparent)" }}>
        <span>{events > 0 ? (events === 1 ? "1 event so far" : `${events} events so far`) : "First event coming soon"}</span>
        <ArrowRight size={18} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
      </div>
    </motion.li>
  );
}

export default function CommunitiesPage() {
  const [group, setGroup] = useState<"all" | CommunityGroup>("all");
  const [rows, setRows] = useState(() => getCachedEvents() || []);
  // What each community's heads have written, laid over the built-in text.
  const [pages, setPages] = useState<Record<string, CommunityPage>>({});

  useEffect(() => {
    let alive = true;
    fetchEvents()
      .then((r) => alive && setRows(r))
      .catch(() => {});
    void loadFeed<Record<string, never>>("/api/communities").then((p) => alive && setPages(p || {}));
    return () => {
      alive = false;
    };
  }, []);

  const eventCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of toEvents(rows)) if (e.community) m.set(e.community.slug, (m.get(e.community.slug) ?? 0) + 1);
    return m;
  }, [rows]);

  const shown = (group === "all" ? COMMUNITIES : COMMUNITIES.filter((c) => c.group === group)).map((c) =>
    withPage(c, pages[c.slug])
  );

  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <PageHero
          ground="rani"
          title={["Find your", "people"]}
          intro="The clubs inside the house — science and code, music and art, games, ideas and more."
          aside={
            // One way in for every community: the form lets you pick as many as you like.
            <Suspense fallback={null}>
              <JoinCommunity className="w-full justify-center sm:w-auto" />
            </Suspense>
          }
        />

        <section className="relative mx-auto max-w-[90rem] px-5 pt-10 sm:px-8 md:px-12">
          <Segmented
            id="community-group"
            value={group}
            onChange={setGroup}
            options={[
              { label: "All", value: "all", count: COMMUNITIES.length },
              ...GROUPS.map((g) => ({ label: g.label, value: g.value, count: COMMUNITIES.filter((c) => c.group === g.value).length })),
            ]}
          />
        </section>

        <section className="mx-auto max-w-[90rem] px-5 pb-24 pt-8 sm:px-8 md:px-12 md:pb-32">
          <motion.ul layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {shown.map((c, i) => (
                <CommunityCard key={c.slug} c={c} events={eventCounts.get(c.slug) ?? 0} index={i} />
              ))}
            </AnimatePresence>
          </motion.ul>
        </section>
      </main>
      <KzFooter />
    </div>
  );
}
