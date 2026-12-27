// ─────────────────────────────────────────────────────────────────────────────
// Signing in, from the browser's side: what can go wrong on the way back from
// Google, and the check against the house list. Every way it can end has its
// own `kind`, so the sign-in page can say what happened and what to do next.
// ─────────────────────────────────────────────────────────────────────────────
import type { Session } from '@supabase/supabase-js';
import type { UserProfile } from '@/types/portal';
import { isIITMEmail } from '@/lib/portal/utils/emailValidation';

export type SignInProblemKind =
  /** Not an IIT Madras study account: pick another one. */
  | 'wrong-account'
  /** A study account, but not on Kaziranga's list. */
  | 'not-member'
  /** Signed in fine; the check itself failed (network, sheet or database). */
  | 'check-failed'
  /** Google was closed or refused before finishing. */
  | 'not-finished'
  /** Something only the web team can sort out. */
  | 'needs-help';

export interface SignInProblem {
  kind: SignInProblemKind;
  message: string;
}

export type AccessResult = { ok: true; profile: UserProfile | null } | { ok: false; problem: SignInProblem };

/** What the page is busy with: opening Google, or checking who came back. */
export type SignInStep = 'google' | 'checking' | null;

const CHECK_FAILED: SignInProblem = {
  kind: 'check-failed',
  message: 'The house list did not answer. You are still signed in to Google, so just try again.',
};

export const NOT_FINISHED: SignInProblem = {
  kind: 'not-finished',
  message: 'Google closed before you were signed in. Nothing was changed.',
};

/** The sheet is slow on a bad day, but nobody should watch a spinner for ever. */
const CHECK_TIMEOUT_MS = 25_000;

/** Reasons the server gives when the person themself is turned away. */
const KIND_BY_REASON: Record<string, SignInProblemKind> = {
  NON_IITM: 'wrong-account',
  DECLINED_NOT_FOUND: 'not-member',
  DECLINED_WRONG_HOUSE: 'not-member',
  ACCOUNT_MISMATCH: 'needs-help',
  SESSION_EXPIRED: 'not-finished',
  UNAUTHORIZED: 'not-finished',
};

/** Checks a signed-in person against the house list. Never throws. */
export async function checkAccess(session: Session): Promise<AccessResult> {
  const email = (session.user.email || '').trim().toLowerCase();
  if (!isIITMEmail(email)) {
    return { ok: false, problem: { kind: 'wrong-account', message: email ? `You chose ${email}.` : 'That account has no email address.' } };
  }

  const meta = session.user.user_metadata ?? {};
  try {
    const res = await fetch('/api/auth/verify-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({
        displayName: meta.full_name || meta.name || '',
        photoURL: meta.avatar_url || meta.picture || '',
      }),
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => null)) as {
      approved?: boolean;
      reason?: string;
      message?: string;
      profile?: UserProfile;
    } | null;

    if (res.ok && data?.approved) return { ok: true, profile: data.profile ?? null };

    // Only a clear "no" turns someone away; anything else is our own trouble.
    const kind = data?.reason ? KIND_BY_REASON[data.reason] : undefined;
    if (!kind) return { ok: false, problem: CHECK_FAILED };
    return { ok: false, problem: { kind, message: data?.message || 'Sign in again.' } };
  } catch {
    return { ok: false, problem: CHECK_FAILED };
  }
}

/** Did this page load come back from Google? (`code` on success, `error` when cancelled.) */
export function readGoogleReturn(): 'code' | 'error' | null {
  if (typeof window === 'undefined' || window.location.pathname !== '/login') return null;
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));
  if (query.has('error') || hash.has('error')) return 'error';
  return query.has('code') || hash.has('id_token') ? 'code' : null;
}

/** Takes Google's leftovers out of the address, keeping ?redirect= for the next try. */
export function cleanGoogleReturn() {
  const url = new URL(window.location.href);
  for (const k of ['code', 'error', 'error_code', 'error_description', 'sb']) url.searchParams.delete(k);
  url.hash = '';
  // null, so Next's router sees the new address too (see googleDirect.ts)
  window.history.replaceState(null, '', url.toString());
}
