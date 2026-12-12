/**
 * ─────────────────────────────────────────────────────────────────────────────
 * The region leaderboard (the "house cup").
 *
 * Every member belongs to a region (lib/portal/regions.ts). When they take
 * part in a house event their region earns points; when they place, it earns
 * more. Nothing is stored: the board is recomputed from the events and their
 * registrations every time it is asked for (the API caches it for 5 minutes),
 * so publishing results in Admin → Events → Results is all it takes.
 *
 * HOW POINTS ARE COUNTED (values in LEADERBOARD_CONFIG below)
 *   • Participation: +1 per person with a CONFIRMED registration in an event
 *     that has happened (it has ended, is marked completed, or has results).
 *     Registrations migrated from the old portal have no status; they count.
 *     Every member of a team registers on their own, so each one counts.
 *     WAITLISTED and CANCELLED registrations count for nothing. The same
 *     person registering twice for one event counts once.
 *   • Placing: winner +10, first runner-up +7, second runner-up +5,
 *     honourable mention +3. Every member of a placed team earns it for their
 *     own region. A person earns only their best placing per event.
 *   • A person's region is the one on their registration for that event
 *     (regionSnapshot). Blank or unknown regions go to "Other".
 *   • Ties: more wins, then more participants, then alphabetical.
 *
 * HOW RESULTS ARE MATCHED TO PEOPLE
 *   Results are typed in by organisers as free text (EventItem.winner,
 *   runnerUp1, runnerUp2, honourableMentions — the last comma-separated), so
 *   each one is matched against that event's confirmed registrations,
 *   ignoring case, spacing, punctuation and anything in brackets:
 *     1. a roll number or email in the text ("Asha Rao (24F2002110)") →
 *        the registration whose email starts with it;
 *     2. a team name → every registration of that team;
 *     3. a person's name → that registration.
 *   Text naming several entries ("A & B", "A, B") is split and each part
 *   matched. Anything that matches nobody is reported in `unmatched`
 *   (event and place only, never the text) so organisers can fix it.
 *
 * This file is pure: no Firebase, no React. The API route and the mock-mode
 * client both feed it plain objects.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { REGIONS, toRegion, type Region } from '@/lib/portal/regions';

export const LEADERBOARD_CONFIG = {
  /** Points per person per event they took part in. */
  participation: 1,
  /** Points per person on a placed entry (each team member earns it). */
  placements: {
    winner: 10,
    runnerUp1: 7,
    runnerUp2: 5,
    honourable: 3,
  },
  /** How many recent events the trend history keeps. */
  historyLength: 8,
} as const;

export type Placement = keyof typeof LEADERBOARD_CONFIG.placements;

export const PLACEMENT_LABEL: Record<Placement, string> = {
  winner: 'Winner',
  runnerUp1: 'First runner-up',
  runnerUp2: 'Second runner-up',
  honourable: 'Honourable mention',
};

/** The few event fields scoring needs. */
export interface ScoringEvent {
  id: string;
  name: string;
  tenureId?: string | null;
  status?: string | null;
  startDateTime?: string | null;
  endDateTime?: string | null;
  resultsPublishedAt?: string | null;
  winner?: string | null;
  runnerUp1?: string | null;
  runnerUp2?: string | null;
  honourableMentions?: string | null;
}

/** The few registration fields scoring needs. Names and emails are only used to match results; they never leave this module. */
export interface ScoringRegistration {
  id: string;
  /** The event the registration is for (a sub-event's id when it has one). */
  eventId: string;
  userId?: string | null;
  nameSnapshot?: string | null;
  emailSnapshot?: string | null;
  regionSnapshot?: string | null;
  status?: string | null;
  teamId?: string | null;
  teamName?: string | null;
}

export interface RegionStanding {
  region: Region;
  /** 1-based position on the board. */
  rank: number;
  /** Position before the most recent counted event, for ▲/▼ movement. */
  previousRank: number | null;
  points: number;
  /** Unique people from this region who took part. */
  participants: number;
  /** Events this region had at least one participant in. */
  events: number;
  wins: { first: number; second: number; third: number; mentions: number };
  /** Cumulative points after each of the last few counted events, oldest first. */
  history: number[];
}

