import { NextRequest, NextResponse } from 'next/server';
import { AdminFieldValue, adminAuth, adminDb, adminLoadError } from '@/lib/portal/firebase/admin';
import { lookupAllocation } from '@/lib/auth/allocations';
import { isIITMEmail } from '@/lib/portal/utils/emailValidation';
import { normalizeDisplayName } from '@/lib/portal/utils/nameNormalization';
import type { UserProfile, UserRole } from '@/types/portal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Verifies a Firebase-authenticated user directly against the house Google Sheet
 * (Student_Email, Term, Allocated_House, Allocated_Region).
 *
 * - Approved (email present + Kaziranga House): auto-approves, syncs `allowedUsers/{email}`
 *   for Firestore rules, and writes/locks `term`, `house`, `region`, `allocatedRegion` onto `users/{uid}`.
 * - Declined (missing or allocated to another house): revokes `allowedUsers/{email}` and marks
 *   any existing profile as revoked so access is denied automatically without any manual request flow.
 */
export async function POST(req: NextRequest) {
  if (!adminAuth || !adminDb) {
    return NextResponse.json(
      {
        approved: false,
        reason: 'SERVER_NOT_CONFIGURED',
        message: adminLoadError || 'Server is not configured for authentication. Set FIREBASE_SERVICE_ACCOUNT_KEY.',
      },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length).trim() : '';
  if (!token) {
    return NextResponse.json(
      { approved: false, reason: 'UNAUTHORIZED', message: 'Sign in with your IITM Google account first.' },
      { status: 401 }
    );
  }

  let uid = '';
  let email = '';
  let emailVerified = false;
  let tokenName = '';
  let tokenPicture = '';
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    uid = decoded.uid;
    email = (decoded.email || '').trim().toLowerCase();
    emailVerified = decoded.email_verified === true;
    tokenName = typeof decoded.name === 'string' ? decoded.name : '';
    tokenPicture = typeof decoded.picture === 'string' ? decoded.picture : '';
  } catch {
    return NextResponse.json(
      { approved: false, reason: 'SESSION_EXPIRED', message: 'Your session has expired. Sign in again.' },
      { status: 401 }
    );
  }

  if (!email || !emailVerified || !isIITMEmail(email)) {
    return NextResponse.json(
      {
        approved: false,
        reason: 'NON_IITM',
        message: email
          ? `${email} is not an IIT Madras study account. Use your IITM email (@ds, @es, @mg, @ae… .study.iitm.ac.in).`
          : 'Use your IIT Madras study email (@ds, @es, @mg, @ae… .study.iitm.ac.in).',
      },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { displayName?: string; photoURL?: string };
  const result = await lookupAllocation(email);

  if (result.status === 'UNCONFIGURED' || result.status === 'ERROR') {
    return NextResponse.json(
      {
        approved: false,
        reason: result.status,
        message: result.message,
      },
      { status: 503 }
    );
  }

  const now = new Date().toISOString();
  const allowedRef = adminDb.collection('allowedUsers').doc(email);
  const userRef = adminDb.collection('users').doc(uid);

  if (result.status === 'DECLINED_NOT_FOUND' || result.status === 'DECLINED_WRONG_HOUSE') {
    const existingSnap = await userRef.get().catch(() => null);
    const updates: Record<string, unknown> = {
      isAccessRevoked: true,
      revokedAt: now,
      revokedBy: 'allocation-sheet',
      updatedAt: now,
    };
    if (result.status === 'DECLINED_WRONG_HOUSE') {
      updates.term = result.record.term;
      updates.house = result.record.allocatedHouse;
      updates.region = result.record.region;
      updates.allocatedRegion = result.record.allocatedRegion;
    }

    await Promise.all([
      allowedRef.delete().catch(() => {}),
      existingSnap?.exists ? userRef.set(updates, { merge: true }).catch(() => {}) : Promise.resolve(),
    ]);

    return NextResponse.json(
      {
        approved: false,
        reason: result.status,
        message: result.message,
      },
      { status: 403 }
    );
  }

  // Approved: sync allowedUsers for Firestore rules + lock sheet fields on user profile.
  const { record } = result;
  const existingSnap = await userRef.get();

  const lockedFields = {
    term: record.term,
    house: record.allocatedHouse,
    region: record.region,
    allocatedRegion: record.allocatedRegion,
  };

  await allowedRef.set({
    email,
    ...lockedFields,
    importBatchId: 'google-sheet',
    importedAt: now,
  });

  let profile: UserProfile;
  if (existingSnap.exists) {
    const existing = existingSnap.data() as UserProfile;
    const updatePayload: Record<string, unknown> = {
      ...lockedFields,
      email,
      isAccessRevoked: false,
      lastLoginAt: now,
      updatedAt: now,
      ...(AdminFieldValue
        ? { revokedAt: AdminFieldValue.delete(), revokedBy: AdminFieldValue.delete() }
        : {}),
    };
    if (!existing.avatarUrl && (body.photoURL || tokenPicture)) {
      updatePayload.avatarUrl = body.photoURL || tokenPicture;
    }

    await userRef.update(updatePayload);
    const { revokedAt: _ra, revokedBy: _rb, ...rest } = existing;
    profile = {
      ...rest,
      uid,
      email,
      ...lockedFields,
      isAccessRevoked: false,
      lastLoginAt: now,
      updatedAt: now,
      ...(updatePayload.avatarUrl ? { avatarUrl: String(updatePayload.avatarUrl) } : {}),
    };
  } else {
    const rawName = (typeof body.displayName === 'string' && body.displayName.trim()) || tokenName || 'Kaziranga Student';
    const newProfile: UserProfile = {
      uid,
      email,
      name: normalizeDisplayName(rawName),
      phone: '',
      region: record.region,
      allocatedRegion: record.allocatedRegion,
      term: record.term,
      house: record.allocatedHouse,
      level: '',
      programme: '',
      role: 'USER' as UserRole,
      isAccessRevoked: false,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
      ...((body.photoURL || tokenPicture) ? { avatarUrl: body.photoURL || tokenPicture } : {}),
    };
    await userRef.set(newProfile);
    profile = newProfile;
  }

  return NextResponse.json({
    approved: true,
    profile,
  });
}
