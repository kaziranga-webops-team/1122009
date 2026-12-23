// Supabase answers at most 1,000 rows a request, without saying it left any
// out. Only work that must see everything (points, one event's register, a
// form's answers) reads page by page through here. Screens that list people or
// registrations show the latest RECENT_ROWS; the full tables are in Supabase.

/** How many of the latest rows a portal list shows. */
export const RECENT_ROWS = 300;
/** Supabase's own limit for one answer. */
export const PAGE_ROWS = 1000;
/** Pages asked for at the same time once a list proves long. */
const AT_ONCE = 4;

interface Answer<T> {
  data: T[] | null;
  error: { message: string } | null;
}

/**
 * Every row of a query. `page` builds the query afresh for each range and must
 * end in a fixed order (add the id last), or rows could repeat between pages.
 */
export async function everyRow<T = Record<string, unknown>>(page: (from: number, to: number) => PromiseLike<Answer<T>>): Promise<Answer<T>> {
  const first = await page(0, PAGE_ROWS - 1);
  if (first.error || (first.data?.length ?? 0) < PAGE_ROWS) return first;
  const rows = [...(first.data ?? [])];
  for (let at = 1; ; at += AT_ONCE) {
    const next = await Promise.all(Array.from({ length: AT_ONCE }, (_, i) => page((at + i) * PAGE_ROWS, (at + i + 1) * PAGE_ROWS - 1)));
    for (const p of next) {
      if (p.error) return p;
      rows.push(...(p.data ?? []));
      if ((p.data?.length ?? 0) < PAGE_ROWS) return { data: rows, error: null };
    }
  }
}