export interface LeaderboardData {
  tenureId: string;
  generatedAt: string;
  source: 'firestore' | 'mock' | 'empty';
  standings: RegionStanding[];
  totals: { events: number; eventsWithResults: number; participants: number; points: number };
  /** The events the history arrays line up with (public names only). */
  timeline: { id: string; name: string; date: string | null }[];
  /** Results that could not be matched to any registration. */
  unmatched: { eventId: string; eventName: string; place: Placement }[];
  config: typeof LEADERBOARD_CONFIG;
}

/* ─── matching helpers ──────────────────────────────────────────────────── */

const norm = (s: string | null | undefined) =>
  (s || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9@.]+/g, ' ')
    .trim();

/** Drops anything in brackets: "Team X (Kaziranga Alpha)" → "team x". */
const stripBrackets = (s: string) => norm(s.replace(/\([^)]*\)|\[[^\]]*\]/g, ' '));

const ROLL = /\b\d{2}f\d{5,8}\b/gi;
const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;

const keyOf = (r: ScoringRegistration) => r.userId || (r.emailSnapshot || '').toLowerCase() || r.id;

interface Person {
  key: string;
  region: Region;
}

interface EventIndex {
  people: Map<string, Person>;
  byRoll: Map<string, string>;
  byEmail: Map<string, string>;
  byName: Map<string, string[]>;
  teams: Map<string, string[]>; // team name → person keys
}

function indexEvent(regs: ScoringRegistration[]): EventIndex {
  const people = new Map<string, Person>();
  const byRoll = new Map<string, string>();
  const byEmail = new Map<string, string>();
  const byName = new Map<string, string[]>();
  const teamMembers = new Map<string, string[]>(); // teamId → keys
  const teamNames = new Map<string, string>(); // normalised name → teamId

  for (const r of regs) {
    const key = keyOf(r);
    if (!people.has(key)) {
      people.set(key, { key, region: toRegion(r.regionSnapshot) || 'Other' });
    }
    const email = (r.emailSnapshot || '').trim().toLowerCase();
    if (email) {
      byEmail.set(email, key);
      byRoll.set(email.split('@')[0], key);
    }
    for (const n of new Set([norm(r.nameSnapshot), stripBrackets(r.nameSnapshot || '')])) {
      if (!n) continue;
      const list = byName.get(n) || [];
      if (!list.includes(key)) list.push(key);
      byName.set(n, list);
    }
    if (r.teamId) {
      const list = teamMembers.get(r.teamId) || [];
      if (!list.includes(key)) list.push(key);
      teamMembers.set(r.teamId, list);
      if (r.teamName) {
        teamNames.set(norm(r.teamName), r.teamId);
        teamNames.set(stripBrackets(r.teamName), r.teamId);
      }
    }
  }

  const teams = new Map<string, string[]>();
  teamNames.forEach((teamId, name) => {
    if (name) teams.set(name, teamMembers.get(teamId) || []);
  });
  return { people, byRoll, byEmail, byName, teams };
}

/** One piece of result text → the people it names, or null. */
function matchOne(text: string, idx: EventIndex): string[] | null {
  const raw = text.trim();
  if (!raw) return null;

  const found = new Set<string>();
  for (const e of raw.match(EMAIL) || []) {
    const k = idx.byEmail.get(e.toLowerCase());
    if (k) found.add(k);
  }
  for (const roll of raw.match(ROLL) || []) {
    const k = idx.byRoll.get(roll.toLowerCase());
    if (k) found.add(k);
  }
  if (found.size) return [...found];

  for (const form of [norm(raw), stripBrackets(raw), stripBrackets(raw).replace(/^team /, '')]) {
    if (!form) continue;
    const team = idx.teams.get(form) || idx.teams.get(`team ${form}`);
    if (team?.length) return team;
    const people = idx.byName.get(form);
    if (people?.length) return people;
  }
  return null;
}

