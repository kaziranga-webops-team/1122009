"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import CouncilProfileSheet, { type ProfileSeed } from "@/components/council/CouncilProfileSheet";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import type { CouncilRow } from "@/lib/content/api";
import { Gamosa } from "@/components/kz/Motifs";
import { TIERS, personSlug, tenureLabel, type Tier } from "@/lib/council/council";
import CardRail from "@/components/council/council-page/CardRail";
import ChapterHead from "@/components/council/council-page/ChapterHead";
import HeadCard from "@/components/council/council-page/HeadCard";
import Cover, { type Reel } from "@/components/council/council-page/Cover";
import CouncilFilm from "@/components/council/council-page/film/CouncilFilm";
import { OpenProfile } from "@/components/council/council-page/OpenButton";
import RegionCard from "@/components/council/council-page/RegionCard";
import { onlyHeads } from "@/components/council/council-page/TeamHeads";
import TeamsBoard from "@/components/council/council-page/TeamsBoard";
import type { Person } from "@/components/council/council-page/types";
import { useCouncil } from "@/components/council/council-page/useCouncil";
import YearStamps from "@/components/council/council-page/YearStamps";

/** The opening plays each time the site is opened here, not every time someone walks back to this page. */
let played = false;

export default function CouncilPage({ initial = [] }: { initial?: CouncilRow[] }) {
  const { rows, loading, error, years, people, setPicked, edition, council, byTier, teams } = useCouncil(initial);

  const [reel, setReel] = useState<Reel>(played || !initial.length ? "off" : "playing");
  useLayoutEffect(() => {
    // A link to one person or one part of the page goes straight there; so does anyone who prefers no motion.
    const bound = window.location.hash || new URLSearchParams(window.location.search).has("person") || window.scrollY > 40;
    if (bound || window.matchMedia("(prefers-reduced-motion: reduce)").matches) setReel("off");
    played = true;
  }, []);
  // Who is in the film stays as it was when it began, even if the list refreshes under it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cast = useMemo(() => council, [reel === "off", edition]);
  const title = useMemo(() => (edition ? ["The council", tenureLabel(edition)] : ["The council"]), [edition]);

  const tierInfo = (t: Tier) => TIERS.find((x) => x.id === t)!;
  const chapters = TIERS.filter((t) => byTier[t.id].length);
  // Early in a year the teams may have only their heads.
  const justHeads = teams.length > 0 && onlyHeads(teams);
  /** How many a chapter holds: people, or for the teams, teams. */
  const countOf = (t: Tier) => (t === "teams" ? teams.length : byTier[t].length);

  const wrap = "mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12";

  // The profile panel: from a card, or from ?person=<slug> (e.g. "See your page" in the portal).
  const [seed, setSeed] = useState<ProfileSeed | null>(null);
  const openProfile = (p: Person) => {
    const slug = personSlug(p.name);
    const terms = people.filter((q) => personSlug(q.name) === slug).sort((a, b) => b.tenure.localeCompare(a.tenure));
    setSeed({ slug, terms, currentTenure: years[0], name: p.name, role: p.role, image: p.image, tagline: p.tagline, tier: p.tier, tenure: p.tenure, community: p.community?.slug ?? null, phone: p.phone, email: p.email });
  };
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("person");
    if (!want || seed) return;
    const found = people.find((p) => personSlug(p.name) === want);
    // Team members are photos without a profile: show them where they stand.
    if (found?.tier === "teams") document.getElementById("teams")?.scrollIntoView();
    else if (found) openProfile(found);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people]);

  return (
    <OpenProfile.Provider value={openProfile}>
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader ground="color" />
      <main>
        <Cover
          title={title}
          intro="The students who shape Kaziranga House. They lead it, look after its regions and make every event happen."
          leaders={byTier.leadership}
          reel={reel}
          onPlay={council.length ? () => (window.scrollTo({ top: 0, behavior: "instant" }), setReel("playing")) : null}
        >
          {years.length > 0 && <YearStamps years={years} edition={edition} people={people} onPick={setPicked} />}
          {chapters.length > 1 && (
            <nav aria-label="Chapters" className="flex flex-wrap gap-2.5">
              {chapters.filter((c) => c.id !== "leadership").map((c) => (
                <a key={c.id} href={`#${c.id}`} className="kz-focus inline-flex min-h-11 items-center gap-2 bg-[#fff3dc] px-3.5 text-[0.95rem] font-semibold text-[#1c130c] transition-colors hover:bg-[#f6b51e]">
                  {c.id === "teams" && justHeads ? "Team heads" : c.title}
                  <span className="text-[#a50d25]">{countOf(c.id)}</span>
                </a>
              ))}
            </nav>
          )}
        </Cover>

        {loading && !rows.length ? (
          <div className={`${wrap} py-16`}>
            <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="aspect-[4/5] animate-pulse bg-[#ebd9b2]" />
              ))}
            </div>
          </div>
        ) : error && !rows.length ? (
          <p className={`${wrap} py-16 text-[1.05rem] text-[#5e4a35]`}>The council could not be loaded. Refresh the page to try again.</p>
        ) : (
          <>
            <Gamosa />

            {/* ─── Regional coordinators: one city poster each ─── */}
            {byTier.rc.length > 0 && (
              <section id="rc" aria-labelledby="rc-title" className={`${wrap} scroll-mt-16 py-16 md:py-28`}>
                <ChapterHead id="rc" title={tierInfo("rc").title} line={tierInfo("rc").line} />
                <CardRail label="Regional coordinators" columns={3}>
                  {byTier.rc.map((p) => (
                    <RegionCard key={p.id} p={p} />
                  ))}
                </CardRail>
              </section>
            )}

            {/* ─── Community heads: in their communities' colours ─── */}
            {byTier.heads.length > 0 && (
              <section id="heads" aria-labelledby="heads-title" className="scroll-mt-16 bg-[#ebd9b2] py-12 md:py-20">
                <div className={wrap}>
                  <ChapterHead id="heads" title={tierInfo("heads").title} line={tierInfo("heads").line} />
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
                    {byTier.heads.map((p) => (
                      <HeadCard key={p.id} p={p} />
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* ─── The teams: a tag each, one open at a time ─── */}
            {teams.length > 0 && (
              <section id="teams" aria-labelledby="teams-title" className="kz-cloth scroll-mt-16 bg-[#2343b8] py-16 text-[#f5e9cf] md:py-28">
                <div className={wrap}>
                <ChapterHead id="teams" title={justHeads ? "Team heads" : tierInfo("teams").title} line={justHeads ? "They run the teams behind every poster, post, video, event and web page." : tierInfo("teams").line} />
                <TeamsBoard key={edition} teams={teams} />
              </div>
              </section>
            )}
          </>
        )}

      </main>
      <KzFooter under={teams.length ? "#2343b8" : undefined} />
      {reel !== "off" && <CouncilFilm people={cast} title={title} onLand={() => setReel("landing")} onDone={() => setReel("off")} />}
      <AnimatePresence>{seed && <CouncilProfileSheet seed={seed} onClose={() => setSeed(null)} />}</AnimatePresence>
    </div>
    </OpenProfile.Provider>
  );
}
