import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/portal/firebase/admin';
import { DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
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
 * visitors never cost a database read each. On any failure it answers with
 * an empty board (200), never an error page.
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

const mockMode = () =>
  process.env.NEXT_PUBLIC_USE_MOCK_FIREBASE === 'true' ||
  (process.env.NEXT_PUBLIC_USE_MOCK_FIREBASE !== 'false' && !process.env.NEXT_PUBLIC_FIREBASE_API_KEY);

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? null : String(v));
const tenureOf = (path: string) => (path.startsWith('tenures/') ? path.split('/')[1] || null : null);

async function readFirestore(): Promise<Snapshot> {
  const db = adminDb!;
  const [tenureSnap, eventSnap, subSnap, regSnap] = await Promise.all([
    db.collection('tenures').where('active', '==', true).limit(1).get().catch(() => null),
    db.collectionGroup('events').get(),
    db.collectionGroup('subEvents').get().catch(() => null),
    db
      .collectionGroup('registrations')
      // Registrations migrated from the old portal use name / email / region.
      .select('eventId', 'subEventId', 'userId', 'nameSnapshot', 'emailSnapshot', 'regionSnapshot', 'name', 'email', 'region', 'status', 'teamId', 'teamName')
      .get(),
  ]);

  const events = [...eventSnap.docs, ...(subSnap?.docs || [])]
    .filter((d) => tenureOf(d.ref.path))
    .map((d) => ({
      id: d.id,
      name: String(d.get('name') || ''),
      tenureId: tenureOf(d.ref.path),
      status: str(d.get('status')),
      startDateTime: str(d.get('startDateTime')),
      endDateTime: str(d.get('endDateTime')),
      resultsPublishedAt: str(d.get('resultsPublishedAt')),
      winner: str(d.get('winner')),
      runnerUp1: str(d.get('runnerUp1')),
      runnerUp2: str(d.get('runnerUp2')),
      honourableMentions: str(d.get('honourableMentions')),
    }));

  const registrations = regSnap.docs
    .filter((d) => tenureOf(d.ref.path))
    .map((d) => ({
      id: d.id,
      tenureId: tenureOf(d.ref.path),
      // The registration's parent document is the event (or sub-event) it is for.
      eventId: d.ref.parent.parent?.id || str(d.get('subEventId')) || String(d.get('eventId') || ''),
      userId: str(d.get('userId')),
      nameSnapshot: str(d.get('nameSnapshot')) || str(d.get('name')),
      emailSnapshot: str(d.get('emailSnapshot')) || str(d.get('email')),
      regionSnapshot: str(d.get('regionSnapshot')) || str(d.get('region')),
      status: str(d.get('status')),
      teamId: str(d.get('teamId')),
      teamName: str(d.get('teamName')),
    }));

  return {
    at: Date.now(),
    source: 'firestore',
    activeTenure: tenureSnap?.docs[0]?.id || DEFAULT_TENURE_ID,
    events,
    registrations,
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
  if (!adminDb && !mockMode()) return null;
  // One read at a time, however many requests arrive together.
  inflight ??= (adminDb ? readFirestore() : readMock()).finally(() => {
    inflight = null;
  });
  snapshot = await inflight;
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
