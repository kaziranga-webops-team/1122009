// /api/portal/events: super admins only.
//   DELETE ?id= → remove an event for good, with its registrations
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { ApiError, requireUser, writeAudit } from '@/lib/portal/apiAuth';
import { RegisteredMeanwhile, removeEvent } from '@/lib/portal/removeEvent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(req: Request) {
  try {
    const user = await requireUser(req);
    if (user.role !== 'SUPER_ADMIN') throw new ApiError(403, 'Only a super admin can delete events.');
    const id = new URL(req.url).searchParams.get('id') || '';
    if (!id) throw new ApiError(400, 'Which event?');

    const gone = await removeEvent(supabaseAdmin(), id);
    if (!gone) throw new ApiError(404, 'This event is already gone.');
    await writeAudit({ actor: user, action: 'EVENT_DELETED', target: gone.name, metadata: { eventId: id, registrations: gone.registrations } });
    // The home page lists events; it drops this one now rather than within five minutes.
    revalidatePath('/');
    return NextResponse.json({ registrations: gone.registrations });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    if (e instanceof RegisteredMeanwhile) return NextResponse.json({ error: 'Someone registered just now, so it is still here. Try again.' }, { status: 409 });
    console.error('[events] delete failed', e);
    return NextResponse.json({ error: 'The event was not removed. Please try again.' }, { status: 500 });
  }
}
