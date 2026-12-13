"use client";

import { createContext, useContext, useEffect, useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence } from "framer-motion";
import CouncilProfileSheet, { type ProfileSeed } from "@/components/council/CouncilProfileSheet";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import { Burst, ChapterTitle, Gamosa } from "@/components/kz/Motifs";
import CommunityPatch from "@/components/communities/CommunityPatch";
import CommunityMotif from "@/components/communities/CommunityMotif";
import { toMember, type Member } from "@/components/home/KzCouncil";
import { REGION_THEMES, regionImage } from "@/components/portal/home/RegionArt";
import { fetchCouncil, getCachedCouncil, type CouncilRow } from "@/lib/content/api";
import type { Community } from "@/lib/communities/communities";
import type { Region } from "@/lib/portal/regions";
import {
  TEAM_ORDER,
  TIERS,
  communityFromRole,
  personSlug,
  regionFromRole,
  teamOf,
  tenureLabel,
  tenureOf,
  tenures,
  tierOf,
  type Tier,
} from "@/lib/council/council";

type Person = Member & { tier: Tier; team: string; tenure: string; region: Region | null; community: Community | null };

function toPeople(rows: CouncilRow[]): Person[] {
  return rows
    .map((r, i) => ({
      ...toMember(r, i),
      tier: tierOf(r),
      team: teamOf(String(r["Council Type"] || "")),
      tenure: tenureOf(r),
      region: regionFromRole(String(r.Role || "")),
      community: communityFromRole(String(r.Role || ""), String(r["Council Type"] || "")),
    }))
    .filter((p) => p.name);
}

const firstName = (p: Person) => p.name.split(" ")[0];

/** The colours each team's cards are printed in, from the poster-shop palette. */
const TEAM_INKS = [
  { bg: "#f6b51e", ink: "#1c130c", label: "#c8102e" },
  { bg: "#e2387a", ink: "#fff", label: "#fff3c4" },
  { bg: "#2343b8", ink: "#f5e9cf", label: "#f6b51e" },
  { bg: "#0f5e48", ink: "#f5e9cf", label: "#f6b51e" },
  { bg: "#c8102e", ink: "#fff", label: "#f6b51e" },
  { bg: "#1d2a5b", ink: "#f5e9cf", label: "#f2c66b" },
];

/**
 * The person's picture. Most are designed posters with their name and role
 * already lettered on, so it is shown whole at its own shape, never cropped
 * and never written over. With no picture: their initial on a 4:5 tile.
 */
function Poster({ p, className = "", sizeText = "text-[3rem]", rounded = "" }: { p: Person; className?: string; sizeText?: string; rounded?: string }) {
  const [broken, setBroken] = useState(false);
  return p.image && !broken ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.image} alt={`${p.name}, ${p.role}`} loading="lazy" decoding="async" onError={() => setBroken(true)} className={`block h-auto w-full ${rounded} ${className}`} />
  ) : (
    <span aria-label={p.name} className={`grid aspect-[4/5] w-full place-items-center bg-[#1c130c] font-[family-name:var(--kz-f-display)] text-[#e3a936] ${rounded} ${sizeText} ${className}`}>
      {p.name.charAt(0)}
    </span>
  );
}

/** Opens a person's profile drawer; provided by the page. */
const OpenProfile = createContext<(p: Person) => void>(() => {});

/**
 * The whole card opens the person's profile from the bottom (contact details
 * included). The name is the real button; its overlay covers the card.
 */
function OpenButton({ p, className = "" }: { p: Person; className?: string }) {
  const open = useContext(OpenProfile);
  return (
    <button type="button" onClick={() => open(p)} className={`kz-focus text-left after:absolute after:inset-0 after:z-[1] ${className}`}>
      {p.name}
    </button>
  );
}

