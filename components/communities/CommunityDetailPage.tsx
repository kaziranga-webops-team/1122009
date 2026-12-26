"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, CalendarDays, UserRound } from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import CommunityPatch from "@/components/communities/CommunityPatch";
import JoinCommunity from "@/components/communities/join-community/JoinCommunity";
import { EventCard } from "@/components/events/events-page/EventCard";
import { EventModal } from "@/components/events/events-page/EventModal";
import { fetchCouncil, fetchEvents, getCachedEvents, toDirectImageUrl, type CouncilRow, type EventRow } from "@/lib/content/api";
import { communityFromRole, currentCouncil, personSlug, tierOf } from "@/lib/council/council";
import CommunityMotif from "@/components/communities/CommunityMotif";
import { COMMUNITIES, communityBySlug, GROUPS, INK } from "@/lib/communities/communities";
import { byWebsiteOrder, isSoon, toEvents, type EventItem } from "@/lib/events/events";
import { loadFeed } from "@/lib/core/feeds";
import { contrastCta } from "@/lib/core/contrastCta";
import { withPage, type CommunityPage, type ShownCommunity } from "@/lib/portal/communityPages";

const SOFT = [0.22, 1, 0.36, 1] as const;

/** The head's card: photo (or initials on the community's colour), name and a note. */
function HeadCard({ c }: { c: ShownCommunity }) {
  const [broken, setBroken] = useState(false);
  const initials = (c.headName || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <article className="relative grid overflow-hidden border border-[#1c130c]/[0.08] bg-[#fffdf8] shadow-[0_6px_18px_-12px_rgba(28,19,12,0.35)] sm:grid-cols-[11rem_minmax(0,1fr)]">
      {/* the community's colour as the photo's ground */}
      <div className="relative flex items-center justify-center p-6 sm:p-5" style={{ background: c.bg, color: c.ink }}>
        <span aria-hidden="true" className="absolute inset-[8px] rounded-[8px] border-[1.5px] border-dashed border-current opacity-35" />
        <span className="relative grid h-28 w-28 place-items-center overflow-hidden rounded-full border-4 border-[#fffdf8] bg-[#fffdf8]/15 shadow-[0_10px_24px_-12px_rgba(0,0,0,0.6)]">
          {c.headPhoto && !broken ? (
            // a link pasted by the head, from any host: no optimiser
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.headPhoto} alt={c.headName ? `${c.headName}` : ""} className="h-full w-full object-cover" onError={() => setBroken(true)} />
          ) : initials ? (
            <span className="kz-serif text-[2.4rem] leading-none">{initials}</span>
          ) : (
            <UserRound size={44} strokeWidth={1.5} aria-hidden="true" />
          )}
        </span>
      </div>
      <div className="flex flex-col justify-center p-6">
        <h3 className="kz-serif text-[1.75rem] leading-tight text-[#1c130c]">{c.headName || "To be announced"}</h3>
        <p className="mt-0.5 text-[0.95rem] font-semibold" style={{ color: c.bg === "#f6b51e" || c.bg === "#f08a24" ? "#9c5d14" : c.bg === "#1c130c" || c.bg === "#0a3b2f" ? "#c8102e" : c.bg }}>
          Community head
        </p>
        <p className="mt-2 text-[1rem] leading-relaxed text-[#4a3a29]">
          {c.headAbout ? <>&ldquo;{c.headAbout}&rdquo;</> : c.headName ? `Runs ${c.name}. Say hello at the next event.` : `${c.name}'s head will be introduced here soon.`}
        </p>
        {c.headLink && (
          <a href={c.headLink} target="_blank" rel="noopener noreferrer" className="kz-focus mt-4 inline-flex w-fit items-center gap-1.5 text-[0.92rem] font-semibold text-[#1c130c] underline underline-offset-4 hover:no-underline">
            View profile <ArrowUpRight size={15} />
          </a>
        )}
      </div>
    </article>
  );
}

