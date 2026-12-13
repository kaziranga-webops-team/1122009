// /api/forms: the forms you run (GET) and a new form (POST).
import { NextResponse } from 'next/server';
import { ApiError, requireUser, writeAudit } from '@/lib/portal/apiAuth';
import { canMakeForms, canManageForm } from '@/lib/portal/permissions';
import { cleanFormInput, db } from '@/lib/forms/server';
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
    const snap = await db().collection('forms').orderBy('updatedAt', 'desc').limit(300).get();
    const forms = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as FormDoc)
      .filter((f) => canManageForm(user, f));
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
    const now = new Date().toISOString();
    const ref = db().collection('forms').doc();
    const form: Omit<FormDoc, 'id'> = { ...clean, ownerUid: user.uid, ownerName: user.name, communitySlug, responseCount: 0, createdAt: now, updatedAt: now };
    await ref.set(form);
    await writeAudit({ actor: user, action: 'form.create', target: ref.id, metadata: { title: form.title } });
    return NextResponse.json({ form: { id: ref.id, ...form } });
  } catch (e) {
    return fail(e, 'create the form');
  }
}
