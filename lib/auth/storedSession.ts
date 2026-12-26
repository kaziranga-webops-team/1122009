/**
 * Whether there is any sign-in for Supabase to look at. Most people on the
 * public site are only visiting, so its code (about 60 KB) waits until this
 * browser holds a session, or has just come back from Google with one.
 */
const SESSION_KEY = /^sb-.+-auth-token$/;

export const isSessionKey = (key: string | null) => Boolean(key && SESSION_KEY.test(key));

export function hasStoredSession(): boolean {
  try {
    return Object.keys(localStorage).some((k) => SESSION_KEY.test(k));
  } catch {
    // Storage refused (some private windows): nothing could have been kept.
    return false;
  }
}

/** Google's answer can land on any page if the sign-in address was not on the allowed list. */
export function hasSignInAnswer(): boolean {
  return /[?&#](code|error|access_token|id_token)=/.test(window.location.search + window.location.hash);
}
