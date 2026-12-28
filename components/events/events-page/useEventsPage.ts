"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchEvents, getCachedEvents, type EventRow } from "@/lib/content/api";
import { communityBySlug } from "@/lib/communities/communities";
import { byWebsiteOrder, isSoon, seriesLabel, toEvents, toTime, type EventItem } from "@/lib/events/events";
import type { Tab } from "@/components/events/events-page/types";
import { inTab, newestFirst, organiserKey } from "@/components/events/events-page/utils";

/** The events feed, the open tab, community filter and search, and the sections they leave on show. */
export function useEventsPage(initial: EventRow[] = []) {
  const [events, setEvents] = useState<EventItem[]>(() => toEvents(getCachedEvents() || []));
  const [loading, setLoading] = useState(() => !getCachedEvents());
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [onlyCommunity, setOnlyCommunity] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<EventItem | null>(null);
  const close = useCallback(() => setSelected(null), []);

  useEffect(() => {
    let alive = true;
    // The rows that came with the page show first; the ones fetched after only if they differ.
    const shown = getCachedEvents() || initial;
    if (shown.length) {
      setEvents(toEvents(shown));
      setLoading(false);
    }
    fetchEvents()
      .then((rows) => alive && JSON.stringify(rows) !== JSON.stringify(shown) && setEvents(toEvents(rows)))
      .catch((err) => alive && !shown.length && setError(err instanceof Error ? err.message : "Couldn't load events. Refresh to try again."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // Once: `initial` is what this page load brought.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    return { all: events.length, "guest-sessions": n("guest-sessions"), "curiosity-hour": n("curiosity-hour"), aarohan: n("aarohan"), communities: n("communities") };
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
    // All events mixes every kind, so it goes by date (what is next, soonest first; then the newest past
    // ones): the order arranged in the portal only means something within one kind.
    const byDate = (a: EventItem, b: EventItem) => (rank(a) === 2 ? newestFirst(a, b) : (toTime(a.date) || Infinity) - (toTime(b.date) || Infinity) || 0);
    const within = tab === "all" ? byDate : byWebsiteOrder;
    return list.length ? [{ key: tab, label: "", items: list.sort((a, b) => rank(a) - rank(b) || within(a, b)) }] : [];
  }, [events, tab, onlyCommunity, query]);

  return { events, loading, error, tab, setTab, onlyCommunity, setOnlyCommunity, query, setQuery, selected, setSelected, close, soon, counts, sections };
}
