// ─────────────────────────────────────────────────────────────────────────────
// The browser's way to forms. Live: /api/forms (signed-in calls carry the
// member's token). Demo mode: the same rules, run against forms kept in this
// browser (localStorage `kazi_forms_v5`, `kazi_form_responses_v5`), seeded with two
// open forms (one per layout) and a few responses so every screen has something to show.
// ─────────────────────────────────────────────────────────────────────────────
import { isMockMode } from '@/lib/core/mode';
import { accessToken } from '@/lib/supabase/browser';
import { authedFetch } from '@/lib/portal/authedFetch';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { canManageForm } from '@/lib/portal/permissions';
import { availability, DEFAULT_SETTINGS, isLayout, newId, normalise, problemsIn, visibleFields } from './logic';
import { templateFields } from './templates';
import type { Answers, FormAvailability, FormDoc, FormResponse } from './types';

export interface OpenedForm {
  form: FormDoc;
  availability: FormAvailability;
  manager: boolean;
  alreadyAnswered: boolean;
}

export class FormProblems extends Error {
  constructor(readonly problems: Record<string, string>) {
    super('Some answers need another look.');
  }
}

export type FormInput = Pick<FormDoc, 'title' | 'description' | 'status' | 'fields' | 'settings'> & { communitySlug?: string | null };

// ─── Demo store ─────────────────────────────────────────────────────────────

// v2: the demo form now shows every question at once.
// v4: two demo forms, one for each layout.
const FORMS_KEY = 'kazi_forms_v5';
const RESP_KEY = 'kazi_form_responses_v5';

function read<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
const write = (key: string, v: unknown) => localStorage.setItem(key, JSON.stringify(v));

function seed(): FormDoc[] {
  const now = Date.now();
  const fields = templateFields('registration');
  // Answers are matched to questions by their words, so the template can change shape.
  const q = (start: string) => fields.find((f) => f.label.startsWith(start))!.id;
  const form: FormDoc = {
    id: 'form_demo_blitz',
    title: 'Rhino Blitz: registration',
    description: 'Five rounds of online blitz. Tell us who you are and we will send the Lichess link.',
    status: 'OPEN',
    fields,
    settings: { ...DEFAULT_SETTINGS, layout: 'page', colour: 'river', closesAt: new Date(now + 3 * 86400000).toISOString(), responseLimit: 64, thankYouLink: { label: 'Join the WhatsApp group', url: 'https://chat.whatsapp.com/' } },
    ownerUid: 'user_super_admin_1',
    ownerName: 'Amrutanshu Sahoo',
    communitySlug: 'grandmasters-guild',
    responseCount: 0,
    createdAt: new Date(now - 4 * 86400000).toISOString(),
    updatedAt: new Date(now - 86400000).toISOString(),
  };
  const people = [
    ['Aarav Mehta', 'aarav@example.com', 'Mumbai', 'Alone'],
    ['Zoya Khan', 'zoya@example.com', 'Delhi', 'With a team'],
    ['Meera Iyer', 'meera@example.com', 'Bengaluru', 'Alone'],
    ['Ritwik Das', 'ritwik@example.com', 'Kolkata', 'With a team'],
    ['Priya Sundaram', 'priya@example.com', 'Chennai', 'Alone'],
  ];
  const responses: FormResponse[] = people.map(([name, email, region, mode], i) => ({
    id: `resp_demo_${i}`,
    formId: form.id,
    answers: {
      [q('Your name')]: name,
      [q('Your email')]: email,
      [q('WhatsApp number')]: `98765432${10 + i}`,
      [q('Your region')]: region,
      [q('Are you joining')]: mode,
      ...(mode === 'With a team' ? { [q('Team name')]: ['Knight Riders', 'Pawn Stars'][i % 2] } : {}),
      [q('I agree')]: true,
    },
    userId: null,
    name,
    email,
    createdAt: new Date(now - (i + 1) * 5 * 3600000).toISOString(),
  }));
  form.responseCount = responses.length;

  // The second demo: one question at a time, the playful flow for short forms.
  const fb = templateFields('feedback');
  const choice = { id: newId(), type: 'choice' as const, label: 'Which part did you enjoy most?', required: true, options: ['Bihu dance', 'Dhol and pepa', 'Pitha stalls', 'Story night'] };
  fb.splice(2, 0, choice);
  const feedback: FormDoc = {
    id: 'form_demo_feedback',
    title: 'Bihu Utsav: how was it?',
    description: 'Five quick questions about the festival. Use your keyboard if you like: letters pick, numbers rate, Enter moves on.',
    status: 'OPEN',
    fields: fb,
    settings: { ...DEFAULT_SETTINGS, layout: 'steps', colour: 'marigold', requireSignIn: false, oneResponsePerPerson: false, thankYouTitle: 'Dhanyabad!', thankYouMessage: 'Thank you for telling us. See you at the next one.' },
    ownerUid: 'user_super_admin_1',
    ownerName: 'Amrutanshu Sahoo',
    communitySlug: 'rangmanch',
    responseCount: 0,
    createdAt: new Date(now - 2 * 86400000).toISOString(),
    updatedAt: new Date(now - 3600000).toISOString(),
  };
  const fbResponses: FormResponse[] = [
    [5, 9, 'Bihu dance', 'The live dhol!', ''],
    [4, 8, 'Pitha stalls', 'Food, obviously.', 'Start a bit earlier.'],
    [5, 10, 'Bihu dance', 'Everyone dancing together.', ''],
    [3, 6, 'Story night', '', 'Better sound for online people.'],
  ].map(([stars, scale, part, liked, change], i) => ({
    id: `resp_fb_${i}`,
    formId: feedback.id,
    answers: { [fb[0].id]: stars, [fb[1].id]: scale, [choice.id]: part, ...(liked ? { [fb[3].id]: liked } : {}), ...(change ? { [fb[4].id]: change } : {}) },
    userId: null,
    name: '',
    email: '',
    createdAt: new Date(now - (i + 1) * 3 * 3600000).toISOString(),
  }));
  feedback.responseCount = fbResponses.length;

  write(RESP_KEY, [...responses, ...fbResponses]);
  return [form, feedback];
}

