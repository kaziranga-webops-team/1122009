import { NextRequest, NextResponse } from 'next/server';
import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
import { isIITMEmail } from '@/lib/portal/utils/emailValidation';
import { lookupAllocation } from '@/lib/auth/allocations';

export async function POST(req: NextRequest) {
  try {
    // Verify auth token from header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');

    const configError = adminConfigError();
    if (configError) {
      return NextResponse.json({ error: `Server is not configured: ${configError}` }, { status: 503 });
    }
    const db = supabaseAdmin();

    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth.user) return NextResponse.json({ error: 'Your session has expired. Sign in again.' }, { status: 401 });
    const initiatorUid = auth.user.id;
    const initiatorEmail = auth.user.email;

    if (!initiatorEmail) {
      return NextResponse.json({ error: 'Could not determine your email address.' }, { status: 400 });
    }

    const body = await req.json();
    const {
      teammateEmails,
      eventId,
      mainEventId,
      tenureId,
      teamRegistrationId,
    } = body;

    if (!teammateEmails || !Array.isArray(teammateEmails) || teammateEmails.length === 0) {
      return NextResponse.json({ error: 'No teammate emails provided.' }, { status: 400 });
    }

    if (!eventId || !teamRegistrationId) {
      return NextResponse.json({ error: 'Missing required fields (eventId, teamRegistrationId).' }, { status: 400 });
    }

    // Ids become parts of a database path: plain ids only.
    const ID = /^[A-Za-z0-9_-]{1,120}$/;
    const tenure = String(tenureId || '2026-2027');
    const main = String(mainEventId || 'communityDayAug26');
    if (![eventId, teamRegistrationId, tenure, main].every((v) => ID.test(String(v)))) {
      return NextResponse.json({ error: 'That event or team could not be found.' }, { status: 400 });
    }
    if (teammateEmails.length > 10) {
      return NextResponse.json({ error: 'Invite at most 10 teammates at a time.' }, { status: 400 });
    }

    // Only a member of the house may invite, and only to a team they lead.
    // Names come from the database, never from the request: they are printed in
    // a notification to someone else, which must not say whatever a sender likes.
    const [{ data: me }, { data: team }, { data: event }] = await Promise.all([
      db.from('profiles').select('name, is_access_revoked').eq('id', initiatorUid).maybeSingle(),
      db.from('registrations').select('user_id, event_id').eq('id', teamRegistrationId).maybeSingle(),
      db.from('house_events').select('name').eq('id', eventId).maybeSingle(),
    ]);
    if (!me || me.is_access_revoked) {
      return NextResponse.json({ error: 'Only members of the house can invite teammates.' }, { status: 403 });
    }
    // Only the person who holds the team's registration may invite to it.
    if (!team || team.user_id !== initiatorUid || team.event_id !== eventId) {
      return NextResponse.json({ error: 'Only the team leader can invite teammates.' }, { status: 403 });
    }
    const inviterName = String(me.name || '').trim() || initiatorEmail;
    const eventName = String(event?.name || '').trim() || 'your event';

    /** Invites one teammate; returns why not, or null when it was sent. */
    const invite = async (cleanEmail: string): Promise<string | null> => {
      if (cleanEmail === initiatorEmail.toLowerCase()) return 'You cannot invite yourself.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return 'Not a valid email address.';
      if (!isIITMEmail(cleanEmail)) return 'Must be an IITM study email (@...study.iitm.ac.in).';

      const [allocation, invites, regs, profile] = await Promise.all([
        lookupAllocation(cleanEmail),
        db
          .from('team_invitations')
          .select('id')
          .eq('event_id', eventId)
          .eq('invitee_email', cleanEmail)
          .eq('team_registration_id', teamRegistrationId)
          .in('status', ['PENDING', 'ACCEPTED']),
        db.from('registrations').select('id').eq('event_id', eventId).ilike('email_snapshot', cleanEmail.replace(/[\\%_]/g, '\\$&')).eq('status', 'CONFIRMED'),
        db.from('profiles').select('id').eq('email', cleanEmail).maybeSingle(),
      ]);
      if (allocation.status === 'UNCONFIGURED' || allocation.status === 'ERROR') return allocation.message;
      if (allocation.status !== 'APPROVED') return 'Not listed under Kaziranga House in the allocation sheet.';
      if (invites.error || regs.error) return 'Could not be checked. Try again.';
      if (invites.data?.length) return 'Already invited to this team.';
      if (regs.data?.length) return 'Already registered for this event.';

      const inviteeUserId = (profile.data?.id as string | undefined) ?? null;
      const { data: invitation, error: inviteError } = await db
        .from('team_invitations')
        .insert({
          team_registration_id: teamRegistrationId,
          event_id: eventId,
          main_event_id: main,
          tenure_id: tenure,
          inviter_user_id: initiatorUid,
          inviter_name: inviterName,
          inviter_email: initiatorEmail.toLowerCase(),
          invitee_email: cleanEmail,
          invitee_user_id: inviteeUserId,
          status: 'PENDING',
          event_name: eventName,
        })
        .select('id')
        .single();
      if (inviteError) {
        console.error('[API /team/invite] invitation not saved', inviteError);
        return 'The invitation could not be saved. Try again.';
      }

      const { error: noticeError } = await db.from('notifications').insert({
        audience: 'PERSON',
        ...(inviteeUserId ? { user_id: inviteeUserId } : { email: cleanEmail }),
        title: `Team Invitation: ${eventName}`,
        message: `${inviterName} has invited you to join their team for "${eventName}". Open to accept or decline.`,
        type: 'TEAM_INVITE',
        link_url: `/team-invitation/${invitation.id}`,
        read: false,
        team_invitation_id: invitation.id,
      });
      // The invitation itself is saved and shows on their event; only the notice is missing.
      if (noticeError) console.error('[API /team/invite] notice not sent', noticeError);
      return null;
    };

    // All teammates at once (ten at most), each address once.
    const emails = Array.from(new Set<string>(teammateEmails.map((e: unknown) => String(e ?? '').trim().toLowerCase())));
    const outcomes = await Promise.all(emails.map(async (email) => ({ email, problem: await invite(email) })));
    const errors = outcomes.filter((o) => o.problem).map((o) => `${o.email}: ${o.problem}`);
    const created = outcomes.filter((o) => !o.problem).map((o) => o.email);

    return NextResponse.json({
      success: true,
      created,
      errors,
      message: created.length > 0
        ? `Invitations sent to ${created.length} teammate(s).${errors.length > 0 ? ` ${errors.length} failed.` : ''}`
        : 'No invitations were sent.',
    });
  } catch (err) {
    console.error('[API /team/invite] Error:', err);
    return NextResponse.json(
      { error: 'Could not send the invitations. Try again.' },
      { status: 500 }
    );
  }
}
