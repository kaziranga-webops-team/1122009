// ─────────────────────────────────────────────────────────────────────────────
// Form rules shared by the browser and the server: which questions show,
// whether an answer is acceptable, and whether a form is taking responses.
// The server runs the same checks again, so a hand-made request cannot slip
// an empty required answer or a closed form past it.
// ─────────────────────────────────────────────────────────────────────────────
import type { AnswerValue, Answers, FieldType, FormAvailability, FormDoc, FormField, FormSettings } from './types';

export const FORM_LIMITS = { title: 120, description: 600, label: 200, help: 240, option: 120, options: 40, fields: 60, text: 2000 } as const;

/** The builder's question menu: a plain name and one line on when to use it. */
export const FIELD_TYPES: { type: FieldType; label: string; hint: string }[] = [
  { type: 'short', label: 'Short answer', hint: 'A name, a team name, one line' },
  { type: 'long', label: 'Paragraph', hint: 'Ideas, feedback, a few sentences' },
  { type: 'choice', label: 'Pick one', hint: 'A few options, one answer' },
  { type: 'multi', label: 'Pick any', hint: 'Tick all that apply' },
  { type: 'dropdown', label: 'Dropdown', hint: 'A long list, one answer' },
  { type: 'yesno', label: 'Yes or no', hint: 'A quick two-way answer' },
  { type: 'email', label: 'Email', hint: 'Checked as an email address' },
  { type: 'phone', label: 'Phone', hint: 'A 10-digit mobile number' },
  { type: 'number', label: 'Number', hint: 'With an optional range' },
  { type: 'rating', label: 'Stars', hint: 'One to five stars' },
  { type: 'scale', label: 'Scale', hint: 'Zero to ten, with words at the ends' },
  { type: 'date', label: 'Date', hint: 'Pick a day' },
  { type: 'link', label: 'Link', hint: 'A drive folder, repo or video' },
  { type: 'consent', label: 'Agreement', hint: 'One tick box: I agree to…' },
  { type: 'section', label: 'Section', hint: 'A heading that starts a new part' },
  { type: 'statement', label: 'Note', hint: 'Text between questions, no answer' },
];

export const DEFAULT_SETTINGS: FormSettings = {
  // Every question at a glance, like Google Forms: members asked for this;
  // one at a time is a choice in Settings for short, playful forms.
  layout: 'page',
  colour: 'cream',
  requireSignIn: true,
  oneResponsePerPerson: true,
  closesAt: null,
  responseLimit: null,
  thankYouTitle: 'Thank you!',
  thankYouMessage: 'Your response is in. We will be in touch.',
  thankYouLink: null,
  eventId: null,
  googleForm: null,
};

/** Sections and notes shape the form; they take no answer. */
export const isLayout = (t: FieldType) => t === 'section' || t === 'statement';

