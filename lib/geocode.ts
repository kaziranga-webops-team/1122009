// ─────────────────────────────────────────────────────────────────────────────
// Meetup place text -> a pin on the map, at save time.
//
// Organisers write where a meetup happened ("Agra Fort", "Paliwal park,
// Agra") and the server finds it: latitude and longitude, and the city,
// district and state when those were left blank. Nobody copies coordinates
// out of Google Maps any more; typing them is still possible, and wins.
//
// Server only. The lookup is OpenStreetMap's Nominatim, the same service
// scripts/geocode-meetups.ts uses for the one-off backfill (that script keeps
// its own copy of the venue-cleaning rules below, because it runs outside
// Next.js). Nominatim's policy asks for at most one request a second and an
// identifying User-Agent; both are kept, and answers are cached for the life
// of the server process. Only the place text is sent — never who saved it.
// ─────────────────────────────────────────────────────────────────────────────
import { INDIA_BBOX, stateKey } from '@/lib/meetups';

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = 'kaziranga-house-site/1.0 (meetup editor)';
const GAP_MS = 1100;
const TIMEOUT_MS = 6000;

export interface Place {
  city: string;
  district: string;
  state: string;
  lat: number;
  lon: number;
  /** Nominatim's own name for what it found, shown to the organiser. */
  matched: string;
}

const tidy = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim();

/**
 * Words that describe the event, not the place: "Dandiya cum meet-up night,
 * Agra Chaupati" has to become "Agra Chaupati", or the lookup goes looking
 * for a festival.
 */
const NOISE =
  /\b(meet[\s-]?ups?|meetings?|gatherings?|get[\s-]?together|dandiya|holi|diwali|navratri|cum|night|evening|morning|session|outing|trip|picnic|kaziranga)\b/gi;

function clean(s: string): string {
  return tidy(s)
    .replace(NOISE, ' ')
    .replace(/\b\d{6}\b/g, ' ') // pincodes
    .replace(/[()]/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,.-]+|[\s,.-]+$/g, '')
    .trim();
}

/** "Agra Fort, Agra" + "Agra" should not ask for "Agra Fort, Agra, Agra". */
function joinPlace(...parts: string[]): string {
  const out: string[] = [];
  for (const p of parts.flatMap((x) => x.split(',')).map((x) => x.trim()).filter(Boolean)) {
    if (!out.some((o) => o.toLowerCase() === p.toLowerCase())) out.push(p);
  }
  return out.join(', ');
}

/**
 * What to ask, most exact first: the venue with its city and state, the
 * venue alone, its last two parts (Indian addresses end in the locality and
 * city), its first part with the city. Last, only the town: that puts the
 * pin in the right place on an India map, and the organiser is told it is
 * approximate.
 */
function queries(p: { venue: string; city: string; state: string }): { q: string; approximate: boolean }[] {
  const venue = clean(p.venue);
  const parts = venue.split(',').map((x) => x.trim()).filter(Boolean);
  const list: { q: string; approximate: boolean }[] = [];
  const add = (q: string, approximate = false) => {
    if (q.length > 2 && !list.some((x) => x.q.toLowerCase() === q.toLowerCase())) list.push({ q, approximate });
  };
  if (venue) {
    add(joinPlace(venue, p.city, p.state));
    add(venue);
    if (parts.length > 2) add(joinPlace(parts.slice(-2).join(', '), p.state));
    if (parts.length > 1) add(joinPlace(parts[0], p.city, p.state));
  }
  if (p.city) add(joinPlace(p.city, p.state), true);
  // No city typed: the town is usually the venue's last part, or that part's
  // first word ("Agra Chaupati" -> "Agra").
  else if (parts.length) {
    const last = parts[parts.length - 1];
    add(joinPlace(last, p.state), true);
    const firstWord = last.split(' ')[0];
    if (firstWord.length >= 4) add(joinPlace(firstWord, p.state), true);
  }
  return list;
}

// One request at a time, a little over a second apart, across all saves.
let queue: Promise<unknown> = Promise.resolve();
let lastAt = 0;
const cache = new Map<string, Place | null>();

function lookup(q: string): Promise<Place | null> {
  const key = q.toLowerCase();
  if (cache.has(key)) return Promise.resolve(cache.get(key) ?? null);
  const run = queue.then(async () => {
    const wait = lastAt + GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastAt = Date.now();
    const url = `${NOMINATIM}?format=jsonv2&addressdetails=1&countrycodes=in&limit=1&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Map lookup answered HTTP ${res.status}`);
    const [hit] = (await res.json()) as Record<string, unknown>[];
    const place = hit ? toPlace(hit) : null;
    cache.set(key, place);
    return place;
  });
  // A failed lookup must not stall the ones queued behind it.
  queue = run.catch(() => {});
  return run;
}

