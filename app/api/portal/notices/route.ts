// ─────────────────────────────────────────────────────────────────────────────
// POST /api/portal/notices — notifications addressed to other people.
//
// The browser says what happened (see lib/portal/notices.ts). This route reads
// the records itself, checks the caller's part in it — the event's organiser,
// the invitee, the team member — and writes the notifications with the
// server's key. Titles, messages and recipients never come from the request.
//
// Notices that could be sent twice (a retried request, two tabs) use fixed
// ids, so the second write is ignored.
// ─────────────────────────────────────────────────────────────────────────────
import { everyRow } from '@/lib/core/everyRow';
import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { EVENT, fromRow, notificationToRow } from '@/lib/portal/db/map';
import { ApiError, requireUser, writeAudit, type AuthedUser } from '@/lib/portal/apiAuth';
import { canManageCommunity, canUsePortalAdmin } from '@/lib/portal/permissions';
import type { EventPath, Notice } from '@/lib/portal/notices';
import type { EventItem } from '@/types/portal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SEGMENT = /^[A-Za-z0-9_-]{1,128}$/;

/** The id of the event (or sub-event) a notice is about. */
function eventIdOf(p: EventPath | undefined): string {
  if (!p || ![p.tenureId, p.mainEventId, p.eventId].every((s) => typeof s === 'string' && SEGMENT.test(s))) {
    throw new ApiError(400, 'Invalid event reference.');
  }
  if (p.subEventId && !SEGMENT.test(p.subEventId)) throw new ApiError(400, 'Invalid event reference.');
  return p.subEventId || p.eventId;
}

async function loadEvent(db: SupabaseClient, p: EventPath | undefined) {
  const id = eventIdOf(p);
  const { data, error } = await db.from('house_events').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError(404, 'That event no longer exists.');
  return { id, data: fromRow<EventItem>(EVENT, data) as unknown as Record<string, unknown> };
}

type Reg = { id: string; user_id: string; status: string; team_id: string | null; team_role: string | null; team_name: string | null; name_snapshot: string; event_title: string | null };

async function registrationsFor(db: SupabaseClient, eventId: string, filter: { status?: string; teamId?: string } = {}): Promise<Reg[]> {
  const { data, error } = await everyRow<Reg>((from, to) => {
    let q = db.from('registrations').select('id, user_id, status, team_id, team_role, team_name, name_snapshot, event_title').eq('counted_event_id', eventId);
    if (filter.status) q = q.eq('status', filter.status);
    if (filter.teamId) q = q.eq('team_id', filter.teamId);
    return q.order('id').range(from, to);
  });
  if (error) throw error;
  return data ?? [];
}

/** Admins and RCs organise every event; a head only their communities'. */
function assertOrganiser(user: AuthedUser, event: Record<string, unknown>) {
  const slug = typeof event.communitySlug === 'string' ? event.communitySlug : null;
  if (canUsePortalAdmin(user.role) || canManageCommunity(user, slug)) return;
  throw new ApiError(403, 'Only the organisers of this event can send that.');
}

const eventLink = (p: EventPath) => `/dashboard/events/${p.mainEventId}/subevents/${p.eventId}`;

interface NoticeDoc {
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'EVENT';
  linkUrl?: string;
  isGlobal?: boolean;
}

