/**
 * Dates as they come out of Firestore are not always clean: older events can
 * have an empty or hand-typed start, and some fields are Firestore Timestamps
 * rather than ISO strings. `Intl.DateTimeFormat.format()` throws on an invalid
 * date, and one such event used to take the whole organiser events page down.
 * Format stored dates through these helpers instead.
 */

/** A real Date from a stored value, or null when it is missing or unreadable. */
export function toDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'object') {
    const v = value as { toDate?: () => Date; seconds?: number };
    if (typeof v.toDate === 'function') return toDate(v.toDate());
    if (typeof v.seconds === 'number') return toDate(new Date(v.seconds * 1000));
    return null;
  }
  const d = new Date(value as string | number);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** `fmt.format(value)` when the value is a readable date, otherwise `fallback`. */
export function formatDateWith(fmt: Intl.DateTimeFormat, value: unknown, fallback = ''): string {
  const d = toDate(value);
  return d ? fmt.format(d) : fallback;
}
