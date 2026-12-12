// ─────────────────────────────────────────────────────────────────────────────
// The announcement bar: big news (Margazhi, Paradox, Saavan…) that every
// visitor should see. One record in Firestore, `siteSettings/announcementBar`,
// edited by super admins on the portal's Announcements page:
//   - a master switch that turns the whole bar off,
//   - a short list of announcements, each with its own switch, last day,
//     look, and the places it shows: the public website (under the navbar),
//     the portal (top of every page) and the Events page (a larger card).
// Until a super admin first saves, the bar shows STARTING_ITEMS.
// ─────────────────────────────────────────────────────────────────────────────

export type BarPlace = "website" | "portal" | "events";
export const BAR_PLACES: { id: BarPlace; label: string }[] = [
  { id: "website", label: "Website (under the navbar)" },
  { id: "portal", label: "Portal (top of every page)" },
  { id: "events", label: "Events page (larger card)" },
];

/** The bar's look. "sky" follows Margazhi's own site: sky blue, clouds, a yellow ribbon. */
export type BarTheme = "sky" | "house" | "festive";
export const BAR_THEMES: { id: BarTheme; label: string }[] = [
  { id: "sky", label: "Sky blue (Margazhi)" },
  { id: "house", label: "House colours (ink and marigold)" },
  { id: "festive", label: "Festive red" },
];

export interface BarItem {
  id: string;
  /** Shown on the ribbon: short, e.g. "Margazhi 27 is coming". */
  title: string;
  /** One line after it. */
  message: string;
  /** An https link or a site path ("/events"); empty for none. */
  linkUrl: string;
  /** The link's words, e.g. "Visit the site". */
  linkLabel: string;
  theme: BarTheme;
  /** Last day it shows (YYYY-MM-DD, India time); empty = until switched off. */
  until: string;
  places: Record<BarPlace, boolean>;
  active: boolean;
}

export interface BarConfig {
  enabled: boolean;
  items: BarItem[];
  updatedAt?: string;
  updatedBy?: string;
}

export const BAR_LIMITS = { items: 10, title: 80, message: 160, linkLabel: 30 } as const;

/** Fired on window when a super admin saves the bar, so bars on the same page look again. */
export const BAR_CHANGED = "kz-bar-changed";

/** What the bar shows before anyone has saved: the house's official Margazhi announcement. */
export const STARTING_ITEMS: BarItem[] = [
  {
    id: "margazhi-27",
    title: "Margazhi 27 is coming",
    message: "Get ready for the fun! Round up your friends, clear your calendar and watch this space.",
    linkUrl: "https://margazhi.iitmparadox.org/",
    linkLabel: "See what's coming",
    theme: "sky",
    until: "",
    places: { website: true, portal: true, events: true },
    active: true,
  },
];

export const STARTING_CONFIG: BarConfig = { enabled: true, items: STARTING_ITEMS };

/** Today in India, YYYY-MM-DD. */
export const todayIST = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

/** The announcements to show in one place right now. */
export function showing(config: BarConfig, place: BarPlace, today = todayIST()): BarItem[] {
  if (!config.enabled) return [];
  return config.items.filter((i) => i.active && i.places[place] && (!i.until || i.until >= today));
}

const isLink = (v: string) => !v || /^https:\/\/[^\s]+$/i.test(v) || /^\/[^\s/][^\s]*$|^\/$/.test(v);

/** Checks a config sent by the editor; returns it cleaned, or an error to show. */
export function cleanConfig(input: unknown): { config?: BarConfig; error?: string } {
  const raw = (input ?? {}) as Partial<BarConfig>;
  if (!Array.isArray(raw.items)) return { error: "Send the list of announcements." };
  if (raw.items.length > BAR_LIMITS.items) return { error: `Keep it to ${BAR_LIMITS.items} announcements.` };
  const items: BarItem[] = [];
  for (const [n, r] of (raw.items as Partial<BarItem>[]).entries()) {
    const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    const title = str(r.title, BAR_LIMITS.title);
    const linkUrl = str(r.linkUrl, 600);
    const until = str(r.until, 10);
    if (title.length < 2) return { error: `Announcement ${n + 1} needs a title.` };
    if (!isLink(linkUrl)) return { error: `Announcement ${n + 1}: the link must start with https:// or /.` };
    if (until && !/^\d{4}-\d{2}-\d{2}$/.test(until)) return { error: `Announcement ${n + 1}: the last day must be a date.` };
    const places = (r.places ?? {}) as Partial<Record<BarPlace, unknown>>;
    items.push({
      id: str(r.id, 60) || `a-${Date.now().toString(36)}-${n}`,
      title,
      message: str(r.message, BAR_LIMITS.message),
      linkUrl,
      linkLabel: str(r.linkLabel, BAR_LIMITS.linkLabel) || (linkUrl ? "Find out more" : ""),
      theme: BAR_THEMES.some((t) => t.id === r.theme) ? (r.theme as BarTheme) : "house",
      until,
      places: { website: places.website === true, portal: places.portal === true, events: places.events === true },
      active: r.active !== false,
    });
  }
  return { config: { enabled: raw.enabled !== false, items } };
}
