// POST /api/super-admin/users/role: a super admin changes someone's role (and,
// for a community head, their communities; for an RC, their region). The role
// change, the audit entry and the member's notice are written together.
import { NextRequest, NextResponse } from 'next/server';
import type { UserRole } from '@/types/portal';
import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
import { ALL_ROLES } from '@/lib/portal/roles';
import { COMMUNITIES } from '@/lib/communities/communities';
import { rcSeats, REGIONS } from '@/lib/portal/regions';
import { formatRoleName } from '@/lib/portal/utils/roleFormatter';

export const runtime = 'nodejs';

const VALID_ROLES: UserRole[] = ALL_ROLES;
const COMMUNITY_SLUGS = new Set(COMMUNITIES.map((c) => c.slug));

/** Known community slugs only, each once; a community head must lead at least one. */
function cleanCommunitySlugs(role: UserRole, raw: unknown): string[] | null {
  if (role !== 'COMMUNITY_HEAD') return [];
  const list = Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string' && COMMUNITY_SLUGS.has(s)) : [];
  const unique = Array.from(new Set(list));
  return unique.length ? unique : null;
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : '';
    if (!token) {
      return NextResponse.json({ success: false, error: 'Authentication token is required' }, { status: 401 });
    }
    const configError = adminConfigError();
    if (configError) return NextResponse.json({ success: false, error: `Server is not configured: ${configError}` }, { status: 503 });
    const db = supabaseAdmin();

    const payload = (await req.json().catch(() => ({}))) as { targetUserId?: string; newRole?: UserRole; communitySlugs?: unknown; rcRegion?: unknown };
    const { targetUserId, newRole } = payload;

    if (!targetUserId || typeof targetUserId !== 'string') {
      return NextResponse.json({ success: false, error: 'Target user id is required' }, { status: 400 });
    }
    if (!VALID_ROLES.includes(newRole as UserRole)) {
      return NextResponse.json({ success: false, error: 'Invalid role selected' }, { status: 400 });
    }
    const validatedRole = newRole as UserRole;

    const communitySlugs = cleanCommunitySlugs(validatedRole, payload.communitySlugs);
    if (!communitySlugs) {
      return NextResponse.json({ success: false, error: 'Choose at least one community for a Community Head' }, { status: 400 });
    }

    // A regional coordinator coordinates one region, chosen with the role.
    const rcRegion = validatedRole === 'RC' ? String(payload.rcRegion || '') : '';
    if (validatedRole === 'RC' && (!REGIONS.includes(rcRegion as (typeof REGIONS)[number]) || rcRegion === 'Other')) {
      return NextResponse.json({ success: false, error: 'Choose the region this RC coordinates' }, { status: 400 });
    }

    // Who is asking: only a super admin may change roles.
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth.user) return NextResponse.json({ success: false, error: 'Your session has expired. Sign in again.' }, { status: 401 });
    const { data: actor } = await db.from('profiles').select('role, email, is_access_revoked').eq('id', auth.user.id).maybeSingle();
    if (!actor) return NextResponse.json({ success: false, error: 'Signed-in user profile was not found' }, { status: 403 });
    if (actor.role !== 'SUPER_ADMIN' || actor.is_access_revoked) {
      return NextResponse.json({ success: false, error: 'Only Super Admins can change user roles' }, { status: 403 });
    }

    // RC seats per region (lib/portal/regions.ts): one each, two for Chennai. A full
    // region must be freed first. (Several people may head the same community.)
    if (validatedRole === 'RC') {
      const { data: taken } = await db.from('profiles').select('id, name').eq('role', 'RC').eq('rc_region', rcRegion);
      const others = (taken ?? []).filter((d) => d.id !== targetUserId);
      const seats = rcSeats(rcRegion);
      if (others.length >= seats) {
        const who = others.map((d) => d.name || 'someone').join(' and ');
        return NextResponse.json(
          { success: false, error: `${rcRegion} already has ${seats === 1 ? 'its RC' : `its ${seats} RCs`} (${who}). Change one of their roles first, then try again.` },
          { status: 409 }
        );
      }
    }

    const { data: target } = await db.from('profiles').select('name, email, role, community_slugs, rc_region').eq('id', targetUserId).maybeSingle();
    if (!target) return NextResponse.json({ success: false, error: 'Target user was not found' }, { status: 404 });

    const oldRole = target.role as UserRole;
    const targetName = target.name || 'Unknown user';
    const targetEmail = target.email || targetUserId;
    if (
      oldRole === validatedRole &&
      sameSet(communitySlugs, (target.community_slugs as string[]) ?? []) &&
      String(target.rc_region || '') === rcRegion
    ) {
      return NextResponse.json({ success: true, oldRole, newRole: validatedRole, changed: false, targetName, targetEmail });
    }

    const { error: updateError } = await db
      .from('profiles')
      .update({ role: validatedRole, community_slugs: communitySlugs, rc_region: rcRegion || null })
      .eq('id', targetUserId);
    if (updateError) throw updateError;

    // The record and the member's notice; neither may undo the change if it fails.
    const [audit, notice] = await Promise.all([
      db.from('audit_log').insert({
        actor_id: auth.user.id,
        actor_email: actor.email || auth.user.email || '',
        action: 'ROLE_CHANGED',
        target: `${targetName} (${targetEmail})`,
        metadata: { oldRole, newRole: validatedRole, communitySlugs },
      }),
      db.from('notifications').insert({
        audience: 'PERSON',
        user_id: targetUserId,
        title: 'Role Updated',
        message: `Your account access role has been updated from ${formatRoleName(oldRole)} to ${formatRoleName(validatedRole)}.`,
        type: 'ROLE_CHANGE',
        read: false,
      }),
    ]);
    if (audit.error) console.error('[role] audit entry failed', audit.error);
    if (notice.error) console.error('[role] notice failed', notice.error);

    return NextResponse.json({ success: true, oldRole, newRole: validatedRole, changed: true, targetName, targetEmail });
  } catch (err) {
    console.error('Role update error:', err);
    return NextResponse.json({ success: false, error: (err as Error).message || 'Internal server error' }, { status: 500 });
  }
}
