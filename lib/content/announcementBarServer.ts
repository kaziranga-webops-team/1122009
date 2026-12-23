import { adminConfigError, supabaseAdmin } from "@/lib/supabase/admin";
import { STARTING_CONFIG, cleanConfig, showing, type BarConfig, type BarItem, type BarPlace } from "@/lib/content/announcementBar";

/** The saved announcement bar, read on the server. */
export const BAR_KEY = "announcementBar";

export async function loadBar(): Promise<{ config: BarConfig; saved: boolean }> {
  if (adminConfigError()) return { config: STARTING_CONFIG, saved: false };
  const { data } = await supabaseAdmin().from("site_settings").select("value").eq("key", BAR_KEY).maybeSingle();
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
