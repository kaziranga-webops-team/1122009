/**
 * Google refuses to sign anyone in inside another app's built-in browser
 * ("disallowed_useragent"), and house links are often opened from Instagram.
 * The sign-in page uses this to send people to their real browser first.
 */
export interface InAppBrowser {
  /** The app's name, when its browser says so. */
  app: string | null;
  /** Opens this same page in the phone's own browser (Android only). */
  openHref: string | null;
}

const APPS: [RegExp, string][] = [
  [/Instagram/i, 'Instagram'],
  [/FBAN|FBAV|FB_IAB/i, 'Facebook'],
  [/LinkedInApp/i, 'LinkedIn'],
  [/Snapchat/i, 'Snapchat'],
];

export function detectInAppBrowser(ua: string, href: string): InAppBrowser | null {
  const app = APPS.find(([re]) => re.test(ua))?.[1] ?? null;
  const android = /Android/i.test(ua);
  // Android marks every embedded page view with "; wv".
  if (!app && !(android && /;\s*wv\)/.test(ua))) return null;

  const url = new URL(href);
  const openHref = android
    ? `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=${url.protocol.replace(':', '')};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`
    : null;
  return { app, openHref };
}
