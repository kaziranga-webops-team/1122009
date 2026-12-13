// /api/forms/[id]/responses: send a response (POST) and read them all (GET,
// the people who run the form).
//
// A response is checked here with the same rules the form page uses: the
// form must be open, required answers present, formats right. One response
// per member is enforced by the response's id being the member's uid, and
// the count and limit are kept in a transaction, so a double tap or two
// tabs can never sneak a second response or pass the limit.
import { NextResponse } from 'next/server';
import { ApiError } from '@/lib/portal/apiAuth';
import { AdminFieldValue } from '@/lib/portal/firebase/admin';
import { availability, isLayout, normalise, problemsIn, visibleFields } from '@/lib/forms/logic';
import { db, managedForm, optionalUser } from '@/lib/forms/server';
import type { Answers, FormDoc, FormResponse } from '@/lib/forms/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

const CLOSED: Record<string, string> = {
  draft: 'This form is not open yet.',
  closed: 'This form has closed.',
  'past-deadline': 'The deadline for this form has passed.',
  full: 'This form has all the responses it can take.',
};

// A light guard against floods from one address: 20 responses per 10 minutes.
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  recent.set(ip, list);
  return list.length > 20;
}

function fail(e: unknown, what: string) {
  if (e instanceof ApiError) return e.response;
  console.error(`[forms/:id/responses] ${what}`, e);
  return NextResponse.json({ error: `Could not ${what}.` }, { status: 500 });
}

export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    if (tooMany(ip)) throw new ApiError(429, 'Too many responses from here. Try again in a few minutes.');

    const user = await optionalUser(req);
    const body = (await req.json().catch(() => ({}))) as { answers?: Answers };
    const raw = body.answers && typeof body.answers === 'object' ? body.answers : {};

    const formRef = db().collection('forms').doc(id);
    const result = await db().runTransaction(async (tx) => {
      const snap = await tx.get(formRef);
      if (!snap.exists) throw new ApiError(404, 'This form does not exist.');
      const form = { id: snap.id, ...snap.data() } as FormDoc;
      const state = availability(form);
      if (state !== 'open') throw new ApiError(409, CLOSED[state]);
      if (form.settings.requireSignIn && !user) throw new ApiError(401, 'Sign in to the portal to fill this in.');

      // Only the questions this person was actually asked are kept.
      const answers: Answers = {};
      for (const f of visibleFields(form, raw)) {
        if (isLayout(f.type)) continue;
        const v = normalise(f, raw[f.id]);
        if (v !== null && v !== '') answers[f.id] = v;
      }
      const problems = problemsIn(form, answers);
      if (Object.keys(problems).length) throw new ApiError(400, 'Some answers need another look.', { problems });

      const responses = formRef.collection('responses');
      const ref = form.settings.oneResponsePerPerson && user ? responses.doc(user.uid) : responses.doc();
      if (form.settings.oneResponsePerPerson && user && (await tx.get(ref)).exists) {
        throw new ApiError(409, 'You have already filled this in.');
      }
      const emailField = form.fields.find((f) => f.type === 'email' && answers[f.id]);
      const nameField = form.fields.find((f) => f.prefill === 'name' && answers[f.id]);
      const response: Omit<FormResponse, 'id'> = {
        formId: id,
        answers,
        userId: user?.uid ?? null,
        name: String((nameField && answers[nameField.id]) || user?.name || ''),
        email: String((emailField && answers[emailField.id]) || user?.email || ''),
        createdAt: new Date().toISOString(),
      };
      tx.set(ref, response);
      tx.update(formRef, { responseCount: AdminFieldValue ? AdminFieldValue.increment(1) : (form.responseCount || 0) + 1 });
      return { id: ref.id };
    });
    return NextResponse.json({ ok: true, id: result.id });
  } catch (e) {
    return fail(e, 'send your response');
  }
}

export async function GET(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    await managedForm(req, id);
    const snap = await db().collection('forms').doc(id).collection('responses').orderBy('createdAt', 'desc').limit(2000).get();
    const responses = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FormResponse);
    return NextResponse.json({ responses });
  } catch (e) {
    return fail(e, 'load the responses');
  }
}
