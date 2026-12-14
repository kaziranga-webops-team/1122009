import { NextResponse } from "next/server";
import { adminConfigError, supabaseAdmin } from "@/lib/supabase/admin";
import { ApiError, requireUser, writeAudit } from "@/lib/portal/apiAuth";
import { BAR_PLACES, STARTING_CONFIG, cleanConfig, showing, type BarConfig, type BarPlace } from "@/lib/content/announcementBar";

/**
 * The announcement bar (lib/content/announcementBar.ts).
 *   GET ?place=website|portal|events  what is showing there now (public)
 *   GET ?all=1                         the whole setting, for the editor (super admins)
 *   PUT                                save the whole setting (super admins)
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KEY = "announcementBar";

async function load(): Promise<{ config: BarConfig; saved: boolean }> {
  if (adminConfigError()) return { config: STARTING_CONFIG, saved: false };
  const { data } = await supabaseAdmin().from("site_settings").select("value").eq("key", KEY).maybeSingle();
  if (!data) return { config: STARTING_CONFIG, saved: false };
  const { config } = cleanConfig(data.value);
  return { config: config ?? STARTING_CONFIG, saved: true };
}

function fail(e: unknown) {
  if (e instanceof ApiError) return e.response;
  console.error("[site-announcements]", e);
  return NextResponse.json({ error: "Could not save the announcement bar." }, { status: 500 });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  try {
    if (url.searchParams.get("all")) {
      const user = await requireUser(req);
      if (user.role !== "SUPER_ADMIN") throw new ApiError(403, "Only super admins can change the announcement bar.");
      const { config, saved } = await load();
      return NextResponse.json({ ...config, saved });
    }
    const place = url.searchParams.get("place") as BarPlace;
    if (!BAR_PLACES.some((p) => p.id === place)) return NextResponse.json({ error: "Say which place." }, { status: 400 });
    const { config } = await load();
    return NextResponse.json(showing(config, place), { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    // The bar is never worth breaking a page for.
    return NextResponse.json([]);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireUser(req);
    if (user.role !== "SUPER_ADMIN") throw new ApiError(403, "Only super admins can change the announcement bar.");
    const { config, error } = cleanConfig(await req.json().catch(() => null));
    if (!config) throw new ApiError(400, error || "Could not read the announcement bar.");
    const saved: BarConfig = { ...config, updatedAt: new Date().toISOString(), updatedBy: user.name || user.email };
    const { error: saveError } = await supabaseAdmin().from("site_settings").upsert({ key: KEY, value: saved });
    if (saveError) throw saveError;
    await writeAudit({
      actor: user,
      action: "ANNOUNCEMENT_BAR_SAVED",
      target: config.enabled ? `${config.items.filter((i) => i.active).length} showing` : "Bar switched off",
      metadata: { enabled: config.enabled, titles: config.items.map((i) => i.title) },
    });
    return NextResponse.json(saved);
  } catch (e) {
    return fail(e);
  }
}