/** Result text → the people it names. Splits "A & B" / "A, B" when the whole text matches nobody. */
function matchResult(text: string, idx: EventIndex): string[] | null {
  const whole = matchOne(text, idx);
  if (whole) return whole;
  const parts = text
    .split(/;|\n|&|\+|\/|,|\band\b/i)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length <= 1) return null;
  const found = new Set<string>();
  let any = false;
  for (const p of parts) {
    const m = matchOne(p, idx);
    if (m) {
      any = true;
      m.forEach((k) => found.add(k));
    }
  }
  return any ? [...found] : null;
}

/* ─── scoring ───────────────────────────────────────────────────────────── */

const time = (iso?: string | null) => {
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(t) ? null : t;
};

const hasResults = (e: ScoringEvent) =>
  Boolean((e.winner || '').trim() || (e.runnerUp1 || '').trim() || (e.runnerUp2 || '').trim() || (e.honourableMentions || '').trim());

/** An event counts once it has happened: completed, results out, or its end has passed. Drafts never count. */
export function eventCounts(e: ScoringEvent, now: number): boolean {
  if (e.status === 'DRAFT') return false;
  if (e.status === 'COMPLETED' || e.resultsPublishedAt || hasResults(e)) return true;
  const end = time(e.endDateTime) ?? time(e.startDateTime);
  return end !== null && end < now;
}

const PLACE_ORDER: Placement[] = ['winner', 'runnerUp1', 'runnerUp2', 'honourable'];

interface Tally {
  points: number;
  people: Set<string>;
  events: Set<string>;
  wins: RegionStanding['wins'];
}

const blankTally = (): Tally => ({ points: 0, people: new Set(), events: new Set(), wins: { first: 0, second: 0, third: 0, mentions: 0 } });

function order(tallies: Map<Region, Tally>): Region[] {
  const winsScore = (t: Tally) => [t.wins.first, t.wins.second, t.wins.third, t.wins.mentions];
  return [...REGIONS].sort((a, b) => {
    const A = tallies.get(a)!;
    const B = tallies.get(b)!;
    if (B.points !== A.points) return B.points - A.points;
    const wa = winsScore(A);
    const wb = winsScore(B);
    for (let i = 0; i < wa.length; i++) if (wb[i] !== wa[i]) return wb[i] - wa[i];
    if (B.people.size !== A.people.size) return B.people.size - A.people.size;
    return a.localeCompare(b);
  });
}

/**
 * The whole board, from plain events and registrations. Pass only the
 * tenure's events (or set `tenureId` to filter by `event.tenureId`).
 */
