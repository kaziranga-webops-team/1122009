// ─────────────────────────────────────────────────────────────────────────────
// What may be written to each content table, and by whom.
//
// Everything the admin panel sends goes through these schemas. A column that
// is not listed cannot be set from a request at all — `id`, `created_at` and
// `updated_at` are the database's business, and omitting them here is what
// stops a crafted payload from rewriting them.
// ─────────────────────────────────────────────────────────────────────────────
import { z } from 'zod';
import type { UserRole } from '@/types/portal';
import type { ContentResource } from '@/lib/portal/permissions';
import { FESTIVALS, PLACES, splitNames } from '@/lib/achievers/achievers';

/** Trimmed string that treats null/undefined as empty — the tables use '' not null. */
const text = z.preprocess((v) => (v == null ? '' : String(v).trim()), z.string());
const url = text.refine(
  (v) => v === '' || /^https?:\/\//i.test(v),
  'Must start with http:// or https://'
);
const order = z.coerce.number().int().min(0).max(100000).optional();
/** A calendar day as YYYY-MM-DD, or null when left empty. */
const day = z.preprocess(
  (v) => (v === '' || v == null ? null : String(v).slice(0, 10)),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date').nullable()
);
/** An ISO instant or null — the forms send '' when a date is cleared. */
const instant = z.preprocess(
  (v) => (v === '' || v == null ? null : v),
  z.string().datetime({ offset: true }).nullable()
);
/**
 * A coordinate inside India, or null when the field is left blank — a meetup
 * whose venue cannot be placed has no coordinates, and 0,0 is a point in the
 * Atlantic. The bounds are the ones the table itself checks (see
 * supabase/migrations/0003_meetup_geography.sql), and they are what catches a
 * swapped pair: latitude 78 is not in India.
 */
const coordinate = (min: number, max: number, axis: string) =>
  z.preprocess(
    (v) => (v === '' || v == null ? null : v),
    z.coerce.number().min(min, `${axis} must be between ${min} and ${max}`)
      .max(max, `${axis} must be between ${min} and ${max}`)
      .nullable()
  );

export const EVENT_STATUSES = ['upcoming', 'live-now', 'past-recorded', 'past-unrecorded'] as const;
export const EVENT_SOURCES = ['events', 'aarohan', 'community-day'] as const;

