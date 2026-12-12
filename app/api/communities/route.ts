// GET /api/communities — what each community's heads have set, keyed by slug:
// the portal editor (Firestore) and the heads' Google Sheet "About" tab. For
// the head and links the sheet wins when it has a value, since it is where
// heads manage their community. Public: it is what the pages show anyone.
import { NextResponse } from 'next/server';
import { getWorkspace } from '@/lib/communities/communitySheet';
import { adminDb } from '@/lib/portal/firebase/admin';
import { PUBLIC_PAGE_FIELDS, type CommunityPage } from '@/lib/portal/communityPages';

export const runtime = 'nodejs';
export const revalidate = 300;

export async function GET() {
  const pages: Record<string, CommunityPage> = {};
  const { about } = await getWorkspace();
  const merge = () => {
    for (const [slug, a] of Object.entries(about)) {
      const p = (pages[slug] ??= {});
      for (const [k, v] of Object.entries(a) as [string, string | undefined][]) if (v && typeof v === "string") (p as Record<string, unknown>)[k] = v;
    }
    return NextResponse.json(pages);
  };
  if (!adminDb) return merge();
  try {
    const snap = await adminDb.collection('communities').get();
    snap.forEach((d) => {
      const data = d.data() as CommunityPage;
      // only the public fields; who edited it and when stay on the server
      const page: CommunityPage = {};
      for (const k of PUBLIC_PAGE_FIELDS) if (data[k]) page[k] = data[k];
      pages[d.id] = page;
    });
    // Community heads, straight from the portal roles: assign someone and they appear.
    const [heads, profiles] = await Promise.all([
      adminDb.collection('users').where('role', '==', 'COMMUNITY_HEAD').get(),
      adminDb.collection('publicProfiles').get(),
    ]);
    const lineOf = new Map(profiles.docs.map((d) => [d.id, String((d.data() as { headline?: string }).headline || '')]));
    heads.forEach((d) => {
      const u = d.data() as { name?: string; avatarUrl?: string; communitySlugs?: string[]; isAccessRevoked?: boolean };
      if (u.isAccessRevoked || !u.name) return;
      for (const slug of u.communitySlugs ?? []) {
        const p = (pages[slug] ??= {});
        (p.heads ??= []).push({ name: u.name, photo: u.avatarUrl || undefined, line: lineOf.get(d.id) || undefined });
      }
    });
    return merge();
  } catch (e) {
    console.error('[communities]', e);
    return merge();
  }
}