let seq = 0;
export const newId = (prefix = 'q') => `${prefix}_${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** A fresh question of a type, with sensible starting words. */
export function newField(type: FieldType): FormField {
  const f: FormField = { id: newId(), type, label: '', required: !isLayout(type) };
  if (type === 'choice' || type === 'multi' || type === 'dropdown') f.options = ['Option 1', 'Option 2'];
  if (type === 'scale') Object.assign(f, { min: 0, max: 10, minLabel: 'Not likely', maxLabel: 'Very likely' });
  if (type === 'statement') f.label = 'A note for people filling this in';
  if (type === 'section') f.label = 'New section';
  if (type === 'consent') f.label = 'I agree that the organisers may use these details to run this event.';
  return f;
}

/** Questions whose answer can decide whether a later one is asked. */
export const CONDITION_TYPES: FieldType[] = ['choice', 'multi', 'dropdown', 'yesno'];

/** The same question as another kind: its words stay, and so does whatever still fits. */
export function asKind(f: FormField, type: FieldType): FormField {
  const fresh = newField(type);
  const words = f.type === 'short' || f.type === 'email' || f.type === 'phone';
  return {
    ...fresh,
    id: f.id,
    label: f.label || fresh.label,
    help: f.help,
    required: isLayout(type) ? false : isLayout(f.type) ? true : f.required,
    ...(fresh.options && f.options?.length ? { options: f.options } : {}),
    ...(words && f.prefill && (type === 'short' || type === 'email' || type === 'phone') ? { prefill: f.prefill } : {}),
    showIf: f.showIf ?? null,
  };
}

/** After moving or removing questions: "only ask this if" needs an earlier question to look at, so ones without it are always asked. */
export function tidyConditions(fields: FormField[]): FormField[] {
  const earlier = new Set<string>();
  return fields.map((f) => {
    const kept = !f.showIf || earlier.has(f.showIf.fieldId) ? f : { ...f, showIf: null };
    if (CONDITION_TYPES.includes(f.type)) earlier.add(f.id);
    return kept;
  });
}

const isEmpty = (v: AnswerValue | undefined) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/** Is this question asked, given the answers so far? Hidden ones are skipped and not sent. */
export function isVisible(field: FormField, answers: Answers): boolean {
  const cond = field.showIf;
  if (!cond?.fieldId) return true;
  const v = answers[cond.fieldId];
  if (Array.isArray(v)) return v.includes(cond.equals);
  if (typeof v === 'boolean') return (v ? 'Yes' : 'No') === cond.equals;
  return String(v ?? '') === cond.equals;
}

export const visibleFields = (form: Pick<FormDoc, 'fields'>, answers: Answers) => form.fields.filter((f) => isVisible(f, answers));

/** The questions that take an answer (notes do not). */
export const answerable = (fields: FormField[]) => fields.filter((f) => !isLayout(f.type));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const URL_RE = /^https?:\/\/[^\s.]+\.[^\s]{2,}/i;

/**
 * What is wrong with this answer, in words for the person filling it in, or
 * null when it is fine. Forgiving where it can be (Postel): spaces and dashes
 * in phone numbers are fine, a link without https:// is fixed by `normalise`.
 */
export function problemWith(field: FormField, value: AnswerValue | undefined): string | null {
  if (isLayout(field.type)) return null;
  if (field.type === 'consent') return field.required && value !== true ? 'Tick the box to agree before you send.' : null;
  if (isEmpty(value)) return field.required ? 'This one needs an answer.' : null;
  const s = typeof value === 'string' ? value.trim() : '';
  switch (field.type) {
    case 'short':
    case 'long': {
      const max = field.maxLength || FORM_LIMITS.text;
      return s.length > max ? `Keep it under ${max} characters.` : null;
    }
    case 'email':
      return EMAIL.test(s) ? null : 'That does not look like an email address.';
    case 'phone':
      return /^(\+?91)?[6-9]\d{9}$/.test(s.replace(/[\s()-]/g, '')) ? null : 'Enter a 10-digit mobile number.';
    case 'link':
      return URL_RE.test(s) ? null : 'Paste a full link, starting with https://';
    case 'number': {
      const n = typeof value === 'number' ? value : Number(s);
      if (!Number.isFinite(n)) return 'Enter a number.';
      if (field.min !== undefined && n < field.min) return `The smallest allowed is ${field.min}.`;
      if (field.max !== undefined && n > field.max) return `The largest allowed is ${field.max}.`;
      return null;
    }
    case 'multi':
      if (field.maxPicks && Array.isArray(value) && value.length > field.maxPicks) return `Pick up to ${field.maxPicks}.`;
      return null;
    default:
      return null;
  }
}

/** Tidies an answer before it is checked and saved. */
export function normalise(field: FormField, value: AnswerValue | undefined): AnswerValue {
  if (value === undefined) return null;
  if (typeof value === 'string') {
    const s = value.trim();
    if (field.type === 'link' && s && !/^https?:\/\//i.test(s)) return `https://${s}`;
    if (field.type === 'number') return s === '' ? null : Number(s);
    return s;
  }
  return value;
}

/** Every problem in a whole submission, keyed by question id. Hidden questions are ignored. */
export function problemsIn(form: Pick<FormDoc, 'fields'>, answers: Answers): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of visibleFields(form, answers)) {
    const p = problemWith(f, normalise(f, answers[f.id]));
    if (p) out[f.id] = p;
  }
  return out;
}

/** Is the form taking responses right now, and if not, why? */
export function availability(form: Pick<FormDoc, 'status' | 'settings' | 'responseCount'>, now = Date.now()): FormAvailability {
  if (form.status === 'DRAFT') return 'draft';
  if (form.status === 'CLOSED') return 'closed';
  if (form.settings.closesAt && new Date(form.settings.closesAt).getTime() <= now) return 'past-deadline';
  // Google keeps the answers to its own forms, so our count says nothing about them.
  if (!form.settings.googleForm && form.settings.responseLimit && form.responseCount >= form.settings.responseLimit) return 'full';
  return 'open';
}

/** An answer as plain text, for the responses table and the CSV. */
export function answerText(v: AnswerValue | undefined): string {
  if (v === undefined || v === null) return '';
  if (Array.isArray(v)) return v.join(', ');
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return String(v);
}
