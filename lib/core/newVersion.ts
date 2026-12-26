/**
 * After the site is updated, a tab left open still asks for the old version's
 * files, which are gone, and the next page fails to open. Loading the page
 * again gets the new version, so that is done for the visitor, once: if it
 * fails again within a minute the trouble is something else.
 */
const KEY = "kz-reloaded-at";

export function reloadForNewVersion(error: unknown): boolean {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  if (!/ChunkLoadError|Loading chunk|Failed to load chunk|dynamically imported module|Importing a module script failed/i.test(text)) return false;
  if (!navigator.onLine) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 60_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false; // nowhere to remember it, so it could reload for ever
  }
  window.location.reload();
  return true;
}
