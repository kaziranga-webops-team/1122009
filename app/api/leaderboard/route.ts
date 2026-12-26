import { everyRow } from '@/lib/core/everyRow';
import { NextResponse } from 'next/server';
import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
import { EVENT, fromRow } from '@/lib/portal/db/map';
import { isMockMode } from '@/lib/core/mode';
import type { EventItem } from '@/types/portal';
import { DEFAULT_TENURE_ID } from '@/lib/portal/tenure';
import {
  buildLeaderboard,
  emptyLeaderboard,
  type LeaderboardData,
  type ScoringEvent,
  type ScoringRegistration,
} from '@/lib/events/leaderboard';

export const dynamic = 'force-dynamic';

/**
 * GET /api/leaderboard?tenure=2026-2027
 *
 * The region leaderboard, worked out on the server from every event and
 * registration of the tenure (the active tenure when none is given; "all"
 * for every tenure). Only totals per region leave the server — no names,
 * emails or phone numbers — so it is safe to serve publicly.
 *
 * The raw data is read at most once every five minutes (whatever tenure is
 * asked for), and responses are cached at the CDN for five minutes too, so
 * visitors never cost a database read each. If the database does not answer,
 * the last board this server worked out stands; with none, an empty one (200),
 * never an error page.
 */

const TTL = 5 * 60 * 1000;
const CACHE_HEADERS = { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' };

type Tenured<T> = T & { tenureId: string | null };
interface Snapshot {
  at: number;
  source: LeaderboardData['source'];
  activeTenure: string;
  events: Tenured<ScoringEvent>[];
  registrations: Tenured<ScoringRegistration>[];
}

let snapshot: Snapshot | null = null;
let inflight: Promise<Snapshot> | null = null;

const mockMode = () => isMockMode;

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? null : String(v));

async function readDatabase(): Promise<Snapshot> {
  const db = supabaseAdmin();
  const [tenures, events, regs] = await Promise.all([
    db.from('tenures').select('id').eq('active', true).limit(1),
    db.from('house_events').select('*'),
    // Every registration, however many: a cut-off list would lose people points.
    everyRow((from, to) =>
      db
        .from('registrations')
        .select('id, tenure_id, counted_event_id, user_id, name_snapshot, email_snapshot, region_snapshot, status, team_id, team_name, extra')
        .order('id')
        .range(from, to)
    ),
  ]);
  if (events.error) throw events.error;
  if (regs.error) throw regs.error;

  return {
    at: Date.now(),
    source: 'database',
    activeTenure: (tenures.data?.[0]?.id as string) || DEFAULT_TENURE_ID,
    events: (events.data ?? []).map((row) => {
      const e = fromRow<EventItem>(EVENT, row);
      return {
        id: e.id,
        name: String(e.name || ''),
        tenureId: e.tenureId ?? null,
        status: str(e.status),
        startDateTime: str(e.startDateTime),
        endDateTime: str(e.endDateTime),
        resultsPublishedAt: str(e.resultsPublishedAt),
        winner: str(e.winner),
        runnerUp1: str(e.runnerUp1),
        runnerUp2: str(e.runnerUp2),
        honourableMentions: str(e.honourableMentions),
      };
    }),
    // Registrations moved from the old portal kept name / email / region in `extra`.
    registrations: (regs.data ?? []).map((r) => {
      const extra = (r.extra ?? {}) as Record<string, unknown>;
      return {
        id: r.id,
        tenureId: r.tenure_id ?? null,
        eventId: r.counted_event_id,
        userId: str(r.user_id),
        nameSnapshot: str(r.name_snapshot) || str(extra.name),
        emailSnapshot: str(r.email_snapshot) || str(extra.email),
        regionSnapshot: str(r.region_snapshot) || str(extra.region),
        status: str(r.status),
        teamId: str(r.team_id),
        teamName: str(r.team_name),
      };
    }),
  };
}

async function readMock(): Promise<Snapshot> {
  const { INITIAL_EVENTS, INITIAL_REGISTRATIONS } = await import('@/lib/portal/firebase/mockData');
  return {
    at: Date.now(),
    source: 'mock',
    activeTenure: DEFAULT_TENURE_ID,
    events: INITIAL_EVENTS.map((e) => ({ ...e, tenureId: e.tenureId || DEFAULT_TENURE_ID })),
    registrations: INITIAL_REGISTRATIONS.map((r) => ({ ...r, tenureId: r.tenureId || DEFAULT_TENURE_ID })),
  };
}

async function load(): Promise<Snapshot | null> {
  if (snapshot && Date.now() - snapshot.at < TTL) return snapshot;
  const live = !adminConfigError() && !mockMode();
  if (!live && !mockMode()) return null;
  // One read at a time, however many requests arrive together.
  inflight ??= (live ? readDatabase() : readMock()).finally(() => {
    inflight = null;
  });
  try {
    snapshot = await inflight;
  } catch (e) {
    if (!snapshot) throw e;
    console.error('[leaderboard] showing the last good board:', e);
    // Rest a minute before asking again, rather than on every request.
    snapshot = { ...snapshot, at: Date.now() - TTL + 60_000 };
  }
  return snapshot;
}

export async function GET(req: Request) {
  const asked = new URL(req.url).searchParams.get('tenure')?.trim() || '';
  // Tenure ids are short slugs ("2026-2027"); anything else is ignored.
  const requested = /^[\w-]{1,40}$/.test(asked) ? asked : '';

  try {
    const data = await load();
    if (!data) return NextResponse.json(emptyLeaderboard(requested || DEFAULT_TENURE_ID), { headers: CACHE_HEADERS });
    const tenureId = requested || data.activeTenure;
    const inTenure = (t: string | null) => tenureId === 'all' || t === tenureId;
    const board = buildLeaderboard({
      events: data.events.filter((e) => inTenure(e.tenureId)),
      registrations: data.registrations.filter((r) => inTenure(r.tenureId)),
      tenureId: 'all',
      source: data.source,
    });
    return NextResponse.json({ ...board, tenureId }, { headers: CACHE_HEADERS });
  } catch (e) {
    console.error('[leaderboard] could not compute:', e);
    return NextResponse.json(emptyLeaderboard(requested || DEFAULT_TENURE_ID), {
      headers: { 'Cache-Control': 'public, s-maxage=60' },
    });
  }
}
