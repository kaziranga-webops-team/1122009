"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import { AlertTriangle, ArrowRight, ArrowUpRight, CalendarDays, Mic, Play, Search, Trophy, X } from "lucide-react";
import KzHeader from "@/components/kz/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import { DateStamp, TicketCard, type TicketStock } from "@/components/kz/TicketCard";
import PageHero, { Segmented } from "@/components/kz/PageHero";
import CommunityPatch from "@/components/communities/CommunityPatch";
import { fetchEvents, getCachedEvents } from "@/lib/api";
import { communityBySlug } from "@/lib/communities";
import { byWebsiteOrder, formatDate, hasResults, isSoon, parseDate, primaryAction, seriesLabel, toEvents, toTime, type EventItem } from "@/lib/events";

type Tab = "guest-sessions" | "curiosity-hour" | "aarohan" | "communities";

const SOFT = [0.22, 1, 0.36, 1] as const;

const inTab = (e: EventItem, t: Tab) =>
  (t === "aarohan" && e.category.startsWith("arohan")) || (t === "communities" && e.category === "community") || e.category === t;

/** Who an event belongs to: a community slug, or the raw organiser name. */
const organiserKey = (e: EventItem) => e.community?.slug ?? e.organiser ?? "";

/* ═══ Event card ═══════════════════════════════════════════════════ */

const stockFor = (e: EventItem): TicketStock =>
  e.category === "guest-sessions" ? "marigold" : e.category === "curiosity-hour" ? "pink" : e.category === "community" ? "mint" : "sky";

