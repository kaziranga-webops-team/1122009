"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence } from "framer-motion";
import CouncilProfileSheet, { type ProfileSeed } from "@/components/council/CouncilProfileSheet";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import { Gamosa } from "@/components/kz/Motifs";
import { TIERS, personSlug, tenureLabel, type Tier } from "@/lib/council/council";
import ChapterHead from "@/components/council/council-page/ChapterHead";
import { TEAM_INKS } from "@/components/council/council-page/constants";
import HeadCard from "@/components/council/council-page/HeadCard";
import LeadershipPodium from "@/components/council/council-page/LeadershipPodium";
import { OpenProfile } from "@/components/council/council-page/OpenButton";
import RegionCard from "@/components/council/council-page/RegionCard";
import TeamCard from "@/components/council/council-page/TeamCard";
import type { Person } from "@/components/council/council-page/types";
import { useCouncil } from "@/components/council/council-page/useCouncil";
import YearStamps from "@/components/council/council-page/YearStamps";

export default function CouncilPage() {
  const { rows, loading, error, years, people, setPicked, edition, council, byTier, teams } = useCouncil();

  const tierInfo = (t: Tier) => TIERS.find((x) => x.id === t)!;
  const chapters = TIERS.filter((t) => byTier[t.id].length);
  const numberOf = (t: Tier) => chapters.findIndex((c) => c.id === t) + 1;

  const facts = [
    { n: council.length, label: "people" },
    { n: byTier.rc.length, label: byTier.rc.length === 1 ? "region" : "regions" },
    { n: byTier.heads.length, label: byTier.heads.length === 1 ? "community" : "communities" },
    { n: teams.length, label: teams.length === 1 ? "team" : "teams" },
  ].filter((f) => f.n > 0);

  const wrap = "mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12";

  // The profile panel: from a card, or from ?person=<slug> (e.g. "See your page" in the portal).
  const [seed, setSeed] = useState<ProfileSeed | null>(null);
  const openProfile = (p: Person) =>
    setSeed({ slug: personSlug(p.name), name: p.name, role: p.role, image: p.image, tagline: p.tagline, tier: p.tier, community: p.community?.slug ?? null, phone: p.phone, email: p.email });
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("person");
    if (!want || seed) return;
    const found = people.find((p) => personSlug(p.name) === want);
    if (found) openProfile(found);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people]);

  return (
    <OpenProfile.Provider value={openProfile}>
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <PageHero
          ground="red"
          title={edition ? ["The council", tenureLabel(edition)] : ["The council"]}
          intro="The people who build Kaziranga House: who leads it, who runs each region and community, and the teams behind every event."
          aside={years.length ? <YearStamps years={years} edition={edition} people={people} onPick={setPicked} /> : undefined}
        />

        {loading && !rows.length ? (
          <div className={`${wrap} pb-16`}>
            <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="aspect-[4/5] animate-pulse bg-[#ebd9b2]" />
              ))}
            </div>
          </div>
        ) : error && !rows.length ? (
          <p className={`${wrap} pb-16 text-[1.05rem] text-[#5e4a35]`}>The council could not be loaded. Refresh the page to try again.</p>
        ) : (
          <>
            {/* ─── The billing: who's in this year's council, and where to jump ─── */}
            <div className={`${wrap} pb-12`}>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
                <dl className="flex flex-wrap gap-x-7 gap-y-3">
                  {facts.map((f) => (
                    <div key={f.label} className="flex items-baseline gap-2">
                      <dt className="sr-only">{f.label}</dt>
                      <dd className="kz-display text-[2.6rem] text-[#c8102e]">{f.n}</dd>
                      <span aria-hidden className="kz-label text-[#5e4a35]">
                        {f.label}
                      </span>
                    </div>
                  ))}
                </dl>
                <nav aria-label="Chapters" className="flex flex-wrap gap-2 md:ml-auto">
                  {chapters.map((c) => (
                    <a
                      key={c.id}
                      href={`#${c.id}`}
                      className="kz-focus kz-sign border-[1.5px] border-[#1c130c]/25 px-3 py-2 text-[0.74rem] uppercase tracking-[0.12em] transition-colors hover:border-[#1c130c] hover:bg-[#1c130c] hover:text-[#f5e9cf]"
                    >
                      {c.title}
                    </a>
                  ))}
                </nav>
              </div>
            </div>

            {/* ─── 1. House leadership: the leads, on a cobalt hoarding ─── */}
            {byTier.leadership.length > 0 && (
              <>
                <section
                  id="leadership"
                  aria-labelledby="leadership-title"
                  className="kz-halftone relative scroll-mt-16 overflow-x-clip bg-[#2343b8] py-16 text-[#f5e9cf] md:py-24"
                  style={{ ["--dot" as string]: "rgba(10,20,80,0.55)" } as CSSProperties}
                >
                  <div className={wrap}>
                    <ChapterHead n={numberOf("leadership")} id="leadership" title={tierInfo("leadership").title} line={tierInfo("leadership").line} dark />
                    <LeadershipPodium people={byTier.leadership} />
                  </div>
                </section>
                <Gamosa />
              </>
            )}

            {/* ─── 2. Regional coordinators: one city poster each ─── */}
            {byTier.rc.length > 0 && (
              <section id="rc" aria-labelledby="rc-title" className={`${wrap} scroll-mt-16 py-16 md:py-24`}>
                <ChapterHead n={numberOf("rc")} id="rc" title={tierInfo("rc").title} line={tierInfo("rc").line} />
                <ul className="mx-auto grid max-w-sm grid-cols-1 gap-x-8 gap-y-10 min-[560px]:max-w-none min-[560px]:grid-cols-2 lg:grid-cols-3">
                  {byTier.rc.map((p) => (
                    <RegionCard key={p.id} p={p} />
                  ))}
                </ul>
              </section>
            )}

            {/* ─── 3. Community heads: in their communities' colours ─── */}
            {byTier.heads.length > 0 && (
              <section id="heads" aria-labelledby="heads-title" className="scroll-mt-16 bg-[#ebd9b2] py-16 md:py-24">
                <div className={wrap}>
                  <ChapterHead n={numberOf("heads")} id="heads" title={tierInfo("heads").title} line={tierInfo("heads").line} />
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
                    {byTier.heads.map((p) => (
                      <HeadCard key={p.id} p={p} />
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* ─── 4. The teams: each one printed in its own colour ─── */}
            {teams.length > 0 && (
              <section id="teams" aria-labelledby="teams-title" className={`${wrap} scroll-mt-16 py-16 md:py-24`}>
                <ChapterHead n={numberOf("teams")} id="teams" title={tierInfo("teams").title} line={tierInfo("teams").line} />
                <div className="space-y-14">
                  {teams.map((t, i) => {
                    const inks = TEAM_INKS[i % TEAM_INKS.length];
                    return (
                      <div key={t.name}>
                        <h3 className="mb-5 flex items-center gap-3">
                          <span className="kz-signboard kz-sign py-2 pl-3.5 pr-7 text-[0.8rem] uppercase tracking-[0.14em]" style={{ background: inks.bg, color: inks.ink }}>
                            {t.name}
                          </span>
                          <span className="kz-label text-[#5e4a35]">
                            {t.people.length} {t.people.length === 1 ? "person" : "people"}
                          </span>
                        </h3>
                        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 2xl:grid-cols-5">
                          {t.people.map((p) => (
                            <TeamCard key={p.id} p={p} inks={inks} />
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

      </main>
      <KzFooter />
      <AnimatePresence>{seed && <CouncilProfileSheet seed={seed} onClose={() => setSeed(null)} />}</AnimatePresence>
    </div>
    </OpenProfile.Provider>
  );
}
