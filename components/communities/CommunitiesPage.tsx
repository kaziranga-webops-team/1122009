"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { loadFeed } from "@/lib/core/feeds";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import CommunityCard from "@/components/communities/CommunityCard";
import HeadsBar from "@/components/communities/heads/HeadsBar";
import GroupPicker, { type Group } from "@/components/communities/GroupPicker";
import JoinCommunity from "@/components/communities/join-community/JoinCommunity";
import { fetchEvents, getCachedEvents } from "@/lib/content/api";
import { COMMUNITIES } from "@/lib/communities/communities";
import type { CommunityHead } from "@/lib/communities/heads";
import { toEvents } from "@/lib/events/events";
import { withPage, type CommunityPage } from "@/lib/portal/communityPages";

/** The last tile, which also fills the row the fifteen communities leave short. */
function JoinSeveral() {
  return (
    <li className="group relative flex min-h-[12.5rem] flex-col justify-between gap-5 rounded-[14px] border-2 border-[#1c130c] p-4 sm:min-h-[19rem] sm:p-6 lg:col-span-3 xl:col-span-1">
      <div aria-hidden="true" className="flex flex-wrap gap-1.5 sm:gap-2.5">
        {COMMUNITIES.map((c, i) => (
          <span key={c.slug} className={`h-8 w-8 place-items-center rounded-[8px] sm:grid sm:h-12 sm:w-12 sm:rounded-[10px] ${i < 6 ? "grid" : i < 8 ? "hidden" : "hidden xl:!hidden"}`} style={{ background: c.bg, color: c.ink }}>
            <c.Icon strokeWidth={1.6} className="h-[55%] w-[55%]" />
          </span>
        ))}
      </div>
      <div>
        <h3 className="kz-serif text-[1.2rem] leading-[1.1] sm:text-[1.85rem]">
          {/* ?join=1 opens the form (JoinCommunity) */}
          <Link href="?join=1" scroll={false} className="kz-focus after:absolute after:inset-0 group-hover:underline group-hover:decoration-[#c8102e] group-hover:decoration-2 group-hover:underline-offset-4">
            Can&rsquo;t pick one?
          </Link>
        </h3>
        <p className="mt-1 max-w-md text-[0.88rem] leading-snug text-[#3d2f20] sm:text-[1.05rem]">Join as many communities as you like, all in one form.</p>
      </div>
    </li>
  );
}

export default function CommunitiesPage({ heads }: { heads: CommunityHead[] }) {
  const [group, setGroup] = useState<Group>("all");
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
            <div className="flex items-center gap-2.5 sm:gap-3">
              <GroupPicker value={group} onChange={setGroup} className="min-w-0 flex-1 md:w-52 md:flex-none" />
              {/* One way in for every community: the form lets you pick as many as you like. */}
              <Suspense fallback={null}>
                <JoinCommunity className="h-12 shrink-0 justify-center max-sm:px-3.5 max-sm:[&>svg]:hidden" />
              </Suspense>
            </div>
          }
        />

        <section className="mx-auto max-w-[90rem] px-5 pb-24 pt-7 sm:px-8 md:px-12 md:pb-32">
          <HeadsBar heads={heads} />
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map((c) => (
                <CommunityCard key={c.slug} c={c} events={eventCounts.get(c.slug) ?? 0} />
              ))}
            </AnimatePresence>
            {group === "all" && <JoinSeveral />}
          </ul>
        </section>
      </main>
      <KzFooter />
    </div>
  );
}
