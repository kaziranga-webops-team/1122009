// The house's WhatsApp community link, for house admins and super admins.
//   GET → { url }      PUT { url } → { url }      ("" takes the link away)
import { NextResponse } from 'next/server';
import { cleanWhatsappUrl, WHATSAPP_KEY, whatsappCommunity } from '@/lib/communities/whatsappCommunity';
import { ApiError, requireUser, writeAudit } from '@/lib/portal/apiAuth';
import { canEditWhatsappCommunity } from '@/lib/portal/permissions';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requireEditor(req: Request) {
  const user = await requireUser(req);
  if (!canEditWhatsappCommunity(user.role)) throw new ApiError(403, 'Only house admins can change the WhatsApp community link.');
  return user;
}

function fail(e: unknown, message: string) {
  if (e instanceof ApiError) return e.response;
  console.error('[portal/whatsapp-community]', e);
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET(req: Request) {
  try {
    await requireEditor(req);
    return NextResponse.json({ url: await whatsappCommunity() });
  } catch (e) {
    return fail(e, 'Could not load the WhatsApp community link.');
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireEditor(req);
    const body = (await req.json().catch(() => ({}))) as { url?: unknown };
    const typed = typeof body.url === 'string' ? body.url.trim() : '';
    const url = cleanWhatsappUrl(typed);
    if (typed && !url) throw new ApiError(400, 'Paste the invite link from WhatsApp. It starts with https://chat.whatsapp.com/');
    const { error } = await supabaseAdmin().from('site_settings').upsert({ key: WHATSAPP_KEY, value: { url } });
    if (error) throw error;
    await writeAudit({ actor: user, action: 'WHATSAPP_COMMUNITY_SAVED', target: url ? 'Link saved' : 'Link removed' });
    return NextResponse.json({ url });
  } catch (e) {
    return fail(e, 'Could not save the WhatsApp community link.');
  }
}
