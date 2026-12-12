import { NextResponse } from 'next/server';
import { ApiError, requireUser } from '@/lib/portal/apiAuth';
import { lookupAllocation } from '@/lib/auth/allocations';
import { isIITMEmail } from '@/lib/portal/utils/emailValidation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const recentChecks = new Map<string, number[]>();
function tooManyChecks(uid: string): boolean {
  const now = Date.now();
  const list = (recentChecks.get(uid) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  recentChecks.set(uid, list);
  return list.length > 30;
}

/**
 * Verifies whether a teammate's email belongs to Kaziranga House in the
 * allocation Google Sheet. Requires a signed-in Kaziranga member and rate-limits
 * lookups per user to prevent enumeration.
 */
export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    if (tooManyChecks(user.uid)) {
      return NextResponse.json(
        { allowed: false, reason: 'Too many teammate checks. Please wait a few minutes.' },
        { status: 429 }
      );
    }

    const email = (new URL(req.url).searchParams.get('email') || '').trim().toLowerCase();
    if (!email || !isIITMEmail(email)) {
      return NextResponse.json({
        allowed: false,
        reason: 'Either it is an invalid email or it is not an official IITM study email.',
      });
    }

    const result = await lookupAllocation(email);
    if (result.status === 'APPROVED') {
      return NextResponse.json({ allowed: true });
    }
    if (result.status === 'UNCONFIGURED' || result.status === 'ERROR') {
      return NextResponse.json({ allowed: false, reason: result.message }, { status: 503 });
    }

    return NextResponse.json({
      allowed: false,
      reason: 'This email is not listed under Kaziranga House in the allocation sheet.',
    });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ allowed: false, reason: 'Could not verify teammate email.' }, { status: 500 });
  }
}
