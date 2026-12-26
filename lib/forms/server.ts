// ─────────────────────────────────────────────────────────────────────────────
// Server-only helpers for /api/forms: clean what the builder sends (nothing
// from the browser is trusted as-is) and read a form with its access checks.
// ─────────────────────────────────────────────────────────────────────────────
import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiError, requireUser, type AuthedUser } from '@/lib/portal/apiAuth';
import { canManageForm } from '@/lib/portal/permissions';
import { formColour } from './colours';
import { googleFormLink } from './google';
import { DEFAULT_SETTINGS, FIELD_TYPES, FORM_LIMITS } from './logic';
import type { FieldType, FormDoc, FormField, FormResponse, FormSettings, FormStatus, PrefillKey } from './types';

const TYPES = new Set<FieldType>(FIELD_TYPES.map((t) => t.type));
const PREFILLS = new Set<PrefillKey>(['name', 'email', 'phone', 'region', 'roll']);
const STATUSES = new Set<FormStatus>(['DRAFT', 'OPEN', 'CLOSED']);

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const safeUrl = (v: unknown) => {
  const s = str(v, 600);
  return /^https:\/\/[^\s]+$/i.test(s) || /^\/[^\s]*$/.test(s) ? s : '';
};

function cleanField(raw: unknown, ids: Set<string>): FormField | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const type = r.type as FieldType;
  const id = str(r.id, 60);
  if (!TYPES.has(type) || !id || ids.has(id)) return null;
  ids.add(id);
  const f: FormField = { id, type, label: str(r.label, FORM_LIMITS.label) || 'Untitled question', required: r.required === true && type !== 'statement' && type !== 'section' };
  const help = str(r.help, FORM_LIMITS.help);
  if (help) f.help = help;
  const placeholder = str(r.placeholder, 120);
  if (placeholder) f.placeholder = placeholder;
  if (type === 'choice' || type === 'multi' || type === 'dropdown') {
    const opts = Array.isArray(r.options) ? r.options.map((o) => str(o, FORM_LIMITS.option)).filter(Boolean) : [];
    f.options = [...new Set(opts)].slice(0, FORM_LIMITS.options);
    if (!f.options.length) f.options = ['Option 1'];
    if (type !== 'dropdown' && r.allowOther === true) f.allowOther = true;
    if (type === 'multi' && num(r.maxPicks)) f.maxPicks = Math.max(1, Math.round(num(r.maxPicks)!));
  }
  if (type === 'number' || type === 'scale') {
    if (num(r.min) !== undefined) f.min = num(r.min);
    if (num(r.max) !== undefined) f.max = num(r.max);
  }
  if (type === 'scale') {
    f.min = Math.max(0, Math.min(1, f.min ?? 0));
    f.max = Math.max(3, Math.min(10, f.max ?? 10));
    const lo = str(r.minLabel, 40);
    const hi = str(r.maxLabel, 40);
    if (lo) f.minLabel = lo;
    if (hi) f.maxLabel = hi;
  }
  if ((type === 'short' || type === 'long') && num(r.maxLength)) f.maxLength = Math.min(FORM_LIMITS.text, Math.max(10, Math.round(num(r.maxLength)!)));
  if (PREFILLS.has(r.prefill as PrefillKey)) f.prefill = r.prefill as PrefillKey;
  const cond = r.showIf as Record<string, unknown> | null | undefined;
  if (cond && typeof cond === 'object' && str(cond.fieldId, 60)) f.showIf = { fieldId: str(cond.fieldId, 60), equals: str(cond.equals, FORM_LIMITS.option) };
  return f;
}