async function write(db: SupabaseClient, all: (NoticeDoc & { id?: string })[]) {
  if (!all.length) return;
  const now = new Date().toISOString();
  // A notice with a fixed id is sent once: if it already exists, it (and its
  // read state and time) is left alone rather than sent again.
  const rows = all.map((n) => ({
    ...notificationToRow({ ...n, isGlobal: n.isGlobal ?? n.userId === 'GLOBAL', read: false, createdAt: now }),
    ...(n.id ? { id: n.id } : {}),
  }));
  const fixed = rows.filter((r) => 'id' in r);
  const fresh = rows.filter((r) => !('id' in r));
  if (fixed.length) {
    const { error } = await db.from('notifications').upsert(fixed, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw error;
  }
  if (fresh.length) {
    const { error } = await db.from('notifications').insert(fresh);
    if (error) throw error;
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const db = supabaseAdmin();
    const n = (await req.json().catch(() => ({}))) as Notice;

    switch (n.kind) {
      case 'EVENT_STATUS': {
        const { data } = await loadEvent(db, n.event);
        assertOrganiser(user, data);
        const name = String(data.name || 'An event');
        // Taking an event down is a staff action: the organiser sees it on
        // screen, and members are not told about events they will no longer see.
        if (n.change === 'REMOVED') break;
        const copy = {
          PUBLISHED: { title: 'New event', message: `${name} is open for registration.`, type: 'EVENT' as const },
          REPUBLISHED: { title: 'Event reopened', message: `${name} is open for registration again.`, type: 'EVENT' as const },
        }[n.change];
        if (!copy) throw new ApiError(400, 'Unknown status change.');
        await write(db, [{ userId: 'GLOBAL', ...copy, linkUrl: eventLink(n.event) }]);
        await writeAudit({ actor: user, action: `NOTICE_EVENT_${n.change}`, target: name });
        break;
      }

      case 'EVENT_DELETED': {
        // As with taking an event down: no notice for members.
        if (!canUsePortalAdmin(user.role)) throw new ApiError(403, 'Only admins can delete events.');
        break;
      }

      case 'EVENT_UPDATED': {
        const { id, data } = await loadEvent(db, n.event);
        assertOrganiser(user, data);
        const regs = await registrationsFor(db, id, { status: 'CONFIRMED' });
        const uids = Array.from(new Set(regs.map((r) => r.user_id).filter(Boolean)));
        await write(
          db,
          uids.map((uid) => ({
            userId: uid,
            title: 'Event changed',
            message: `${String(data.name || 'Your event')}: new time or venue.`,
            type: 'INFO' as const,
            linkUrl: eventLink(n.event),
          }))
        );
        await writeAudit({ actor: user, action: 'NOTICE_EVENT_UPDATED', target: String(data.name || ''), metadata: { recipients: uids.length } });
        break;
      }

      case 'RESULTS_PUBLISHED': {
        const { data } = await loadEvent(db, n.event);
        assertOrganiser(user, data);
        if (!data.winner) throw new ApiError(400, 'Add a winner before announcing results.');
        const name = String(data.name || 'An event');
        await write(db, [
          {
            id: `results_${n.event.eventId}`,
            userId: 'GLOBAL',
            title: 'Results are out',
            message: `${name}: see who won.`,
            type: 'SUCCESS',
            linkUrl: eventLink(n.event),
          },
        ]);
        await writeAudit({ actor: user, action: 'NOTICE_RESULTS_PUBLISHED', target: name });
        break;
      }

      case 'TEAM_INVITE_RESPONSE': {
        if (typeof n.invitationId !== 'string' || !SEGMENT.test(n.invitationId)) throw new ApiError(400, 'Invalid invitation.');
        const { data: inv } = await db.from('team_invitations').select('*').eq('id', n.invitationId).maybeSingle();
        if (!inv) throw new ApiError(404, 'That invitation no longer exists.');
        const isInvitee = inv.invitee_user_id === user.uid || (inv.invitee_email || '').toLowerCase() === user.email.toLowerCase();
        if (!isInvitee) throw new ApiError(403, 'Only the invitee can answer this invitation.');
        if (inv.status !== 'ACCEPTED' && inv.status !== 'REJECTED') throw new ApiError(400, 'The invitation has not been answered.');
        const who = user.name || inv.invitee_email;
        await write(db, [
          {
            id: `invite_${n.invitationId}_${inv.status}`,
            userId: inv.inviter_user_id,
            ...(inv.status === 'ACCEPTED'
              ? { title: 'Invite accepted', message: `${who} joined your team for ${inv.event_name}.`, type: 'SUCCESS' as const }
              : { title: 'Invite declined', message: `${who} won't join your team for ${inv.event_name}.`, type: 'WARNING' as const }),
            linkUrl: `/dashboard/events/${inv.main_event_id}/subevents/${inv.event_id}`,
          },
        ]);
        break;
      }

      case 'TEAM_WITHDRAWN': {
        const eventId = eventIdOf(n.event);
        if (typeof n.registrationId !== 'string' || !SEGMENT.test(n.registrationId)) throw new ApiError(400, 'Invalid registration.');
        const { data: reg } = await db.from('registrations').select('*').eq('id', n.registrationId).maybeSingle();
        if (!reg) throw new ApiError(404, 'That registration no longer exists.');
        if (reg.user_id !== user.uid) throw new ApiError(403, 'That is not your registration.');
        if (reg.status !== 'CANCELLED' || !reg.team_id) break;

        const { data: ev } = await db.from('house_events').select('name').eq('id', eventId).maybeSingle();
        const eventName = String(ev?.name || reg.event_title || 'your event');
        const team = await registrationsFor(db, eventId, { teamId: reg.team_id });
        const active = team.filter((d) => d.id !== reg.id && d.status === 'CONFIRMED');
        const link = eventLink(n.event);

        const notices: (NoticeDoc & { id: string })[] =
          reg.team_role === 'INITIATOR'
            ? active.map((d) => ({
                id: `teamcancel_${reg.id}_${d.user_id}`,
                userId: d.user_id,
                title: 'Team cancelled',
                message: `Your team for ${eventName} was cancelled.`,
                type: 'WARNING' as const,
                linkUrl: link,
              }))
            : active
                .filter((d) => d.team_role === 'INITIATOR')
                .map((d) => ({
                  id: `teamcancel_${reg.id}_${d.user_id}`,
                  userId: d.user_id,
                  title: 'Teammate left',
                  message: `${reg.name_snapshot || user.name || 'A teammate'} left your team for ${eventName}.`,
                  type: 'WARNING' as const,
                  linkUrl: link,
                }));
        await write(db, notices);
        break;
      }

      case 'TEAM_READY': {
        const eventId = eventIdOf(n.event);
        if (typeof n.teamId !== 'string' || !SEGMENT.test(n.teamId)) throw new ApiError(400, 'Invalid team.');
        const team = await registrationsFor(db, eventId, { teamId: n.teamId });
        if (!team.some((d) => d.user_id === user.uid)) throw new ApiError(403, 'You are not on this team.');
        const confirmed = team.filter((d) => d.status === 'CONFIRMED');
        const leader = confirmed.find((d) => d.team_role === 'INITIATOR');
        const { data: ev } = await db.from('house_events').select('name, minimum_team_size').eq('id', eventId).maybeSingle();
        const needed = Number(ev?.minimum_team_size) || 2;
        if (!leader || confirmed.length < needed) break;
        await write(db, [
          {
            id: `teamready_${n.teamId}`,
            userId: leader.user_id,
            title: 'Team complete',
            message: `${leader.team_name || 'Your team'} is ready for ${String(ev?.name || 'the event')}.`,
            type: 'SUCCESS',
            linkUrl: eventLink(n.event),
          },
        ]);
        break;
      }

      case 'DEADLINES': {
        // Any member's visit may ask, but the house checks at most every 30
        // minutes: one scan serves everyone, instead of one per visit. The
        // conditional update claims the scan, so two visits can't both run it.
        const nowIso = new Date().toISOString();
        const cutoff = new Date(Date.now() - 30 * 60 * 1000).toISOString();
        await db.from('site_settings').upsert({ key: 'notices', value: {} }, { onConflict: 'key', ignoreDuplicates: true });
        const { data: claimed } = await db
          .from('site_settings')
          .update({ value: { lastScan: nowIso } })
          .eq('key', 'notices')
          .or(`value->>lastScan.is.null,value->>lastScan.lt.${cutoff}`)
          .select('key');
        if (!claimed?.length) break;

        const now = Date.now();
        const day = 24 * 3600 * 1000;
        const { data: rows, error } = await db.from('house_events').select('*').eq('status', 'PUBLISHED');
        if (error) throw error;
        const published = (rows ?? []).map((r) => fromRow<EventItem>(EVENT, r));
        const inNextDay = (iso: unknown) => {
          const t = new Date(String(iso || '')).getTime();
          return Number.isFinite(t) && t > now && t - now <= day;
        };
        const hoursUntil = (iso: unknown) => Math.max(1, Math.round((new Date(String(iso)).getTime() - now) / 3600000));
        const out: (NoticeDoc & { id: string })[] = [];

        for (const d of published) {
          const name = String(d.name || 'An event');
          const link = `/dashboard/events/${String(d.mainEventId || '')}/subevents/${d.id}`;

          // Registration closing: everyone.
          if (inNextDay(d.registrationDeadline)) {
            out.push({
              id: `deadline_${d.id}`,
              userId: 'GLOBAL',
              title: 'Closing soon',
              message: `${name} closes in ${hoursUntil(d.registrationDeadline)}h.`,
              type: 'EVENT',
              linkUrl: link,
            });
          }

          // Starting soon: the people registered for it.
          if (inNextDay(d.startDateTime)) {
            const regs = await registrationsFor(db, d.id, { status: 'CONFIRMED' });
            const hours = hoursUntil(d.startDateTime);
            for (const uid of new Set(regs.map((r) => r.user_id).filter(Boolean))) {
              out.push({
                id: `starts_${d.id}_${uid}`,
                userId: uid,
                title: 'Starting soon',
                message: `${name} starts in ${hours}h.`,
                type: 'EVENT',
                linkUrl: link,
              });
            }
          }
        }
        await write(db, out);
        break;
      }

      default:
        throw new ApiError(400, 'Unknown notice.');
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    console.error('[notices]', e);
    return NextResponse.json({ error: 'Could not send the notice.' }, { status: 500 });
  }
}
