import { NextRequest, NextResponse } from 'next/server';
import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
import { PROFILE, fromRow, toRow } from '@/lib/portal/db/map';
import { lookupAllocation } from '@/lib/auth/allocations';
import { isIITMEmail } from '@/lib/portal/utils/emailValidation';
import { normalizeDisplayName } from '@/lib/portal/utils/nameNormalization';
import type { UserProfile, UserRole } from '@/types/portal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Checks a signed-in member (Supabase Auth, Google) against the house Google
 * Sheet (Student_Email, Term, Allocated_House, Allocated_Region).
 *
 * - Approved (email present + Kaziranga House): adds the email to
 *   `allowed_members` (which row level security reads) and writes the locked
 *   `term`, `house`, `region` and `allocated_region` onto their profile.
 * - Declined (missing or allocated to another house): removes the email from
 *   `allowed_members` and marks any existing profile as revoked, so access is
 *   denied automatically without any manual request flow.
 */
export async function POST(req: NextRequest) {
  const configError = adminConfigError();
  if (configError) {
    return NextResponse.json(
      { approved: false, reason: 'SERVER_NOT_CONFIGURED', message: `Server is not configured for sign-in: ${configError}` },
      { status: 503 }
    );
  }
  const db = supabaseAdmin();

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length).trim() : '';
  if (!token) {
    return NextResponse.json(
      { approved: false, reason: 'UNAUTHORIZED', message: 'Sign in with your IITM Google account first.' },
      { status: 401 }
    );
  }

  const { data: auth, error: authError } = await db.auth.getUser(token);
  if (authError || !auth.user) {
    return NextResponse.json(
      { approved: false, reason: 'SESSION_EXPIRED', message: 'Your session has expired. Sign in again.' },
      { status: 401 }
    );
  }
  const uid = auth.user.id;
  const email = (auth.user.email || '').trim().toLowerCase();
  const emailVerified = Boolean(auth.user.email_confirmed_at);
  const meta = (auth.user.user_metadata ?? {}) as Record<string, unknown>;
  const tokenName = typeof meta.full_name === 'string' ? meta.full_name : typeof meta.name === 'string' ? meta.name : '';
  const tokenPicture = typeof meta.avatar_url === 'string' ? meta.avatar_url : typeof meta.picture === 'string' ? meta.picture : '';

  if (!email || !emailVerified || !isIITMEmail(email)) {
    return NextResponse.json(
      {
        approved: false,
        reason: 'NON_IITM',
        message: email ? `You chose ${email}.` : 'That account has no email address.',
      },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { displayName?: string; photoURL?: string };
  const result = await lookupAllocation(email);

  if (result.status === 'UNCONFIGURED' || result.status === 'ERROR') {
    // The house list is not answering. Someone it approved before, and has not
    // removed since, still gets in; the list is asked again next time.
    if (result.status === 'ERROR') {
      const [{ data: allowed }, { data: known }] = await Promise.all([
        db.from('allowed_members').select('email').eq('email', email).maybeSingle(),
        db.from('profiles').select('*').eq('id', uid).maybeSingle(),
      ]);
      if (allowed && known && !known.is_access_revoked) return NextResponse.json({ approved: true, profile: fromRow<UserProfile>(PROFILE, known) });
    }
    return NextResponse.json({ approved: false, reason: result.status, message: result.message }, { status: 503 });
  }

  const now = new Date().toISOString();
  const { data: existingRow, error: readError } = await db.from('profiles').select('*').eq('id', uid).maybeSingle();
  if (readError) {
    return NextResponse.json(
      { approved: false, reason: 'ERROR', message: 'Could not read your profile. Please try again.' },
      { status: 500 }
    );
  }

  if (result.status === 'DECLINED_NOT_FOUND' || result.status === 'DECLINED_WRONG_HOUSE') {
    const updates: Record<string, unknown> = { is_access_revoked: true, revoked_at: now, revoked_by: 'allocation-sheet' };
    if (result.status === 'DECLINED_WRONG_HOUSE') {
      updates.term = result.record.term;
      updates.house = result.record.allocatedHouse;
      updates.region = result.record.region;
      updates.allocated_region = result.record.allocatedRegion;
    }
    await Promise.all([
      db.from('allowed_members').delete().eq('email', email),
      existingRow ? db.from('profiles').update(updates).eq('id', uid) : Promise.resolve(),
    ]);
    return NextResponse.json({ approved: false, reason: result.status, message: result.message }, { status: 403 });
  }

  const { record } = result;
  const lockedFields = {
    term: record.term,
    house: record.allocatedHouse,
    region: record.region,
    allocatedRegion: record.allocatedRegion,
  };

  const { error: allowError } = await db.from('allowed_members').upsert({
    email,
    approved_at: now,
    source: 'allocation-sheet',
    extra: { ...lockedFields, importBatchId: 'google-sheet' },
  });
  if (allowError) {
    return NextResponse.json(
      { approved: false, reason: 'ERROR', message: 'Could not record your access. Please try again.' },
      { status: 500 }
    );
  }

  const picture = body.photoURL || tokenPicture;
  let saved;
  if (existingRow) {
    const update: Record<string, unknown> = {
      ...toRow(PROFILE, { ...lockedFields, email, isAccessRevoked: false, lastLoginAt: now }),
      revoked_at: null,
      revoked_by: null,
    };
    if (!existingRow.avatar_url && picture) update.avatar_url = picture;
    saved = await db.from('profiles').update(update).eq('id', uid).select('*').single();
  } else {
    // An account the move from Firebase should already have linked: say so
    // plainly rather than creating a second profile for the same email.
    const { data: sameEmail } = await db.from('profiles').select('id').eq('email', email).maybeSingle();
    if (sameEmail) {
      return NextResponse.json(
        {
          approved: false,
          reason: 'ACCOUNT_MISMATCH',
          message: 'Your house profile is linked to a different sign-in.',
        },
        { status: 409 }
      );
    }
    const rawName = (typeof body.displayName === 'string' && body.displayName.trim()) || tokenName || 'Kaziranga Student';
    const newProfile: Partial<UserProfile> = {
      uid,
      email,
      name: normalizeDisplayName(rawName),
      phone: '',
      level: '',
      programme: '',
      role: 'USER' as UserRole,
      isAccessRevoked: false,
      lastLoginAt: now,
      ...lockedFields,
      ...(picture ? { avatarUrl: picture } : {}),
    };
    saved = await db.from('profiles').insert(toRow(PROFILE, newProfile as never)).select('*').single();
  }
  if (saved.error || !saved.data) {
    console.error('[verify-access] profile write failed', saved.error);
    return NextResponse.json(
      { approved: false, reason: 'ERROR', message: 'Could not save your profile. Please try again.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ approved: true, profile: fromRow<UserProfile>(PROFILE, saved.data) });
}
