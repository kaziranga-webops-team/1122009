// /api/forms/[id]: read a form to fill it in (anyone, once it is open), and
// change or delete it (the people who run it).
import { NextResponse } from 'next/server';
import { ApiError, writeAudit } from '@/lib/portal/apiAuth';
import { canManageForm } from '@/lib/portal/permissions';
import { availability } from '@/lib/forms/logic';
import { cleanFormInput, db, managedForm, optionalUser, readForm } from '@/lib/forms/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

function fail(e: unknown, what: string) {
  if (e instanceof ApiError) return e.response;
  console.error(`[forms/:id] ${what}`, e);
  return NextResponse.json({ error: `Could not ${what}.` }, { status: 500 });
}

export async function GET(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const form = await readForm(id);
    if (!form) throw new ApiError(404, 'This form does not exist, or its link is wrong.');
    const viewer = await optionalUser(req).catch(() => null);
    const manager = Boolean(viewer && canManageForm(viewer, form));
    // A draft is the organisers' secret until it opens.
    if (form.status === 'DRAFT' && !manager) throw new ApiError(404, 'This form is not open yet.');
    let alreadyAnswered = false;
    if (viewer && form.settings.oneResponsePerPerson) {
      const { count } = await db().from('form_responses').select('id', { count: 'exact', head: true }).eq('form_id', id).eq('user_id', viewer.uid);
      alreadyAnswered = (count ?? 0) > 0;
    }
    // Whose form it is stays between the organisers.
    return NextResponse.json({ form: manager ? form : { ...form, ownerUid: '' }, availability: availability(form), manager, alreadyAnswered });
  } catch (e) {
    return fail(e, 'open the form');
  }
}

export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const { user, form } = await managedForm(req, id);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const clean = cleanFormInput(body);
    const { data: saved, error } = await db()
      .from('forms')
      .update({ title: clean.title, description: clean.description, status: clean.status, fields: clean.fields, settings: clean.settings })
      .eq('id', id)
      .select('updated_at')
      .single();
    if (error) throw error;
    const updatedAt = new Date(saved.updated_at as string).toISOString();
    if (clean.status !== form.status) await writeAudit({ actor: user, action: `form.${clean.status.toLowerCase()}`, target: id });
    return NextResponse.json({ form: { ...form, ...clean, updatedAt } });
  } catch (e) {
    return fail(e, 'save the form');
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const { user } = await managedForm(req, id);
    // Its responses go with it (on delete cascade).
    const { error } = await db().from('forms').delete().eq('id', id);
    if (error) throw error;
    await writeAudit({ actor: user, action: 'form.delete', target: id });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return fail(e, 'delete the form');
  }
}
