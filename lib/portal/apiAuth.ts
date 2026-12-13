// ─────────────────────────────────────────────────────────────────────────────
// Server-side identity for the admin API.
//
// The browser sends its Supabase access token; this verifies it with Supabase
// Auth and reads the role off the member's own profile row. The role never
// comes from the request (a client could claim any role it liked), so the
// token proves who you are and the profile says what you may do.
// ─────────────────────────────────────────────────────────────────────────────
import { NextResponse } from 'next/server';
import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
import { effectiveScope, VIEW_AS_COMMUNITY_HEADER, VIEW_AS_HEADER } from '@/lib/portal/roles';
import type { UserRole } from '@/types/portal';

export interface AuthedUser {
  uid: string;
  email: string;
  name: string;
  /**
   * The role this request acts with. Normally the user's own; lower when they
   * are viewing the portal as another role. Permission checks use this.
   */
  role: UserRole;
  /** The role on the user's profile, regardless of any "view as". */
  realRole: UserRole;
  /** Communities this request may run, when acting as a community head. */
  communitySlugs: string[];
  /** The council_members row this user may edit, when they are an RC. */
  councilMemberId: string | null;
}

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly detail?: unknown) {
    super(message);
  }
  get response() {
    return NextResponse.json(
      { error: this.message, ...(this.detail ? { detail: this.detail } : {}) },
      { status: this.status }
    );
  }
}

/**
 * Resolves the caller, or throws an ApiError the route can turn into a response.
 * Throws 503 when the server has no Supabase secret key: that is a deployment
 * problem, not an authorisation one, and saying so saves a lot of guessing.
 */
export async function requireUser(req: Request): Promise<AuthedUser> {
  const configError = adminConfigError();
  if (configError) throw new ApiError(503, `Server is not configured: ${configError}`);
  const db = supabaseAdmin();

  const header = req.headers.get('Authorization') || '';
  if (!header.startsWith('Bearer ')) {
    throw new ApiError(401, 'Missing bearer token.');
  }

  const { data: auth, error: authError } = await db.auth.getUser(header.slice(7));
  if (authError || !auth.user) throw new ApiError(401, 'Your session has expired. Sign in again.');
  const uid = auth.user.id;
  const email = (auth.user.email || '').toLowerCase();

  const { data, error } = await db
    .from('profiles')
    .select('email, name, role, community_slugs, council_member_id, is_access_revoked')
    .eq('id', uid)
    .maybeSingle();
  if (error) throw new ApiError(500, 'Could not read your profile.');
  if (!data) throw new ApiError(403, 'No profile found for this account.');
  if (data.is_access_revoked === true) throw new ApiError(403, 'Your access has been revoked.');

  const realRole = (data.role as UserRole) || 'USER';
  const realCommunities = Array.isArray(data.community_slugs) ? (data.community_slugs as string[]) : [];

  // "View as" can only lower what this request may do: effectiveScope ignores
  // any role the real one is not allowed to switch into.
  const scope = effectiveScope(
    { role: realRole, communitySlugs: realCommunities },
    req.headers.get(VIEW_AS_HEADER),
    req.headers.get(VIEW_AS_COMMUNITY_HEADER)
  );

  return {
    uid,
    email: email || String(data.email || ''),
    name: String(data.name || ''),
    role: scope.role,
    realRole,
    communitySlugs: scope.communitySlugs,
    councilMemberId: scope.role === realRole ? ((data.council_member_id as string | null) ?? null) : null,
  };
}

/**
 * Appends to the portal's existing append-only audit trail, so content edits
 * and role changes are read from one place rather than two.
 */
export async function writeAudit(entry: {
  actor: AuthedUser;
  action: string;
  target: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  if (adminConfigError()) return;
  try {
    const { error } = await supabaseAdmin().from('audit_log').insert({
      actor_id: entry.actor.uid,
      actor_email: entry.actor.email,
      action: entry.action,
      target: entry.target,
      metadata: {
        ...(entry.metadata ?? {}),
        // Actions taken while viewing as another role say so in the record.
        ...(entry.actor.role !== entry.actor.realRole
          ? { actingAs: entry.actor.role, realRole: entry.actor.realRole }
          : {}),
      },
    });
    if (error) throw error;
  } catch (e) {
    // An audit write must never fail the action the user asked for.
    console.error('[audit] failed to record', entry.action, e);
  }
}
