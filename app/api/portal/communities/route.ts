// PUT /api/portal/communities — a head (or an admin/RC) saves a community's
// public card: its focus line, description and links.
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { ApiError, requireUser, writeAudit } from '@/lib/portal/apiAuth';
import { canManageCommunity } from '@/lib/portal/permissions';
import { communityBySlug } from '@/lib/communities/communities';
import { cleanHttpsUrl, COMMUNITY_PAGE_LIMITS } from '@/lib/portal/communityPages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export async function PUT(req: Request) {
  try {
    const user = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const slug = str(body.slug);
    const community = communityBySlug(slug);
    if (!community) throw new ApiError(400, 'Unknown community.');
    if (!canManageCommunity(user, slug)) throw new ApiError(403, `You do not run ${community.name}.`);

    const focus = str(body.focus);
    const line = str(body.line);
    if (focus.length > COMMUNITY_PAGE_LIMITS.focus) throw new ApiError(400, `Keep the focus under ${COMMUNITY_PAGE_LIMITS.focus} characters.`);
    if (line.length > COMMUNITY_PAGE_LIMITS.line) throw new ApiError(400, `Keep the description under ${COMMUNITY_PAGE_LIMITS.line} characters.`);

    const joinUrl = cleanHttpsUrl(body.joinUrl);
    const instagramUrl = cleanHttpsUrl(body.instagramUrl);
    if (str(body.joinUrl) && !joinUrl) throw new ApiError(400, 'The join link must start with https://');
    if (str(body.instagramUrl) && !instagramUrl) throw new ApiError(400, 'The Instagram link must start with https://');

    const headName = str(body.headName);
    const headAbout = str(body.headAbout);
    const headPhoto = cleanHttpsUrl(body.headPhoto);
    const headLink = cleanHttpsUrl(body.headLink);
    if (headName.length > COMMUNITY_PAGE_LIMITS.headName) throw new ApiError(400, `Keep the head's name under ${COMMUNITY_PAGE_LIMITS.headName} characters.`);
    if (headAbout.length > COMMUNITY_PAGE_LIMITS.headAbout) throw new ApiError(400, `Keep the head's note under ${COMMUNITY_PAGE_LIMITS.headAbout} characters.`);
    if (str(body.headPhoto) && !headPhoto) throw new ApiError(400, 'The photo link must start with https://');
    if (str(body.headLink) && !headLink) throw new ApiError(400, 'The profile link must start with https://');

    const { error } = await supabaseAdmin().from('community_pages').upsert({
      slug,
      focus,
      line,
      join_url: joinUrl,
      instagram_url: instagramUrl,
      head_name: headName,
      head_about: headAbout,
      head_photo: headPhoto,
      head_link: headLink,
      updated_by: user.uid,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    revalidatePath('/api/communities');
    await writeAudit({ actor: user, action: 'COMMUNITY_PAGE_UPDATED', target: community.name, metadata: { slug } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    console.error('[portal/communities]', e);
    return NextResponse.json({ error: 'Could not save the community page.' }, { status: 500 });
  }
}