/** On hover (and keyboard focus within the card): "See full profile" over the photo. */
function HoverCue({ rounded = "" }: { rounded?: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-0 flex items-start justify-end p-3 opacity-0 transition-opacity duration-300 group-focus-within:opacity-100 group-hover:opacity-100 ${rounded}`}
    >
      <span className="rounded-full bg-[#f6b51e] px-3.5 py-1.5 text-[0.82rem] font-semibold text-[#1c130c] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6)]">See full profile</span>
    </span>
  );
}

/* ─── The four kinds of card ─────────────────────────────────────── */

/**
 * Upper council: a tall framed portrait, name and role printed over its foot
 * like a film poster. The Secretary's is the larger one, raised in the middle
 * over a slow sunburst.
 */
function LeadCard({ p, feature = false }: { p: Person; feature?: boolean }) {
  return (
    <div className={`group relative mx-auto w-full cursor-pointer text-center ${feature ? "max-w-[21rem]" : "max-w-[17.5rem]"}`}>
      <div className="relative">
        {feature && <Burst className="absolute -inset-[16%] h-[132%] w-[132%] opacity-80 transition-transform duration-[1.6s] group-hover:rotate-[20deg]" rays={30} />}
        <div className="relative transition-transform duration-500 group-hover:-translate-y-1.5">
          <Poster p={p} sizeText={feature ? "text-[6rem]" : "text-[5rem]"} rounded="" className="shadow-[0_34px_60px_-30px_rgba(5,10,40,0.9)]" />
          <HoverCue />
        </div>
      </div>
      <h3 className={`kz-serif mt-6 leading-[1.05] text-[#f5e9cf] ${feature ? "text-[clamp(1.9rem,2.6vw,2.4rem)]" : "text-[clamp(1.5rem,2vw,1.85rem)]"}`}>
        <OpenButton p={p} />
      </h3>
      <p className={`mt-1.5 font-semibold text-[#f6b51e] ${feature ? "text-[1.05rem]" : "text-[0.95rem]"}`}>{p.role}</p>
    </div>
  );
}

/** House leadership in podium order: the Secretary in the middle, raised; Deputy Secretary and Web Admin either side. */
function LeadershipPodium({ people }: { people: Person[] }) {
  const has = (p: Person, w: string) => p.role.toLowerCase().replace(/secratary/g, "secretary").includes(w);
  const secretary = people.find((p) => has(p, "secretary") && !has(p, "deputy"));
  const deputy = people.find((p) => has(p, "deputy"));
  const web = people.find((p) => has(p, "web"));
  const rest = people.filter((p) => p !== secretary && p !== deputy && p !== web);
  return (
    <>
      <ul className="grid grid-cols-1 items-start gap-x-8 gap-y-12 pt-8 md:grid-cols-3">
        {secretary && (
          <li className="md:order-2">
            <LeadCard p={secretary} feature />
          </li>
        )}
        {deputy && (
          <li className="md:order-1 md:mt-24">
            <LeadCard p={deputy} />
          </li>
        )}
        {web && (
          <li className="md:order-3 md:mt-24">
            <LeadCard p={web} />
          </li>
        )}
      </ul>
      {rest.length > 0 && (
        <ul className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 min-[520px]:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <li key={p.id}>
              <LeadCard p={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * Lower council: a postcard from their city. The portrait with a perforated
 * stamp edge, the city's poster as a round postmark on its corner.
 */
function RegionCard({ p }: { p: Person }) {
  const region = p.region;
  const theme = region ? REGION_THEMES[region] : null;
  const city = region ?? p.role.replace(/^rc\s+/i, "");
  return (
    <li className="group relative flex cursor-pointer flex-col bg-[#fffaf0] p-3 shadow-[0_14px_28px_-18px_rgba(28,19,12,0.55)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_26px_40px_-22px_rgba(28,19,12,0.6)]">
      <div className="relative">
        <div className="kz-stamp" style={{ ["--stamp-bg" as string]: theme?.sky ?? "#f6b51e" } as CSSProperties}>
          <div className="relative overflow-hidden">
            <Poster p={p} sizeText="text-[5rem]" rounded="" className="transition-transform duration-700 group-hover:scale-[1.03]" />
            <HoverCue />
          </div>
        </div>
        {region && (
          <span
            className="absolute -bottom-10 right-2 h-[5.25rem] w-[5.25rem] overflow-hidden rounded-full border-[5px] border-[#fffaf0] shadow-[0_10px_20px_-10px_rgba(28,19,12,0.7)] transition-transform duration-500 group-hover:rotate-[-8deg] sm:h-24 sm:w-24"
            style={{ background: theme?.sky }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={regionImage(region, 640)} alt="" loading="lazy" className="h-full w-full scale-[1.35] object-cover" style={{ objectPosition: theme?.focus }} />
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-4">
        <h3 className="kz-serif pr-20 text-[1.45rem] leading-tight">
          <OpenButton p={p} />
        </h3>
        <p className="mt-1 pr-20 text-[0.92rem] font-semibold text-[#c8102e]">Regional coordinator, {city}</p>
        {theme && <p className="mt-auto pt-2 text-[0.82rem] text-[#5e4a35]/80">{theme.landmark}</p>}
      </div>
    </li>
  );
}

/** A community head: printed in their community's colours, over its drawing, its patch on the photo. */
function HeadCard({ p }: { p: Person }) {
  const c = p.community;
  const bg = c?.bg ?? "#1c130c";
  const ink = c?.ink ?? "#f5e9cf";
  return (
    <li
      className="group relative flex cursor-pointer flex-col overflow-hidden p-3 transition-transform duration-300 hover:-translate-y-1 sm:p-4"
      style={{ background: bg, color: ink } as CSSProperties}
    >
      {c && <CommunityMotif slug={c.slug} className="opacity-[0.14]" />}
      <div className="relative">
        <div className="relative overflow-hidden">
          <Poster p={p} rounded="" className="transition-transform duration-700 group-hover:scale-[1.03]" />
          <HoverCue />
        </div>
        {c && <CommunityPatch c={c} size={52} className="absolute -bottom-4 -right-2 ring-4 ring-[#fffaf0]" />}
      </div>
      <h3 className="kz-serif relative mt-5 text-[1.25rem] leading-tight sm:text-[1.4rem]">
        <OpenButton p={p} />
      </h3>
      <p className="relative mt-1 text-[0.88rem] font-semibold opacity-90">{c ? `Head of ${c.name}` : p.role}</p>
    </li>
  );
}

/** A team member: a small portrait printed on the team's colour. */
function TeamCard({ p, inks }: { p: Person; inks: (typeof TEAM_INKS)[number] }) {
  return (
    <li
      className="kz-halftone group relative flex cursor-pointer flex-col p-2.5 transition-transform duration-300 hover:-translate-y-1 sm:p-3"
      style={{ background: inks.bg, color: inks.ink, ["--dot" as string]: "rgba(0,0,0,0.12)" } as CSSProperties}
    >
      <div className="relative overflow-hidden">
        <Poster p={p} rounded="" className="transition-transform duration-700 group-hover:scale-[1.03]" />
        <HoverCue />
      </div>
      <h3 className="kz-serif mt-3 text-[1.08rem] leading-tight sm:text-[1.2rem]">
        <OpenButton p={p} />
      </h3>
      <p className="mt-0.5 truncate text-[0.85rem] font-semibold" style={{ color: inks.label }}>
        {p.role}
      </p>
    </li>
  );
}

/** Chapter opener: a numeral on a small sunburst, the title off-register. */
function ChapterHead({ n, id, title, line, dark = false }: { n: number; id: string; title: string; line?: string; dark?: boolean }) {
  return (
    <header className="mb-10 flex items-center gap-5 md:mb-12">
      <span className="relative grid h-16 w-16 shrink-0 place-items-center md:h-20 md:w-20">
        <Burst className="absolute inset-0 h-full w-full" rays={20} />
        <span className="kz-sign relative grid h-9 w-9 place-items-center rounded-full bg-[#1c130c] text-[1.1rem] text-[#f6b51e] md:h-11 md:w-11">{n}</span>
      </span>
      <div>
        <ChapterTitle as="h2" offset={dark ? "#e2387a" : "rgba(200,16,46,0.28)"} className={`text-[clamp(1.9rem,3.6vw,3rem)] ${dark ? "text-[#f6b51e]" : ""}`}>
          <span id={`${id}-title`}>{title}</span>
        </ChapterTitle>
        {line && <p className={`mt-1.5 text-[1rem] ${dark ? "text-[#f5e9cf]/75" : "text-[#5e4a35]"}`}>{line}</p>}
      </div>
    </header>
  );
}

export default function CouncilPage() {
  const [rows, setRows] = useState<CouncilRow[]>(() => getCachedCouncil() || []);
  const [loading, setLoading] = useState(rows.length === 0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchCouncil()
      .then((r) => alive && setRows(r))
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const years = useMemo(() => tenures(rows), [rows]);
  const people = useMemo(() => toPeople(rows), [rows]);
  const [picked, setPicked] = useState<string | null>(null);
  const edition = picked ?? years[0] ?? "";
  // A year's council; someone with no poster this year shows their latest earlier one.
  const council = useMemo(
    () =>
      people
        .filter((p) => p.tenure === edition)
        .map((p) => (p.image ? p : { ...p, image: people.filter((q) => q.name === p.name && q.image).sort((a, b) => b.tenure.localeCompare(a.tenure))[0]?.image ?? "" })),
    [people, edition]
  );

  const byTier = useMemo(() => {
    const m: Record<Tier, Person[]> = { leadership: [], rc: [], heads: [], teams: [] };
    for (const p of council) m[p.tier].push(p);
    return m;
  }, [council]);

  const teams = useMemo(() => {
    const names = [...TEAM_ORDER, ...Array.from(new Set(byTier.teams.map((p) => p.team))).filter((t) => !TEAM_ORDER.includes(t))];
    return names.map((t) => ({ name: t, people: byTier.teams.filter((p) => p.team === t) })).filter((t) => t.people.length);
  }, [byTier.teams]);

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
          aside={
            years.length ? (
              // Every council year as a postage stamp; the one on show is inked in marigold.
              <div role="group" aria-label="Council year" className="flex flex-wrap gap-4 md:justify-end">
                {years.map((y, i) => {
                  const open = y === edition;
                  const count = people.filter((p) => p.tenure === y).length;
                  return (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setPicked(y)}
                      aria-pressed={open}
                      aria-label={`Council ${tenureLabel(y)}, ${count} people`}
                      className="kz-focus kz-stamp block w-[10.5rem] text-left transition-transform duration-300 hover:-translate-y-1 hover:rotate-0"
                      style={{ ["--stamp-bg" as string]: open ? "#f6b51e" : "#fffaf0", rotate: open ? "0deg" : `${i % 2 ? 2 : -2}deg` } as CSSProperties}
                    >
                      <span
                        className="kz-halftone relative block overflow-hidden px-3 pb-3 pt-2.5 text-[#f5e9cf]"
                        style={{ background: open ? "#c8102e" : "#0f5e48", ["--dot" as string]: "rgba(0,0,0,0.2)" } as CSSProperties}
                      >
                        {/* a woven border, like the hem of a gamosa */}
                        <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(90deg,#f6b51e_0_6px,transparent_6px_10px,#f5e9cf_10px_12px,transparent_12px_16px)] opacity-90" />
                        <span className="kz-display mt-2 block whitespace-nowrap text-[1.6rem] leading-none">{tenureLabel(y)}</span>
                        <span className="mt-2 block text-[0.78rem] font-semibold opacity-90">Council</span>
                      </span>
                      <span className="mt-2 block text-[0.78rem] font-semibold text-[#1c130c]">
                        {count} people{open ? " · on show" : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : undefined
          }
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