/** The builder's form, cleaned; conditions may only point at earlier questions. */
export function cleanFormInput(body: Record<string, unknown>) {
  const ids = new Set<string>();
  const rawFields = Array.isArray(body.fields) ? body.fields.slice(0, FORM_LIMITS.fields) : [];
  const fields = rawFields.map((f) => cleanField(f, ids)).filter(Boolean) as FormField[];
  fields.forEach((f, i) => {
    if (f.showIf && !fields.slice(0, i).some((p) => p.id === f.showIf!.fieldId)) delete f.showIf;
  });

  const s = (body.settings && typeof body.settings === 'object' ? body.settings : {}) as Record<string, unknown>;
  const link = s.thankYouLink as Record<string, unknown> | null | undefined;
  const linkUrl = link ? safeUrl(link.url) : '';
  const requireSignIn = s.requireSignIn !== false;
  const settings: FormSettings = {
    layout: s.layout === 'steps' ? 'steps' : 'page',
    colour: formColour(s.colour),
    requireSignIn,
    oneResponsePerPerson: requireSignIn && s.oneResponsePerPerson !== false,
    closesAt: typeof s.closesAt === 'string' && !Number.isNaN(Date.parse(s.closesAt)) ? new Date(s.closesAt).toISOString() : null,
    responseLimit: num(s.responseLimit) && num(s.responseLimit)! > 0 ? Math.round(num(s.responseLimit)!) : null,
    thankYouTitle: str(s.thankYouTitle, 120) || DEFAULT_SETTINGS.thankYouTitle,
    thankYouMessage: str(s.thankYouMessage, 600) || DEFAULT_SETTINGS.thankYouMessage,
    thankYouLink: linkUrl ? { label: str(link!.label, 40) || 'Open', url: linkUrl } : null,
    eventId: str(s.eventId, 120) || null,
    googleForm: googleFormLink(s.googleForm),
  };

  return {
    title: str(body.title, FORM_LIMITS.title) || 'Untitled form',
    description: str(body.description, FORM_LIMITS.description),
    status: STATUSES.has(body.status as FormStatus) ? (body.status as FormStatus) : 'DRAFT',
    fields,
    settings,
  };
}

/** The server's database connection for forms. */
export function db(): SupabaseClient {
  const why = adminConfigError();
  if (why) throw new ApiError(503, `Forms need the server's database connection: ${why}`);
  return supabaseAdmin();
}

type Row = Record<string, unknown>;

export function formFromRow(r: Row): FormDoc {
  return {
    ...((r.extra as Row) ?? {}),
    id: r.id as string,
    title: r.title as string,
    description: r.description as string,
    status: r.status as FormDoc['status'],
    fields: (r.fields as FormDoc['fields']) ?? [],
    settings: r.settings as FormDoc['settings'],
    ownerUid: (r.owner_id as string) ?? ((r.extra as Row)?.ownerUid as string) ?? '',
    ownerName: r.owner_name as string,
    communitySlug: (r.community_slug as string | null) ?? null,
    responseCount: (r.response_count as number) ?? 0,
    createdAt: new Date(r.created_at as string).toISOString(),
    updatedAt: new Date(r.updated_at as string).toISOString(),
  };
}

export function responseFromRow(r: Row): FormResponse {
  return {
    id: r.id as string,
    formId: r.form_id as string,
    answers: (r.answers as FormResponse['answers']) ?? {},
    userId: (r.user_id as string | null) ?? null,
    name: (r.name as string) ?? '',
    email: (r.email as string) ?? '',
    createdAt: new Date(r.created_at as string).toISOString(),
  };
}

export async function readForm(id: string): Promise<FormDoc | null> {
  const { data, error } = await db().from('forms').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? formFromRow(data) : null;
}

/** The signed-in caller when the request carries a token; null for visitors. */
export async function optionalUser(req: Request): Promise<AuthedUser | null> {
  return req.headers.get('Authorization')?.startsWith('Bearer ') ? requireUser(req) : null;
}

/** The form, if the caller may manage it; otherwise a clear refusal. */
export async function managedForm(req: Request, id: string): Promise<{ user: AuthedUser; form: FormDoc }> {
  const user = await requireUser(req);
  const form = await readForm(id);
  if (!form) throw new ApiError(404, 'This form does not exist.');
  if (!canManageForm(user, form)) throw new ApiError(403, 'Only the people who run this form can change it.');
  return { user, form };
}