/** A head as the council list has them: photo, name, role and line, over the community's drawing. */
function CouncilHeadCard({ c, h }: { c: ShownCommunity; h: CouncilRow }) {
  const [broken, setBroken] = useState(false);
  const name = String(h.Name || "").trim();
  const image = toDirectImageUrl(String(h["Image URL"] || ""), 600);
  return (
    <li className="relative overflow-hidden p-4 sm:p-5" style={{ background: c.bg, color: c.ink }}>
      <CommunityMotif slug={c.slug} className="opacity-[0.14]" />
      <div className="relative flex items-center gap-4">
        <span className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full bg-[#fffdf8]/20 shadow-[0_0_0_3px_currentColor]">
          {image && !broken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={name} className="h-full w-full object-cover" onError={() => setBroken(true)} />
          ) : (
            <span className="kz-serif text-[2.2rem]">{name.charAt(0)}</span>
          )}
        </span>
        <div className="min-w-0">
          <h3 className="kz-serif text-[1.5rem] leading-tight">{name}</h3>
          <p className="mt-0.5 text-[0.92rem] font-semibold opacity-90">{String(h.Role || "").trim() || "Community head"}</p>
          <Link href={`/council?person=${personSlug(name)}`} className="kz-focus mt-1 inline-flex min-h-11 items-center text-[0.9rem] font-semibold underline decoration-2 underline-offset-4 hover:no-underline">
            View profile
          </Link>
        </div>
      </div>
      {String(h.Tagline || "").trim() && <p className="relative mt-3 text-[0.98rem] leading-relaxed opacity-95">&ldquo;{String(h.Tagline).trim()}&rdquo;</p>}
    </li>
  );
}

/** A head from the portal roles: photo, name and their profile line, over the community's drawing. */
function PortalHeadCard({ c, h }: { c: ShownCommunity; h: { name: string; photo?: string; line?: string } }) {
  const [broken, setBroken] = useState(false);
  return (
    <li className="relative overflow-hidden p-4 sm:p-5" style={{ background: c.bg, color: c.ink }}>
      <CommunityMotif slug={c.slug} className="opacity-[0.14]" />
      <div className="relative flex items-center gap-4">
        <span className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full bg-[#fffdf8]/20 shadow-[0_0_0_3px_currentColor]">
          {h.photo && !broken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={h.photo} alt={h.name} referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={() => setBroken(true)} />
          ) : (
            <span className="kz-serif text-[2.2rem]">{h.name.charAt(0)}</span>
          )}
        </span>
        <div className="min-w-0">
          <h3 className="kz-serif text-[1.5rem] leading-tight">{h.name}</h3>
          <p className="mt-0.5 text-[0.92rem] font-semibold opacity-90">Head of {c.name}</p>
          {h.line && <p className="mt-1 text-[0.92rem] opacity-90">{h.line}</p>}
        </div>
      </div>
    </li>
  );
}

function EventGrid({ items, onOpen }: { items: EventItem[]; onOpen: (e: EventItem) => void }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((e, i) => (
        <EventCard key={`${e.id}-${e.title}`} event={e} index={i} onOpen={onOpen} />
      ))}
    </div>
  );
}