function toPlace(hit: Record<string, unknown>): Place | null {
  const a = (hit.address ?? {}) as Record<string, string>;
  const lat = Number(hit.lat);
  const lon = Number(hit.lon);
  const inIndia =
    a.country_code === 'in' &&
    lat >= INDIA_BBOX.minLat &&
    lat <= INDIA_BBOX.maxLat &&
    lon >= INDIA_BBOX.minLon &&
    lon <= INDIA_BBOX.maxLon;
  if (!inIndia) return null;
  return {
    city: a.city || a.town || a.village || a.municipality || a.suburb || a.county || '',
    district: a.state_district || a.district || a.county || '',
    state: a.state || '',
    lat: Math.round(lat * 1e6) / 1e6,
    lon: Math.round(lon * 1e6) / 1e6,
    matched: String(hit.display_name ?? ''),
  };
}

/**
 * The best place for a meetup's text, or null when nothing in India matched.
 * A state typed by the organiser is trusted: a match in another state ("Agra
 * Road" in Mumbai for a meetup in Uttar Pradesh) is skipped.
 */
export async function findMeetupPlace(p: {
  venue: string;
  city: string;
  state: string;
}): Promise<(Place & { approximate: boolean }) | null> {
  const want = p.state ? stateKey(p.state) : '';
  for (const { q, approximate } of queries(p)) {
    const place = await lookup(q);
    if (!place) continue;
    if (want && place.state && stateKey(place.state) !== want) continue;
    return { ...place, approximate };
  }
  return null;
}

// ─── At save time ────────────────────────────────────────────────────

export type LocationNote = {
  status: 'found' | 'approximate' | 'manual' | 'not_found' | 'unavailable';
  message: string;
};

const PLACE_FIELDS = ['venue', 'city', 'district', 'state'] as const;
const num = (v: unknown): number | null => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));

/**
 * Puts a meetup being saved on the map. `existing` is the row before an
 * edit (absent when creating). Returns the data to write, with coordinates
 * (and blank city, district or state) filled in, and a note for the editor —
 * or no note when nothing about the place changed.
 *
 *   - Coordinates typed by hand are kept as typed.
 *   - Otherwise a new meetup, a changed venue, city or state, or a meetup
 *     still off the map is looked up.
 *   - A changed place that cannot be found loses its old pin rather than
 *     keeping one that now points somewhere else.
 *   - The lookup being down never blocks the save.
 */
export async function placeMeetup(
  data: Record<string, unknown>,
  existing?: Record<string, unknown>,
): Promise<{ data: Record<string, unknown>; note: LocationNote | null }> {
  // A save that does not touch the place (dragging a row to a new position)
  // is left alone.
  const touchesPlace = [...PLACE_FIELDS, 'lat', 'lon'].some((k) => k in data);
  if (!touchesPlace) return { data, note: null };

  const before = existing ?? {};
  const merged = { ...before, ...data };
  const placeChanged = !existing || PLACE_FIELDS.some((k) => k in data && tidy(data[k]) !== tidy(before[k]));

  const lat = num(merged.lat);
  const lon = num(merged.lon);
  const coordsEdited = num(data.lat) !== num(before.lat) || num(data.lon) !== num(before.lon);
  if (coordsEdited && 'lat' in data && 'lon' in data && lat != null && lon != null) {
    return { data, note: { status: 'manual', message: 'The pin is where the coordinates you typed say.' } };
  }
  if (lat != null && lon != null && !placeChanged) return { data, note: null };

  const venue = tidy(merged.venue);
  const city = tidy(merged.city);
  const state = tidy(merged.state);
  if (!venue && !city) return { data, note: null };

  let place: Awaited<ReturnType<typeof findMeetupPlace>>;
  try {
    place = await findMeetupPlace({ venue, city, state });
  } catch (e) {
    console.warn('[geocode] lookup failed:', (e as Error).message);
    return {
      data,
      note: {
        status: 'unavailable',
        message: 'Saved, but the map lookup is not answering right now. Save the meetup again later to put it on the map.',
      },
    };
  }

  if (!place) {
    const out = { ...data };
    if (existing && placeChanged) {
      out.lat = null;
      out.lon = null;
    }
    return {
      data: out,
      note: {
        status: 'not_found',
        message: `Saved, but "${venue || city}" could not be found on the map, so it is not shown there. Add the city and state, or type the latitude and longitude.`,
      },
    };
  }

  const out: Record<string, unknown> = { ...data, lat: place.lat, lon: place.lon };
  // The organiser's own words are kept; only blanks are filled.
  if (!city && place.city) out.city = place.city;
  if (!tidy(merged.district) && place.district) out.district = place.district;
  if (!state && place.state) out.state = place.state;

  const where = [out.city ?? city, out.state ?? state].map(tidy).filter(Boolean).join(', ');
  return {
    data: out,
    note: place.approximate
      ? {
          status: 'approximate',
          message: `The venue itself was not found, so the pin is in ${where || 'its city'}. Make the venue more specific to place it exactly.`,
        }
      : { status: 'found', message: `On the map at ${place.matched || where}.` },
  };
}
