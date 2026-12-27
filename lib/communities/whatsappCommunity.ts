// ─────────────────────────────────────────────────────────────────────────────
// Server only. The house's one WhatsApp community: every internal community has
// its group inside it, so there is one link for everyone. Saved in Supabase
// site_settings from Admin → Community pages, and given only to members who
// have sent the join form, never on a public page.
// ─────────────────────────────────────────────────────────────────────────────
import { supabaseAdmin } from "@/lib/supabase/admin";

export const WHATSAPP_KEY = "whatsappCommunity";

/** The invite link, or "" when none is saved. Throws when it cannot be read. */
export async function whatsappCommunity(): Promise<string> {
  const { data, error } = await supabaseAdmin().from("site_settings").select("value").eq("key", WHATSAPP_KEY).maybeSingle();
  if (error) throw error;
  return cleanWhatsappUrl((data?.value as { url?: unknown } | undefined)?.url);
}

/** A WhatsApp invite over https; anything else is "". */
export function cleanWhatsappUrl(v: unknown): string {
  if (typeof v !== "string") return "";
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" && ["chat.whatsapp.com", "whatsapp.com", "www.whatsapp.com"].includes(u.hostname) && u.pathname.length > 1 ? u.toString() : "";
  } catch {
    return "";
  }
}