const demoForms = (): FormDoc[] => {
  const forms = read<FormDoc[] | null>(FORMS_KEY, null);
  if (forms) return forms;
  const seeded = seed();
  write(FORMS_KEY, seeded);
  return seeded;
};
const demoResponses = () => read<FormResponse[]>(RESP_KEY, []);
const demoUser = () => (typeof window === 'undefined' ? null : mockStore.getActiveUser());

// ─── API ────────────────────────────────────────────────────────────────────

/** A plain fetch that adds the member's token when someone is signed in. */
async function maybeAuthedFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await accessToken().catch(() => null);
  const res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; detail?: { problems?: Record<string, string> } };
  if (!res.ok) {
    if (data.detail?.problems) throw new FormProblems(data.detail.problems);
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function listMyForms(): Promise<FormDoc[]> {
  if (isMockMode) {
    const u = demoUser();
    return demoForms()
      .filter((f) => u && canManageForm(u, f))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  return (await authedFetch<{ forms: FormDoc[] }>('/api/forms')).forms;
}

export async function createForm(input: FormInput): Promise<FormDoc> {
  if (isMockMode) {
    const u = demoUser();
    const now = new Date().toISOString();
    const form: FormDoc = {
      ...input,
      id: newId('form'),
      ownerUid: u?.uid ?? 'demo',
      ownerName: u?.name ?? 'Demo',
      communitySlug: input.communitySlug ?? (u?.role === 'COMMUNITY_HEAD' ? u.communitySlugs?.[0] ?? null : null),
      responseCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    write(FORMS_KEY, [form, ...demoForms()]);
    return form;
  }
  return (await authedFetch<{ form: FormDoc }>('/api/forms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })).form;
}

export async function saveForm(id: string, input: FormInput): Promise<FormDoc> {
  if (isMockMode) {
    const forms = demoForms();
    const i = forms.findIndex((f) => f.id === id);
    if (i < 0) throw new Error('This form does not exist.');
    forms[i] = { ...forms[i], ...input, updatedAt: new Date().toISOString() };
    write(FORMS_KEY, forms);
    return forms[i];
  }
  return (await authedFetch<{ form: FormDoc }>(`/api/forms/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) })).form;
}

export async function deleteForm(id: string): Promise<void> {
  if (isMockMode) {
    write(FORMS_KEY, demoForms().filter((f) => f.id !== id));
    write(RESP_KEY, demoResponses().filter((r) => r.formId !== id));
    return;
  }
  await authedFetch(`/api/forms/${id}`, { method: 'DELETE' });
}

export async function openForm(id: string): Promise<OpenedForm> {
  if (isMockMode) {
    const form = demoForms().find((f) => f.id === id);
    if (!form) throw new Error('This form does not exist, or its link is wrong.');
    const u = demoUser();
    const manager = Boolean(u && canManageForm(u, form));
    if (form.status === 'DRAFT' && !manager) throw new Error('This form is not open yet.');
    const alreadyAnswered = Boolean(u && form.settings.oneResponsePerPerson && demoResponses().some((r) => r.formId === id && r.userId === u.uid));
    return { form, availability: availability(form), manager, alreadyAnswered };
  }
  return maybeAuthedFetch<OpenedForm>(`/api/forms/${id}`);
}

export async function submitResponse(id: string, raw: Answers): Promise<void> {
  if (isMockMode) {
    const forms = demoForms();
    const form = forms.find((f) => f.id === id);
    if (!form) throw new Error('This form does not exist.');
    if (availability(form) !== 'open') throw new Error('This form is not taking responses.');
    const u = demoUser();
    const answers: Answers = {};
    for (const f of visibleFields(form, raw)) {
      if (isLayout(f.type)) continue;
      const v = normalise(f, raw[f.id]);
      if (v !== null && v !== '') answers[f.id] = v;
    }
    const problems = problemsIn(form, answers);
    if (Object.keys(problems).length) throw new FormProblems(problems);
    if (u && form.settings.oneResponsePerPerson && demoResponses().some((r) => r.formId === id && r.userId === u.uid)) throw new Error('You have already filled this in.');
    const emailField = form.fields.find((f) => f.type === 'email' && answers[f.id]);
    write(RESP_KEY, [{ id: newId('resp'), formId: id, answers, userId: u?.uid ?? null, name: u?.name ?? '', email: String((emailField && answers[emailField.id]) || u?.email || ''), createdAt: new Date().toISOString() }, ...demoResponses()]);
    form.responseCount += 1;
    write(FORMS_KEY, forms);
    return;
  }
  await maybeAuthedFetch(`/api/forms/${id}/responses`, { method: 'POST', body: JSON.stringify({ answers: raw }) });
}

export async function listResponses(id: string): Promise<FormResponse[]> {
  if (isMockMode) return demoResponses().filter((r) => r.formId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (await authedFetch<{ responses: FormResponse[] }>(`/api/forms/${id}/responses`)).responses;
}