const schemas = {
  events: z.object({
    source: z.enum(EVENT_SOURCES).default('events'),
    title: text.pipe(z.string().min(1, 'Title is required').max(300)),
    category: text,
    status: z.enum(EVENT_STATUSES).default('upcoming'),
    date_text: text,
    starts_at: instant.optional(),
    description: text,
    speaker: text,
    image_url: url,
    youtube_url: url,
    meet_link: url,
    winner: text,
    runner_up_1: text,
    runner_up_2: text,
    honourable_mentions: text,
    sort_order: order,
  }),

  council_members: z.object({
    name: text.pipe(z.string().min(1, 'Name is required').max(160)),
    role: text,
    council_type: text,
    tagline: text,
    phone: text,
    email: text.refine((v) => v === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'Not a valid email'),
    image_url: url,
    color: text,
    tenure: text,
    sort_order: order,
  }),

  gallery_items: z.object({
    // Changing either of these orphans the photo's like count in the Realtime
    // Database, which is keyed on student + timestamp. The admin UI shows them
    // read-only; they are accepted here only so a new row can be created.
    student: text.pipe(z.string().min(1, 'Student is required')),
    timestamp_raw: text,
    category: text,
    image_url: url,
    approved: z.coerce.boolean().default(false),
    sort_order: order,
  }),

  meetups: z.object({
    date_text: text,
    starts_at: instant.optional(),
    venue: text,
    region: text.pipe(z.string().min(1, 'Region is required')),
    instagram_post: url,
    host_id: text,
    poster: url,
    city: text,
    district: text,
    state: text,
    lat: coordinate(6, 37.6, 'Latitude').optional(),
    lon: coordinate(68, 97.5, 'Longitude').optional(),
    sort_order: order,
  }),

  episodes: z.object({
    episode_no: text,
    title: text.pipe(z.string().min(1, 'Title is required')),
    date_text: text,
    host: text,
    image_url: url,
    instagram_url: url,
    sort_order: order,
  }),

  achievements: z.object({
    names: text.refine((v) => splitNames(v).length > 0, 'Add the winner’s name').pipe(z.string().max(1000)),
    festival: z.enum(FESTIVALS, 'Pick the festival'),
    year: z.coerce.number('Add the year').int('Add the year, like 2026').min(2020, 'Add the year, like 2026').max(2100, 'Add the year, like 2026'),
    event: text.pipe(z.string().min(1, 'Add the event they won').max(160)),
    place: z.enum(PLACES, 'Pick the place'),
    image_url: url,
    sort_order: order,
  }),

  study_links: z.object({
    degree: text.pipe(z.string().min(1, 'Degree is required')),
    handbook_url: url,
    grading_url: url,
    sort_order: order,
  }),

  revision_sessions: z.object({
    subject: text,
    degree: text.pipe(z.string().min(1, 'Degree is required')),
    level: text,
    exam_type: text,
    held_at: instant.optional(),
    url: url.pipe(z.string().min(1, 'Add the meeting or recording link')),
    sort_order: order,
  }),
  academic_dates: z.object({
    title: text.pipe(z.string().min(1, 'Title is required').max(200)),
    kind: text.pipe(z.string().min(1, 'Pick what kind of date this is')),
    starts_on: day.refine((v) => v !== null, 'Pick the date'),
    ends_on: day.optional(),
    audience: text,
    term: text,
    note: text,
    url: url,
    sort_order: order,
  }),
  study_resources: z.object({
    title: text.pipe(z.string().min(1, 'Title is required').max(300)),
    url: url.pipe(z.string().min(1, 'Add the link')),
    level: text.pipe(z.string().min(1, 'Level is required')),
    subject: text.pipe(z.string().min(1, 'Subject is required')),
    kind: text,
    author: text,
    tags: text,
    sort_order: order,
  }),
  iitm_links: z.object({
    group_name: text.pipe(z.string().min(1, 'Group is required')),
    title: text.pipe(z.string().min(1, 'Title is required').max(200)),
    description: text,
    url: text.refine((v) => /^(https?:\/\/|mailto:)/i.test(v), 'Must start with https:// or mailto:'),
    is_key: z.boolean().default(false),
    sort_order: order,
  }),
  course_channels: z.object({
    level: text.pipe(z.string().min(1, 'Level is required')),
    subject: text.pipe(z.string().min(1, 'Subject is required')),
    title: text,
    url: url.pipe(z.string().min(1, 'Add the YouTube link')),
    note: text,
    sort_order: order,
  }),
  site_images: z.object({
    slot: text.pipe(z.string().min(1, 'Choose where the picture goes')),
    image_url: url.pipe(z.string().min(1, 'Upload a picture or paste its link')),
    alt: text,
    sort_order: order,
  }),
  site_sections: z.object({
    section: text.pipe(z.string().min(1, 'Choose a section')),
    visible: z.boolean().default(true),
    sort_order: order,
  }),
} satisfies Record<ContentResource, z.ZodObject<z.ZodRawShape>>;

export function schemaFor(resource: ContentResource) {
  return schemas[resource];
}

/**
 * Fields an RC may change on the council row that describes them.
 *
 * Their own words and contact details, yes. Their name, their title and which
 * council they sit on, no — those are claims about the house's structure, not
 * about themselves, so they stay with the admins.
 */
const RC_COUNCIL_FIELDS = ['tagline', 'phone', 'email', 'image_url', 'color'] as const;

/**
 * Narrows a validated payload to the fields `role` is allowed to set.
 * Returns the kept fields and the rejected ones, so the caller can say what
 * was ignored rather than silently dropping it.
 */
export function restrictFields(
  role: UserRole,
  resource: ContentResource,
  data: Record<string, unknown>
): { data: Record<string, unknown>; rejected: string[] } {
  if (role !== 'RC' || resource !== 'council_members') return { data, rejected: [] };

  const allowed = new Set<string>(RC_COUNCIL_FIELDS);
  const kept: Record<string, unknown> = {};
  const rejected: string[] = [];
  for (const [k, v] of Object.entries(data)) {
    if (allowed.has(k)) kept[k] = v;
    else rejected.push(k);
  }
  return { data: kept, rejected };
}

/** Human-facing labels for the admin UI's resource switcher. */
export const RESOURCE_LABELS: Record<ContentResource, { title: string; singular: string }> = {
  events: { title: 'Sessions & results', singular: 'session or result' },
  council_members: { title: 'Council', singular: 'council member' },
  gallery_items: { title: 'Gallery', singular: 'photo' },
  meetups: { title: 'Meetups', singular: 'meetup' },
  episodes: { title: 'Kaziranga Tak', singular: 'episode' },
  achievements: { title: 'Achievers', singular: 'winner' },
  study_links: { title: 'Study links', singular: 'study link' },
  revision_sessions: { title: 'Revision sessions', singular: 'session' },
  academic_dates: { title: 'Academic calendar', singular: 'date' },
  study_resources: { title: 'Study resources', singular: 'resource' },
  iitm_links: { title: 'IITM corner', singular: 'link' },
  course_channels: { title: 'YouTube channels', singular: 'channel' },
  site_images: { title: 'Site images', singular: 'image' },
  site_sections: { title: 'Sections', singular: 'section' },
};
