import type { AccountCardUser, Rank } from './types';

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return ((parts[0][0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '')).toUpperCase();
}

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function since(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }).toUpperCase();
}

export function rankOf(u: AccountCardUser): Rank {
  if (u.leadership || u.role === 'ADMIN' || u.role === 'SUPER_ADMIN') return 'leader';
  if (u.role === 'RC') return 'rc';
  if (u.role === 'COMMUNITY_HEAD') return 'head';
  return 'member';
}