export function buildLeaderboard(input: {
  events: ScoringEvent[];
  registrations: ScoringRegistration[];
  tenureId: string;
  /** Events without a tenureId are treated as this tenure's (legacy/mock data). */
  defaultTenureId?: string;
  source: LeaderboardData['source'];
  now?: number;
}): LeaderboardData {
  const now = input.now ?? Date.now();
  const cfg = LEADERBOARD_CONFIG;
  const fallbackTenure = input.defaultTenureId ?? input.tenureId;

  const events = input.events
    .filter((e) => input.tenureId === 'all' || (e.tenureId || fallbackTenure) === input.tenureId)
    .filter((e) => eventCounts(e, now))
    .sort((a, b) => (time(a.endDateTime) ?? time(a.startDateTime) ?? 0) - (time(b.endDateTime) ?? time(b.startDateTime) ?? 0));

  const regsByEvent = new Map<string, ScoringRegistration[]>();
  for (const r of input.registrations) {
    // Registrations migrated from the old portal carry no status: they were confirmed.
    const status = (r.status || 'CONFIRMED').trim().toUpperCase();
    if (status !== 'CONFIRMED') continue;
    const list = regsByEvent.get(r.eventId) || [];
    list.push(r);
    regsByEvent.set(r.eventId, list);
  }

  const tallies = new Map<Region, Tally>(REGIONS.map((r) => [r, blankTally()]));
  const snapshots: Map<Region, number>[] = [];
  const unmatched: LeaderboardData['unmatched'] = [];
  const everyone = new Set<string>();
  let eventsWithResults = 0;

  for (const event of events) {
    const idx = indexEvent(regsByEvent.get(event.id) || []);

    // Participation
    idx.people.forEach((p) => {
      const t = tallies.get(p.region)!;
      t.points += cfg.participation;
      t.people.add(p.key);
      t.events.add(event.id);
      everyone.add(p.key);
    });

    // Placings: each person keeps only their best one in this event.
    const best = new Map<string, Placement>();
    const texts: [Placement, string, boolean][] = [
      ['winner', event.winner || '', false],
      ['runnerUp1', event.runnerUp1 || '', false],
      ['runnerUp2', event.runnerUp2 || '', false],
      ['honourable', event.honourableMentions || '', true],
    ];
    if (hasResults(event)) eventsWithResults++;
    for (const [place, text, isList] of texts) {
      if (!text.trim()) continue;
      const entries = isList ? text.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean) : [text];
      for (const entry of entries) {
        const keys = matchResult(entry, idx);
        if (!keys) {
          unmatched.push({ eventId: event.id, eventName: event.name, place });
          continue;
        }
        for (const k of keys) {
          const prev = best.get(k);
          if (!prev || PLACE_ORDER.indexOf(place) < PLACE_ORDER.indexOf(prev)) best.set(k, place);
        }
      }
    }
    // A region's medal count is per entry, not per team member: count each
    // (region, place) once per event.
    const medalled = new Set<string>();
    best.forEach((place, key) => {
      const person = idx.people.get(key);
      if (!person) return;
      const t = tallies.get(person.region)!;
      t.points += cfg.placements[place];
      const tag = `${person.region}:${place}`;
      if (medalled.has(tag)) return;
      medalled.add(tag);
      if (place === 'winner') t.wins.first++;
      else if (place === 'runnerUp1') t.wins.second++;
      else if (place === 'runnerUp2') t.wins.third++;
      else t.wins.mentions++;
    });

    snapshots.push(new Map(REGIONS.map((r) => [r, tallies.get(r)!.points])));
  }

  const ranked = order(tallies);

  // Rank before the latest event, rebuilt from the snapshots.
  let previous: Map<Region, number> | null = null;
  if (snapshots.length >= 2) {
    const before = snapshots[snapshots.length - 2];
    // Ties keep today's order, so a tie-break never shows as movement.
    const prevOrder = [...REGIONS].sort((a, b) => before.get(b)! - before.get(a)! || ranked.indexOf(a) - ranked.indexOf(b));
    previous = new Map(prevOrder.map((r, i) => [r, i + 1]));
  }

  const recent = snapshots.slice(-cfg.historyLength);
  const standings: RegionStanding[] = ranked.map((region, i) => {
    const t = tallies.get(region)!;
    return {
      region,
      rank: i + 1,
      previousRank: previous?.get(region) ?? null,
      points: t.points,
      participants: t.people.size,
      events: t.events.size,
      wins: t.wins,
      history: recent.map((s) => s.get(region) ?? 0),
    };
  });

  return {
    tenureId: input.tenureId,
    generatedAt: new Date(now).toISOString(),
    source: input.source,
    standings,
    totals: {
      events: events.length,
      eventsWithResults,
      participants: everyone.size,
      points: standings.reduce((n, s) => n + s.points, 0),
    },
    timeline: events.slice(-cfg.historyLength).map((e) => ({ id: e.id, name: e.name, date: e.endDateTime || e.startDateTime || null })),
    unmatched,
    config: LEADERBOARD_CONFIG,
  };
}

/** An empty board, for when the data cannot be read. */
export function emptyLeaderboard(tenureId: string): LeaderboardData {
  return buildLeaderboard({ events: [], registrations: [], tenureId, source: 'empty' });
}

/** "1st", "2nd", "3rd", "4th"… */
export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
