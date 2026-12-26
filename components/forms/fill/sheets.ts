import type { FormField } from '@/lib/forms/types';

/** One white sheet of an all-at-once form: a section's heading (if it has one) and everything under it. */
export interface FormSheet {
  key: string;
  section: FormField | null;
  items: FormField[];
}

/** The form cut into sheets, a new one at every section. */
export function sheetsOf(fields: FormField[]): FormSheet[] {
  const sheets: FormSheet[] = [];
  for (const f of fields) {
    if (f.type === 'section') sheets.push({ key: f.id, section: f, items: [] });
    else if (sheets.length) sheets[sheets.length - 1].items.push(f);
    else sheets.push({ key: 'start', section: null, items: [f] });
  }
  return sheets;
}

const SHORT = new Set<FormField['type']>(['short', 'email', 'phone', 'number', 'date', 'dropdown']);
const small = (f?: FormField) => Boolean(f && SHORT.has(f.type) && !f.help && f.label.length <= 32);

/** On wider screens two short questions in a row (name, email) share a line; these are the ones that do. */
export function sideBySide(items: FormField[]): Set<string> {
  const ids = new Set<string>();
  for (let i = 0; i < items.length - 1; i++) {
    if (!small(items[i]) || !small(items[i + 1])) continue;
    ids.add(items[i].id).add(items[i + 1].id);
    i++;
  }
  return ids;
}
