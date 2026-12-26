// GET /api/communities — what each community's heads have set, keyed by slug:
// the portal editor (Firestore) and the heads' Google Sheet "About" tab. For
// the head and links the sheet wins when it has a value, since it is where
// heads manage their community. Public: it is what the pages show anyone.
import { NextResponse } from 'next/server';
import { keepLastGood } from '@/lib/content/lastGood';
import { getWorkspace } from '@/lib/communities/communitySheet';
import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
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
  if (adminConfigError()) return merge();
  const fromDatabase = async () => {
    const db = supabaseAdmin();
    const { data: rows, error } = await db.from('community_pages').select('*');
    if (error) throw error;
    (rows ?? []).forEach((r) => {
      const data = {
        focus: r.focus, line: r.line, joinUrl: r.join_url, instagramUrl: r.instagram_url,
        headName: r.head_name, headAbout: r.head_about, headPhoto: r.head_photo, headLink: r.head_link,
      } as CommunityPage;
      // only the public fields; who edited it and when stay on the server
      const page: CommunityPage = {};
      for (const k of PUBLIC_PAGE_FIELDS) if (data[k]) page[k] = data[k];
      pages[r.slug] = page;
    });
    // Community heads, straight from the portal roles: assign someone and they appear.
    const [heads, profiles] = await Promise.all([
      db.from('profiles').select('id, name, avatar_url, community_slugs, is_access_revoked').eq('role', 'COMMUNITY_HEAD'),
      db.from('public_profiles').select('user_id, headline'),
    ]);
    if (heads.error) throw heads.error;
    const lineOf = new Map((profiles.data ?? []).map((p) => [p.user_id as string, String(p.headline || '')]));
    (heads.data ?? []).forEach((u) => {
      if (u.is_access_revoked || !u.name) return;
      for (const slug of (u.community_slugs as string[]) ?? []) {
        const p = (pages[slug] ??= {});
        (p.heads ??= []).push({ name: u.name, photo: u.avatar_url || undefined, line: lineOf.get(u.id) || undefined });
      }
    });
  };
  await keepLastGood(fromDatabase(), undefined);
  return merge();
}
