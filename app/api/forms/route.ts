// /api/forms: the forms you run (GET) and a new form (POST).
import { NextResponse } from 'next/server';
import { ApiError, requireUser, writeAudit } from '@/lib/portal/apiAuth';
import { canMakeForms, canManageForm } from '@/lib/portal/permissions';
import { cleanFormInput, db, formFromRow } from '@/lib/forms/server';
import type { FormDoc } from '@/lib/forms/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function fail(e: unknown, what: string) {
  if (e instanceof ApiError) return e.response;
  console.error(`[forms] ${what}`, e);
  return NextResponse.json({ error: `Could not ${what}.` }, { status: 500 });
}

export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    if (!canMakeForms(user.role)) throw new ApiError(403, 'Forms are for organisers.');
    const { data, error } = await db().from('forms').select('*').order('updated_at', { ascending: false }).limit(300);
    if (error) throw error;
    const forms = (data ?? []).map(formFromRow).filter((f) => canManageForm(user, f));
    return NextResponse.json({ forms });
  } catch (e) {
    return fail(e, 'load your forms');
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    if (!canMakeForms(user.role)) throw new ApiError(403, 'Forms are for organisers.');
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const clean = cleanFormInput(body);
    // A community head's form belongs to one of their communities (the first, unless they chose).
    const wanted = typeof body.communitySlug === 'string' ? body.communitySlug : '';
    const communitySlug = user.role === 'COMMUNITY_HEAD' ? (user.communitySlugs.includes(wanted) ? wanted : user.communitySlugs[0] ?? null) : wanted || null;
    const { data, error } = await db()
      .from('forms')
      .insert({
        title: clean.title,
        description: clean.description,
        status: clean.status,
        fields: clean.fields,
        settings: clean.settings,
        owner_id: user.uid,
        owner_name: user.name,
        community_slug: communitySlug,
      })
      .select('*')
      .single();
    if (error) throw error;
    const form: FormDoc = formFromRow(data);
    await writeAudit({ actor: user, action: 'form.create', target: form.id, metadata: { title: form.title } });
    return NextResponse.json({ form });
  } catch (e) {
    return fail(e, 'create the form');
  }
}
