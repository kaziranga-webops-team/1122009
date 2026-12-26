import type { CouncilRow, MeetupRow } from "@/lib/content/api";
import { meetupHosts, parseMeetupDate, placeKey } from "@/lib/meetups/meetups";
import { toRegion, type Region } from "@/lib/portal/regions";
import { regionFromRole, tenureOf, tenures } from "@/lib/council/council";
import type { RcEntry } from "./types";

export const tidy = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
/** The same key lib/meetups gives a map pin, so a ticket can find its pin. */
export const meetupKey = (m: MeetupRow) => `${tidy(m.Date)}|${tidy(m.Venue)}`;

export const regionOf = (m: MeetupRow): Region => toRegion(m.Region) || "Other";
export const regionName = (r: Region) => (r === "Other" ? "Elsewhere" : r);
export const regionSlug = (r: Region) => `region-${r.toLowerCase()}`;

/** "Ranjana & Yashik", "A, B & C". */
export function joinNames(names: string[] = []): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

/**
 * Each region's RCs from the newest council that has one for it. A new
 * council often names its RCs late; until then the last ones are shown with
 * their year, which beats a board of "to be announced".
 *
 * With a `tenure`, only that council's RCs: its meetups are theirs.
 */
export function rcsFor(rows: CouncilRow[], tenure: string | null = null): Partial<Record<Region, RcEntry>> {
  const current = tenures(rows)[0] ?? null;
  const best = new Map<Region, { tenure: string; names: string[] }>();
  for (const row of rows) {
    const region = regionFromRole(row.Role || "");
    const name = (row.Name || "").trim();
    if (!region || !name) continue;
    const t = tenureOf(row);
    if (tenure && t !== tenure) continue;
    const hit = best.get(region);
    if (!hit || t > hit.tenure) best.set(region, { tenure: t, names: [name] });
    else if (t === hit.tenure && !hit.names.includes(name)) hit.names.push(name);
  }
  const out: Partial<Record<Region, RcEntry>> = {};
  for (const [region, v] of best) out[region] = { names: v.names, tenure: tenure || v.tenure === current ? null : v.tenure };
  return out;
}

/** Newest first, with undated ones at the bottom of the pile. */
export const byDate = (a: MeetupRow, b: MeetupRow) => (parseMeetupDate(b.Date)?.getTime() ?? -Infinity) - (parseMeetupDate(a.Date)?.getTime() ?? -Infinity);

/** Distinct cities, busiest first, spelled as the sheet first spells them. */
export function citiesOf(list: MeetupRow[]): string[] {
  const seen = new Map<string, { name: string; n: number }>();
  for (const m of list) {
    const name = tidy(m.City);
    if (!name) continue;
    const k = placeKey(name);
    const hit = seen.get(k);
    if (hit) hit.n++;
    else seen.set(k, { name, n: 1 });
  }
  return [...seen.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).map((c) => c.name);
}

export function matches(m: MeetupRow, q: string) {
  if (!q) return true;
  const hay = [m.Venue, m.City, m.District, m.State, m.Region, m.Date, ...meetupHosts(m)].join(" ").toLowerCase();
  return q
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}
