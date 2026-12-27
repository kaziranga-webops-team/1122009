// ─────────────────────────────────────────────────────────────────────────────
// Google sign-in that comes back to this site, not to Supabase.
//
// Google's page says "to continue to <the address it returns to>". Through
// Supabase that is the project's code (xxxx.supabase.co), so here Google
// returns to our own /login with a signed note of who chose their account (an
// ID token), and Supabase checks that note and opens the session. The accounts
// are the same ones either way.
//
// Used only on the addresses in SITES: `<site>/login` must be in the client's
// "Authorised redirect URIs" in Google Cloud, or Google refuses. Anywhere else
// (a preview deployment, say) sign-in goes through Supabase's own address.
// ─────────────────────────────────────────────────────────────────────────────
import type { SupabaseClient } from '@supabase/supabase-js';

/** Public, not a secret: Google shows it in the address of every sign-in. */
const CLIENT_ID = '977760722540-sp03boegrdl1cijmrpbk3g8asbht8mh9.apps.googleusercontent.com';

/** The addresses registered for that client in Google Cloud. */
const SITES = ['https://1122009.vercel.app', 'https://kaziranga.iitmbs.org', 'http://localhost:3000'];

/** What this tab remembers while its owner is on Google's page. */
const KEY = 'kazi_google_signin';

interface Attempt {
  /** Google sends this back unchanged: proof the answer belongs to this tab. */
  state: string;
  /** Google signs its hash into the note, so the note works once, for us only. */
  nonce: string;
  /** The page's own ?redirect=, which Google does not carry. */
  search: string;
}

/** Hashing needs a secure page (https or localhost). */
export const canSignInDirectly = () => SITES.includes(window.location.origin) && Boolean(globalThis.crypto?.subtle);

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const randomHex = () => hex(crypto.getRandomValues(new Uint8Array(32)));

/** Leaves for Google. Throws if this browser cannot keep the attempt. */
export async function goToGoogle() {
  const attempt: Attempt = { state: randomHex(), nonce: randomHex(), search: window.location.search };
  const hashed = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(attempt.nonce))));
  sessionStorage.setItem(KEY, JSON.stringify(attempt));

  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: `${window.location.origin}/login`,
    response_type: 'id_token',
    scope: 'openid email profile',
    state: attempt.state,
    nonce: hashed,
    prompt: 'select_account',
    // Hides consumer @gmail.com accounts in Google's picker; the server still
    // checks the address and the house sheet.
    hd: '*',
  }).toString();
  window.location.assign(url.toString());
}

function takeAttempt(): Attempt | null {
  try {
    const kept = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return kept ? (JSON.parse(kept) as Attempt) : null;
  } catch {
    return null;
  }
}

let finishing: Promise<void> | null = null;

/**
 * Back from Google: puts ?redirect= back, takes the note out of the address and
 * trades it for a session. Never throws; when it does not work there is simply
 * no session, which the caller already explains. Once per page load, however
 * often it is asked.
 */
export function finishGoogleReturn(auth: SupabaseClient['auth']): Promise<void> {
  finishing ??= (async () => {
    if (window.location.pathname !== '/login') return;
    const answer = new URLSearchParams(window.location.hash.slice(1));
    const token = answer.get('id_token');
    if (!token && !answer.has('error')) return;

    const attempt = takeAttempt();
    const ours = Boolean(attempt && answer.get('state') === attempt.state);
    if (token || ours) {
      // null, not history.state: Next skips its own state, and useSearchParams
      // would go on without ?redirect=, sending everyone to the dashboard.
      window.history.replaceState(null, '', `/login${ours ? attempt!.search : window.location.search}`);
    }
    if (!token || !ours) return;

    const { error } = await auth.signInWithIdToken({ provider: 'google', token, nonce: attempt!.nonce });
    if (error) console.error('Google Sign In Error:', error);
  })().catch((e: unknown) => console.error('Google Sign In Error:', e));
  return finishing;
}
