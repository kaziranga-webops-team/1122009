/**
 * Staying signed in. Supabase keeps the session in this browser, so moving
 * between the website and the portal never asks you to sign in again, and
 * closing the tab does not sign you out. A session left unused for a week
 * is closed the next time the site opens, so a shared or lost device does
 * not stay in someone's account for ever.
 */
const LAST_ACTIVE_KEY = 'kz-last-active';
const IDLE_LIMIT_MS = 7 * 24 * 60 * 60 * 1000;

export function isIdleTooLong(): boolean {
  try {
    const last = Number(localStorage.getItem(LAST_ACTIVE_KEY));
    return Number.isFinite(last) && last > 0 && Date.now() - last > IDLE_LIMIT_MS;
  } catch {
    return false;
  }
}

export function markActive() {
  try {
    localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
  } catch {
    // private windows may refuse storage; the session simply never times out
  }
}

export function clearLastActive() {
  try {
    localStorage.removeItem(LAST_ACTIVE_KEY);
  } catch {
    // ignore
  }
}
