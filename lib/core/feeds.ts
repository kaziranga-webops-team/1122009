"use client";

import { useEffect, useState } from "react";
import { fetchCouncil, fetchEvents, fetchMeetups } from "@/lib/content/api";

/**
 * The site's public data feeds (/api/…), fetched once per visit and shared by
 * every page that asks. Going back to a page shows its content at once
 * instead of fetching it again, and a page can render what is already here on
 * its very first frame.
 */
const promises = new Map<string, Promise<unknown>>();
const values = new Map<string, unknown>();

/** The feed's data, from this visit's copy when there is one; null if it could not be had. */
export function loadFeed<T>(path: string): Promise<T | null> {
  let p = promises.get(path) as Promise<T | null> | undefined;
  if (!p) {
    p = fetch(path)
      .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
      .then((v) => {
        if (v === null) promises.delete(path);
        else values.set(path, v);
        return v;
      })
      .catch(() => {
        promises.delete(path);
        return null;
      });
    promises.set(path, p);
  }
  return p;
}

/** What is already loaded for a feed, without asking for it. */
export function peekFeed<T>(path: string): T | undefined {
  return values.get(path) as T | undefined;
}

/** A feed as component state: what is already here first, then the loaded copy. */
export function useFeed<T>(path: string): T | undefined {
  const [value, setValue] = useState<T | undefined>(() => peekFeed<T>(path));
  useEffect(() => {
    let alive = true;
    void loadFeed<T>(path).then((v) => {
      if (alive && v !== null) setValue(v);
    });
    return () => {
      alive = false;
    };
  }, [path]);
  return value;
}

/** The feeds behind the navbar's main pages (Study zone, IITM corner); Events, Council and Meetups are warmed below. */
const FEEDS = ["/api/academic-dates", "/api/revision-sessions", "/api/study-resources", "/api/iitm-links", "/geo/india-states.json"];

let warmed = false;

/**
 * Once a visitor has stayed on a page a few seconds, quietly fetches what the
 * main pages in the navbar show (small JSON from the CDN), so the next of
 * them opens with its content in place. Kept to those pages, and only on a
 * fast connection, so a quick visit costs no extra requests; the other pages
 * fetch their own data when opened.
 */
export function warmPublicData(): void {
  if (warmed || typeof window === "undefined") return;
  warmed = true;
  // Only on a fast connection that isn't saving data.
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || (conn?.effectiveType && conn.effectiveType !== "4g")) return;
  const run = () => {
    for (const f of [fetchEvents, fetchMeetups, fetchCouncil]) void f().catch(() => {});
    for (const path of FEEDS) void loadFeed(path);
    // Mukta's Devanagari letters (city and region names): a page that needs them would wait for the file as it opens.
    const mukta = getComputedStyle(document.documentElement).getPropertyValue("--font-mukta");
    if (mukta) void document.fonts?.load(`400 1em ${mukta}`, "\u0932").catch(() => {});
  };
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  window.setTimeout(() => (idle ? idle(run, { timeout: 4000 }) : run()), 4000);
}
