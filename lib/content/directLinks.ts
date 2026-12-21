/**
 * Short links (tinyurl, bit.ly...) cost a visitor an extra trip to the
 * shortener before the document opens. The feeds that carry them swap each
 * one for where it leads, on the server, when the feed is refreshed (every
 * few minutes, cached), so a tap goes straight to the document.
 */

const SHORTENERS = /^https?:\/\/(?:www\.)?(?:tinyurl\.com|bit\.ly|t\.ly|rb\.gy|cutt\.ly|is\.gd|shorturl\.at|tiny\.cc|goo\.gl)\//i;

/** Google Docs links copied from a signed-in browser carry `/u/2/` and tracking params; the published page needs neither. */
function tidy(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.endsWith("google.com")) {
      u.pathname = u.pathname.replace(/^\/(document|spreadsheets|presentation|forms|file)\/u\/\d+\//, "/$1/");
      u.searchParams.delete("urp");
      u.searchParams.delete("usp");
    }
    return u.toString();
  } catch {
    return url;
  }
}

/** Where a short link leads (following up to three hops), or the link itself if it isn't one or can't be followed. */
export async function directLink(url: string): Promise<string> {
  let current = url.trim();
  if (!SHORTENERS.test(current)) return current;
  try {
    for (let hop = 0; hop < 3 && SHORTENERS.test(current); hop++) {
      const res = await fetch(current, { redirect: "manual", signal: AbortSignal.timeout(4000) });
      const to = res.headers.get("location");
      if (!to) break;
      current = new URL(to, current).toString();
    }
    return SHORTENERS.test(current) ? url : tidy(current);
  } catch {
    return url;
  }
}

/** The same for every link in a list, all at once. */
export function directLinks(urls: string[]): Promise<string[]> {
  return Promise.all(urls.map(directLink));
}
