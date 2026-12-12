import type { FieldConfig } from '@/lib/portal/contentFields';
import type { ContentRow } from '@/lib/portal/contentClient';
import { FIRST_TENURE } from '@/lib/council/council';

/** '' for text, false for booleans — never undefined, so inputs stay controlled. */
export function blankRow(fields: FieldConfig[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.name, f.type === 'boolean' ? false : '']));
}

const pad = (n: number) => String(n).padStart(2, '0');

/** A stored instant as the editor's date-and-time value, in the browser's time. */
export function toLocalInput(iso: unknown): string {
  if (!iso) return '';
  const d = new Date(String(iso));
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** The council year after this one: '2026-27' → '2027-28'. */
export function nextTenure(t: string): string {
  const start = Number(t.slice(0, 4)) + 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export const tenureOfRow = (row: ContentRow) => String(row.tenure || '').trim() || FIRST_TENURE;

/** A stored date as people read it, in Indian time: "12 Jul 2026". */
export function showDate(value: unknown): string {
  const t = new Date(String(value));
  if (Number.isNaN(t.getTime())) return String(value);
  return t.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
}

/** The same with the time: "12 Jul 2026, 7:00 pm". */
export function showDateTime(value: unknown): string {
  const t = new Date(String(value));
  if (Number.isNaN(t.getTime())) return String(value);
  return t.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** "youtube.com" for a YouTube link: enough to tell links apart in a cell. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'Link';
  }
}

/** Fields that hold a picture's link, shown as the picture itself. */
export const isPictureField = (f: FieldConfig) => f.type === 'image' || /^(image_url|poster)$/.test(f.name);

/** How wide each kind of column is in the sheet. */
export function columnWidth(f: FieldConfig, headline: boolean): string {
  if (headline) return '15rem';
  switch (f.type) {
    case 'textarea':
      return '19rem';
    case 'datetime':
      return '15rem';
    case 'image':
      return '17rem';
    case 'boolean':
    case 'number':
      return '7rem';
    case 'select':
      return '11.5rem';
    case 'date':
      return '10rem';
    default:
      return '12.5rem';
  }
}
