'use server';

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
      eventName,
      teamRegistrationId,
      inviterName,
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
    const { data: me } = await db.from('profiles').select('is_access_revoked').eq('id', initiatorUid).maybeSingle();
    if (!me || me.is_access_revoked) {
      return NextResponse.json({ error: 'Only members of the house can invite teammates.' }, { status: 403 });
    }
    const { data: team } = await db.from('registrations').select('user_id, event_id').eq('id', teamRegistrationId).maybeSingle();
    if (!team || team.user_id !== initiatorUid || team.event_id !== eventId) {
      return NextResponse.json({ error: 'Only the team leader can invite teammates.' }, { status: 403 });
    }

    const errors: string[] = [];
    const created: string[] = [];

    for (const email of teammateEmails) {
      const cleanEmail = email.trim().toLowerCase();

      // Validation: Cannot invite self
      if (cleanEmail === initiatorEmail.toLowerCase()) {
        errors.push(`${cleanEmail}: You cannot invite yourself.`);
        continue;
      }

      // Teammates must be IITM study accounts allocated to Kaziranga House in the Google Sheet.
      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        errors.push(`${email}: Not a valid email address.`);
        continue;
      }
      if (!isIITMEmail(cleanEmail)) {
        errors.push(`${cleanEmail}: Must be an IITM study email (@...study.iitm.ac.in).`);
        continue;
      }
      const allocation = await lookupAllocation(cleanEmail);
      if (allocation.status === 'UNCONFIGURED' || allocation.status === 'ERROR') {
        errors.push(`${cleanEmail}: ${allocation.message}`);
        continue;
      }
      if (allocation.status !== 'APPROVED') {
        errors.push(`${cleanEmail}: Not listed under Kaziranga House in the allocation sheet.`);
        continue;
      }

      // Validation: Check for duplicate invitation
      const { data: existingInvites } = await db
        .from('team_invitations')
        .select('id')
        .eq('event_id', eventId)
        .eq('invitee_email', cleanEmail)
        .eq('team_registration_id', teamRegistrationId)
        .in('status', ['PENDING', 'ACCEPTED']);

      if (existingInvites?.length) {
        errors.push(`${cleanEmail}: Already invited to this team.`);
        continue;
      }

      // Validation: Check if already registered for this event (individual or another team)
      const { data: existingRegs } = await db
        .from('registrations')
        .select('id')
        .eq('event_id', eventId)
        .ilike('email_snapshot', cleanEmail)
        .eq('status', 'CONFIRMED');

      if (existingRegs?.length) {
        errors.push(`${cleanEmail}: Already registered for this event.`);
        continue;
      }

      // Look up invitee userId (might not exist if they haven't signed in yet)
      const { data: invitee } = await db.from('profiles').select('id').eq('email', cleanEmail).maybeSingle();
      const inviteeUserId = (invitee?.id as string | undefined) ?? null;

      // Create the team invitation
      const { data: invitation, error: inviteError } = await db
        .from('team_invitations')
        .insert({
          team_registration_id: teamRegistrationId,
          event_id: eventId,
          main_event_id: main,
          tenure_id: tenure,
          inviter_user_id: initiatorUid,
          inviter_name: inviterName || 'Team Initiator',
          inviter_email: initiatorEmail.toLowerCase(),
          invitee_email: cleanEmail,
          invitee_user_id: inviteeUserId,
          status: 'PENDING',
          event_name: eventName || 'Event',
        })
        .select('id')
        .single();
      if (inviteError) throw inviteError;

      // Create notification for the invitee
      const { error: noticeError } = await db.from('notifications').insert({
        audience: 'PERSON',
        ...(inviteeUserId ? { user_id: inviteeUserId } : { email: cleanEmail }),
        title: `Team Invitation: ${eventName || 'Event'}`,
        message: `${inviterName || initiatorEmail} has invited you to join their team for "${eventName || 'an event'}". Open to accept or decline.`,
        type: 'TEAM_INVITE',
        link_url: `/team-invitation/${invitation.id}`,
        read: false,
        team_invitation_id: invitation.id,
      });
      if (noticeError) throw noticeError;

      created.push(cleanEmail);
    }

    return NextResponse.json({
      success: true,
      created,
      errors,
      message: created.length > 0
        ? `Invitations sent to ${created.length} teammate(s).${errors.length > 0 ? ` ${errors.length} failed.` : ''}`
        : 'No invitations were sent.',
    });
  } catch (err: any) {
    console.error('[API /team/invite] Error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
