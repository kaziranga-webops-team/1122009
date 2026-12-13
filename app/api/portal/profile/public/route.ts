// GET/PUT /api/portal/profile/public: the signed-in member's own public profile.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ApiError, requireUser } from "@/lib/portal/apiAuth";
import { cleanProfile, type PublicProfile } from "@/lib/portal/publicProfile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    const { data } = await supabaseAdmin().from("public_profiles").select("*").eq("user_id", user.uid).maybeSingle();
    const profile: Partial<PublicProfile> = data
      ? {
          headline: data.headline,
          about: data.about,
          skills: data.skills,
          linkedin: data.linkedin ?? undefined,
          github: data.github ?? undefined,
          instagram: data.instagram ?? undefined,
          website: data.website ?? undefined,
          showEmail: data.show_email,
          showPhone: data.show_phone,
        }
      : {};
    return NextResponse.json({ profile });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ error: "Could not load your profile." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const profile = cleanProfile(body);
    const { error } = await supabaseAdmin().from("public_profiles").upsert({
      user_id: user.uid,
      email: user.email.toLowerCase(),
      name: user.name,
      name_key: (user.name || "").trim().toLowerCase(),
      headline: profile.headline,
      about: profile.about,
      skills: profile.skills,
      linkedin: profile.linkedin || null,
      github: profile.github || null,
      instagram: profile.instagram || null,
      website: profile.website || null,
      show_email: profile.showEmail,
      show_phone: profile.showPhone,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return NextResponse.json({ ok: true, profile });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    console.error("[profile/public]", e);
    return NextResponse.json({ error: "Could not save your profile. Please try again." }, { status: 500 });
  }
}