function EventCard({ event, index, onOpen }: { event: EventItem; index: number; onOpen: (e: EventItem) => void }) {
  const reduce = useReducedMotion();
  const [broken, setBroken] = useState(false);
  const d = parseDate(event.date);
  const c = event.community;

  return (
    <motion.article
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
      transition={{ duration: 0.5, delay: Math.min(index, 10) * 0.035, ease: SOFT }}
      className="h-full"
    >
      <TicketCard
        stock={stockFor(event)}
        poster={
          <div className="relative aspect-[16/9]" style={{ background: c?.bg ?? "#ebd9b2" }}>
            {event.imageUrl && !broken ? (
              <Image
                src={event.imageUrl}
                alt=""
                fill
                sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw"
                className="object-cover"
                unoptimized
                onError={() => setBroken(true)}
              />
            ) : c ? (
              <span className="grid h-full w-full place-items-center">
                <CommunityPatch c={c} size={76} />
              </span>
            ) : (
              <span className="grid h-full w-full place-items-center">
                <CalendarDays size={36} className="text-[#0f5e48]/45" />
              </span>
            )}
            {event.status === "live-now" && (
              <span className="absolute right-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-[#c8102e] px-2.5 py-1 text-[0.8rem] font-semibold text-white">
                <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> Live now
              </span>
            )}
            {hasResults(event) && (
              <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-[#1c130c] px-2.5 py-1 text-[0.8rem] font-semibold text-[#f6b51e]">
                <Trophy size={13} /> Results
              </span>
            )}
          </div>
        }
      >
        <div className="flex items-start justify-between gap-3">
          <span className="text-[0.88rem] font-semibold text-[#1c130c]/75">{seriesLabel(event)}</span>
          <DateStamp date={d} className="shrink-0" />
        </div>
        <h3 className="kz-serif mt-2 line-clamp-2 text-[1.25rem] leading-snug text-[#1c130c]">
          {/* the whole ticket opens the details; this is its one real control */}
          <button type="button" onClick={() => onOpen(event)} className="kz-focus text-left after:absolute after:inset-0">
            {event.title}
          </button>
        </h3>
        {event.speaker && (
          <p className="mt-1 flex items-center gap-1.5 truncate text-[0.9rem] text-[#1c130c]/75">
            <Mic size={14} className="shrink-0" /> <span className="truncate">{event.speaker}</span>
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          {isSoon(event) ? (
            event.meetLink ? (
              <a
                href={event.meetLink}
                target="_blank"
                rel="noopener noreferrer"
                className="kz-focus relative z-10 inline-flex h-10 items-center gap-2 rounded-full bg-[#c8102e] px-4 text-[0.92rem] font-semibold text-white transition-transform duration-300 hover:-translate-y-0.5"
              >
                {event.status === "live-now" ? "Join live" : "Join session"} <ArrowUpRight size={15} />
              </a>
            ) : (
              <span />
            )
          ) : event.youtubeLink ? (
            <a
              href={event.youtubeLink}
              target="_blank"
              rel="noopener noreferrer"
              className="kz-focus relative z-10 inline-flex h-10 items-center gap-2 rounded-full bg-[#c8102e] pl-1.5 pr-4 text-[0.92rem] font-semibold text-white transition-transform duration-300 hover:-translate-y-0.5"
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20">
                <Play size={13} fill="currentColor" className="translate-x-px" />
              </span>
              Watch
            </a>
          ) : (
            <span className="text-[0.88rem] text-[#1c130c]/60">{event.status === "past-unrecorded" ? "Not recorded" : "Recording soon"}</span>
          )}
          <span className="grid h-9 w-9 place-items-center rounded-full border border-[#1c130c]/20 bg-[#fffaf0]/70 text-[#1c130c] transition-colors duration-300 group-hover:border-[#1c130c] group-hover:bg-[#1c130c] group-hover:text-[#f6b51e]">
            <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:rotate-45" />
          </span>
        </div>
      </TicketCard>
    </motion.article>
  );
}

/* ═══ Detail sheet ═════════════════════════════════════════════════ */

function Results({ event }: { event: EventItem }) {
  const rows = [
    { medal: "🥇", role: "Winner", name: event.winner },
    { medal: "🥈", role: "1st runner-up", name: event.runnerUp1 },
    { medal: "🥉", role: "2nd runner-up", name: event.runnerUp2 },
    { medal: "🎖️", role: "Honourable mentions", name: event.honourableMentions },
  ].filter((r) => r.name);
  if (!rows.length) return null;
  return (
    <div className="kz-halftone mt-6 border-2 border-[#1c130c] bg-[#f6b51e] p-5" style={{ ["--dot" as string]: "rgba(120,60,0,0.2)" }}>
      <p className="kz-label flex items-center gap-2 text-[#1c130c]">
        <Trophy size={14} /> Results
      </p>
      <ul className="mt-3 space-y-2.5">
        {rows.map((r) => (
          <li key={r.role} className="flex items-start gap-3">
            <span className="text-xl leading-none">{r.medal}</span>
            <span>
              <span className="kz-label block text-[0.62rem] text-[#7a3d06]">{r.role}</span>
              <span className="font-semibold text-[#1c130c]">{r.name}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EventModal({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const lenis = useLenis();
  const action = primaryAction(event);
  const c = event.community;

  useEffect(() => {
    lenis?.stop();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lenis, onClose]);

  return (
    <motion.div
      className="kz-font fixed inset-0 z-[70] flex items-end justify-center bg-[#1c130c]/55 backdrop-blur-sm sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      data-lenis-prevent
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={event.title}
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.45, ease: SOFT }}
        onClick={(e) => e.stopPropagation()}
        className="kz-folio relative grid max-h-[92svh] w-full max-w-5xl overflow-y-auto bg-[#f5e9cf] text-[#1c130c] md:grid-cols-[1.05fr_1fr] md:overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="kz-focus absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center bg-[#1c130c] text-[#f6b51e] transition-transform duration-300 hover:rotate-90"
        >
          <X size={20} />
        </button>

        <div className="relative min-h-[14rem] md:min-h-full" style={{ background: c?.bg ?? "#ebd9b2" }}>
          {event.imageUrl ? (
            <Image src={event.imageUrl} alt="" fill sizes="(max-width: 768px) 100vw, 520px" className="object-cover" unoptimized />
          ) : c ? (
            <span className="grid h-full min-h-[14rem] w-full place-items-center">
              <CommunityPatch c={c} size={120} />
            </span>
          ) : (
            <span className="grid h-full w-full place-items-center">
              <CalendarDays size={56} className="text-[#0f5e48]/40" />
            </span>
          )}
        </div>

        <div className="p-6 sm:p-8 md:max-h-[86svh] md:overflow-y-auto">
          <p className="kz-sign pr-12 text-[0.74rem] uppercase tracking-[0.14em] text-[#c8102e]">
            {seriesLabel(event)}
            {event.date && <span className="text-[#5e4a35]"> · {formatDate(event.date)}</span>}
          </p>
          <h2 className="kz-h2 kz-offset mt-3 text-[clamp(1.6rem,3vw,2.3rem)]" style={{ ["--offset" as string]: "rgba(200,16,46,0.28)" }}>{event.title}</h2>
          {event.speaker && (
            <p className="mt-4 inline-flex items-center gap-2 border-2 border-[#1c130c] px-3.5 py-2 text-[0.88rem] font-semibold text-[#1c130c]">
              <Mic size={14} className="text-[#c8102e]" /> {event.speaker}
            </p>
          )}
          <Results event={event} />
          {event.description && <p className="kz-body mt-5 whitespace-pre-line text-[#4a3a29]">{event.description}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            {action && (
              <a
                href={action.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`kz-btn ${action.kind === "join" ? "kz-btn--forest" : "kz-btn--red"}`}
              >
                {action.kind === "watch" && <Play size={15} fill="currentColor" />}
                {action.label}
              </a>
            )}
            {c && (
              <Link href="/communities" className="kz-btn kz-btn--outline">
                More from {c.name} <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Newest first; events without a date go to the end. */
const newestFirst = (a: EventItem, b: EventItem) => (toTime(b.date) || -Infinity) - (toTime(a.date) || -Infinity);

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>(() => toEvents(getCachedEvents() || []));
  const [loading, setLoading] = useState(() => !getCachedEvents());
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("guest-sessions");
  const [onlyCommunity, setOnlyCommunity] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<EventItem | null>(null);
  const close = useCallback(() => setSelected(null), []);

  useEffect(() => {
    let alive = true;
    fetchEvents()
      .then((rows) => alive && setEvents(toEvents(rows)))
      .catch((err) => alive && setError(err instanceof Error ? err.message : "Couldn't load events. Refresh to try again."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // /events?community=binary-minds opens straight onto that community's events
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("community");
    if (slug && communityBySlug(slug)) {
      setTab("communities");
      setOnlyCommunity(slug);
    }
  }, []);

  const soon = useMemo(
    () => events.filter(isSoon).sort((a, b) => (a.status === "live-now" ? -1 : 0) - (b.status === "live-now" ? -1 : 0) || byWebsiteOrder(a, b)),
    [events],
  );

  const counts = useMemo(() => {
    const n = (t: Tab) => events.filter((e) => inTab(e, t)).length;
    return { guest: n("guest-sessions"), curiosity: n("curiosity-hour"), aarohan: n("aarohan"), communities: n("communities") };
  }, [events]);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      // a search looks across every tab, and shows one list of matches
      const hits = events.filter((e) => [e.title, e.speaker, e.description, seriesLabel(e)].some((s) => s?.toLowerCase().includes(q)));
      return hits.length ? [{ key: "search", label: `${hits.length} ${hits.length === 1 ? "match" : "matches"}`, items: hits.sort(newestFirst) }] : [];
    }
    let list = events.filter((e) => inTab(e, tab));
    if (tab === "communities" && onlyCommunity) list = list.filter((e) => organiserKey(e) === onlyCommunity);
    const rank = (e: EventItem) => (e.status === "live-now" ? 0 : isSoon(e) ? 1 : 2);
    return list.length ? [{ key: tab, label: "", items: list.sort((a, b) => rank(a) - rank(b) || byWebsiteOrder(a, b)) }] : [];
  }, [events, tab, onlyCommunity, query]);

  const shownCount = sections.reduce((n, s) => n + s.items.length, 0);
  const focused = onlyCommunity ? communityBySlug(onlyCommunity) : undefined;
  let tile = 0;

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
                      {s.items.map((e) => (
                        <EventCard key={e.id} event={e} index={tile++} onOpen={setSelected} />
                      ))}
                    </AnimatePresence>
                  </motion.div>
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
