// ─────────────────────────────────────────────────────────────────────────────
// Who an event is organised by, for the credit on its page: the community
// picked in "Organised by" (communitySlug), then anyone added under "Also
// credit" (organisers: regions, communities, people). Nobody named means
// the house itself.
// ─────────────────────────────────────────────────────────────────────────────
import { communityBySlug } from '@/lib/communities/communities';
import type { EventItem, EventOrganiser, OrganiserKind } from '@/types/portal';

export const ORGANISER_KINDS: { id: OrganiserKind; label: string }[] = [
  { id: 'REGION', label: 'Region' },
  { id: 'COMMUNITY', label: 'Community' },
  { id: 'PERSON', label: 'Person' },
];

/** "Delhi" → "Delhi Region"; names already ending in "Region" stay as they are. */
export const regionName = (r: string) => (/region$/i.test(r.trim()) ? r.trim() : `${r.trim()} Region`);

export type Credit = EventOrganiser | { kind: 'HOUSE'; name: string };

export function organisersOf(event: Pick<EventItem, 'communitySlug' | 'organisers'>): Credit[] {
  const out: Credit[] = [];
  const seen = new Set<string>();
  const add = (c: Credit) => {
    const key = `${c.kind}:${c.name.toLowerCase()}`;
    if (!c.name.trim() || seen.has(key)) return;
    seen.add(key);
    out.push(c);
  };
  const community = event.communitySlug ? communityBySlug(event.communitySlug) : undefined;
  if (community) add({ kind: 'COMMUNITY', name: community.name });
  for (const o of event.organisers ?? []) add(o.kind === 'REGION' ? { ...o, name: regionName(o.name) } : o);
  return out.length ? out : [{ kind: 'HOUSE', name: 'Kaziranga House' }];
}
