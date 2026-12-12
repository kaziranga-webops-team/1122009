// ─────────────────────────────────────────────────────────────────────────────
// Community pages: the parts of each community's public card its heads edit.
//
// The fixed facts (name, colours, icon, group) stay in lib/communities/communities.ts. The
// words and links a head keeps current live in Firestore at communities/{slug}
// and are laid over those defaults wherever a community is shown.
// ─────────────────────────────────────────────────────────────────────────────
import type { Community } from '@/lib/communities/communities';

export interface CommunityPage {
  /** Short subject line, e.g. "Cybersecurity". */
  focus?: string;
  /** One or two sentences about the community. */
  line?: string;
  /** Where to join: a WhatsApp group or form link. */
  joinUrl?: string;
  instagramUrl?: string;
  /** The community head, shown as one card on the community's page. */
  headName?: string;
  /** A square photo, https. */
  headPhoto?: string;
  /** A line or two from the head, in their own words. */
  headAbout?: string;
  /** Where to reach them: LinkedIn, Instagram or similar, https. */
  headLink?: string;
  /** Everyone with the Community head role for it in the portal (filled in automatically). */
  heads?: { name: string; photo?: string; line?: string }[];
  updatedAt?: string;
  updatedBy?: string;
}

export const COMMUNITY_PAGE_LIMITS = { focus: 40, line: 220, headName: 60, headAbout: 240 } as const;

/** The fields that are public: what GET /api/communities hands out. */
export const PUBLIC_PAGE_FIELDS = ['focus', 'line', 'joinUrl', 'instagramUrl', 'headName', 'headPhoto', 'headAbout', 'headLink'] as const;


export type ShownCommunity = Community & Pick<CommunityPage, 'joinUrl' | 'instagramUrl' | 'headName' | 'headPhoto' | 'headAbout' | 'headLink' | 'heads'>;

/** The community as it should be shown: saved edits over the built-in defaults. */
export function withPage<T extends Community>(c: T, page?: CommunityPage | null): T & ShownCommunity {
  if (!page) return c;
  return {
    ...c,
    focus: page.focus || c.focus,
    line: page.line || c.line,
    joinUrl: page.joinUrl || undefined,
    instagramUrl: page.instagramUrl || undefined,
    headName: page.headName || undefined,
    headPhoto: page.headPhoto || undefined,
    headAbout: page.headAbout || undefined,
    headLink: page.headLink || undefined,
    heads: page.heads?.length ? page.heads : undefined,
  };
}

/** https only; anything else is dropped rather than rendered as a link. */
export function cleanHttpsUrl(v: unknown): string {
  if (typeof v !== 'string' || !v.trim()) return '';
  try {
    const u = new URL(v.trim());
    return u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}
