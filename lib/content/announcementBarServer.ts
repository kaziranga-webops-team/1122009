import { adminConfigError, supabaseAdmin } from "@/lib/supabase/admin";
import { STARTING_CONFIG, cleanConfig, showing, type BarConfig, type BarItem, type BarPlace } from "@/lib/content/announcementBar";

/** The saved announcement bar, read on the server. */
export const BAR_KEY = "announcementBar";

/**
 * The setting, or the built-in one when nothing was ever saved. Throws when it
 * cannot be read: the built-in bar in its place would show visitors old news
 * the house had switched off, and in the editor would be saved over theirs.
 */
export async function loadBar(): Promise<{ config: BarConfig; saved: boolean }> {
  if (adminConfigError()) return { config: STARTING_CONFIG, saved: false };
  const { data, error } = await supabaseAdmin().from("site_settings").select("value").eq("key", BAR_KEY).maybeSingle();
  if (error) throw error;
  if (!data) return { config: STARTING_CONFIG, saved: false };
  const { config } = cleanConfig(data.value);
  return { config: config ?? STARTING_CONFIG, saved: true };
}

/** What shows in a place now, for a page to draw from its first paint. Never worth breaking the page for. */
export async function barItems(place: BarPlace): Promise<BarItem[] | undefined> {
  try {
    return showing((await loadBar()).config, place);
  } catch {
    return undefined;
  }
}