export default function CommunityDetailPage({ slug }: { slug: string }) {
  const reduce = useReducedMotion();
  const base = communityBySlug(slug)!;
  const [page, setPage] = useState<CommunityPage | undefined>();
  const [rows, setRows] = useState<EventRow[]>(() => getCachedEvents() || []);
  const [sheetRows, setSheetRows] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(() => !getCachedEvents());
  const [selected, setSelected] = useState<EventItem | null>(null);
  // Its heads, straight from the current council list (a community can have several).
  const [heads, setHeads] = useState<CouncilRow[]>([]);
  useEffect(() => {
    fetchCouncil()
      .then((rows) =>
        setHeads(currentCouncil(rows).filter((r) => tierOf(r) === "heads" && communityFromRole(String(r.Role || ""), String(r["Council Type"] || ""))?.slug === slug))
      )
      .catch(() => {});
  }, [slug]);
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
          <div className="mx-auto max-w-[90rem] px-5 pb-12 pt-6 sm:px-8 md:px-12 md:pb-16 md:pt-8">
            <Link href="/communities" className="kz-focus inline-flex min-h-11 items-center gap-2 text-[0.95rem] font-semibold opacity-85 transition-opacity hover:opacity-100">
              <ArrowLeft size={17} /> All communities
            </Link>

            <div className="mt-4 grid items-center gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
              <motion.div {...lift(0)} className="justify-self-start">
                <CommunityPatch c={c} size={168} className="!h-[clamp(7.5rem,22vw,10.5rem)] !w-[clamp(7.5rem,22vw,10.5rem)]" />
              </motion.div>
              <div className="min-w-0">
                <motion.h1 {...lift(0.05)} className="kz-display text-[clamp(2.6rem,7vw,5.6rem)]">
                  {c.name}
                </motion.h1>
                <motion.p {...lift(0.08)} className="mt-2 text-[1.05rem] font-semibold opacity-90">
                  {c.focus}
                  {group && <span className="font-normal opacity-80"> · {group}</span>}
                </motion.p>
                <motion.p {...lift(0.12)} className="kz-lead mt-3 max-w-2xl opacity-90">
                  {c.line}
                </motion.p>

                <motion.div {...lift(0.16)} className="mt-7 flex flex-wrap items-center gap-3">
                  <Suspense fallback={<span className="kz-btn opacity-70" style={{ background: cta.bg, color: cta.ink }}>Join community</span>}>
                    <JoinCommunity c={c} tone={cta} />
                  </Suspense>
                  {c.instagramUrl && (
                    <a href={c.instagramUrl} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--outline">
                      <FaInstagram size={16} aria-hidden="true" /> Instagram
                    </a>
                  )}
                  {c.joinUrl && (
                    <a href={c.joinUrl} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--outline" title="For members whose request was accepted">
                      <FaWhatsapp size={16} aria-hidden="true" /> Group
                    </a>
                  )}
                </motion.div>

                <motion.dl {...lift(0.2)} className="mt-8 flex flex-wrap gap-x-10 gap-y-3">
                  {[
                    { n: past.length, l: past.length === 1 ? "event held" : "events held" },
                    { n: soon.length, l: "coming up" },
                  ].map((s) => (
                    <div key={s.l} className="flex items-baseline gap-2">
                      <dt className="sr-only">{s.l}</dt>
                      <dd className="kz-serif text-[2.2rem] leading-none tabular-nums">{loading ? "–" : s.n}</dd>
                      <span className="text-[0.95rem] opacity-85">{s.l}</span>
                    </div>
                  ))}
                </motion.dl>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[90rem] space-y-16 px-5 py-14 sm:px-8 md:space-y-20 md:px-12 md:py-20">
          {/* ── who runs it ── */}
          <section aria-labelledby="head-title" className="max-w-4xl">
            <h2 id="head-title" className="kz-h2 text-[clamp(1.8rem,3.4vw,2.6rem)]">
              Who runs it
            </h2>
            <div className="mt-6">
              {heads.length > 0 ? (
                <ul className={`grid gap-4 ${heads.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {heads.map((h) => (
                    <CouncilHeadCard key={String(h.Name)} c={c} h={h} />
                  ))}
                </ul>
              ) : c.heads?.length ? (
                <ul className={`grid gap-4 ${c.heads.length > 1 ? "sm:grid-cols-2" : ""}`}>
                  {c.heads.map((h) => (
                    <PortalHeadCard key={h.name} c={c} h={h} />
                  ))}
                </ul>
              ) : (
                <HeadCard c={c} />
              )}
            </div>
          </section>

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
