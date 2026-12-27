// ─────────────────────────────────────────────────────────────────────────────
// Server only. One council member's public page: every year they served
// (from the council table) and what they chose to show about themselves
// (publicProfiles, matched by email).
// ─────────────────────────────────────────────────────────────────────────────
import { getCouncil } from "@/lib/content/server";
import { toDirectImageUrl } from "@/lib/content/api";
import { communityFromRole, personSlug, regionFromRole, tenureOf, tenures, tierOf, type Tier } from "@/lib/council/council";
import { adminConfigError, supabaseAdmin } from "@/lib/supabase/admin";
import type { PublicProfile } from "@/lib/portal/publicProfile";

export interface CouncilPerson {
  slug: string;
  name: string;
  image: string;
  tagline: string;
  email: string;
  phone: string;
  /** The council on show now, to mark it among their years. */
  currentTenure: string;
  /** newest first */
  terms: { role: string; tenure: string; tier: Tier; region: string | null; community: string | null }[];
  profile: PublicProfile;
}

export async function getCouncilPerson(slug: string): Promise<CouncilPerson | null> {
  const all = await getCouncil();
  const currentTenure = tenures(all)[0] ?? "";
  const rows = all.filter((r) => personSlug(String(r.Name || "")) === slug);
  if (!rows.length) return null;
  rows.sort((a, b) => tenureOf(b).localeCompare(tenureOf(a)));
  const latest = rows[0];
  const email = String(latest.Email || "").trim();

  // What they keep in the portal, found automatically: by the council email,
  // else by name. Their public profile, and their portal photo for a council
  // entry that has none.
  let profile: PublicProfile = {};
  let avatar = "";
  if (!adminConfigError()) {
    const db = supabaseAdmin();
    const name = String(latest.Name || "").trim();
    // Many community heads are listed by first name only, and a first name alone could be some other member's.
    const sure = /\s/.test(name) || tierOf(latest) !== "heads";
    try {
      const [byEmail, byName] = await Promise.all([
        email ? db.from("public_profiles").select("*").eq("email", email.toLowerCase()).limit(1) : null,
        sure ? db.from("public_profiles").select("*").eq("name_key", name.toLowerCase()).limit(1) : null,
      ]);
      const row = byEmail?.data?.[0] ?? byName?.data?.[0];
      if (row) {
        profile = {
          headline: row.headline, about: row.about, skills: row.skills,
          linkedin: row.linkedin ?? undefined, github: row.github ?? undefined,
          instagram: row.instagram ?? undefined, website: row.website ?? undefined,
          showEmail: row.show_email, showPhone: row.show_phone,
        } as PublicProfile;
      }
      const account = email
        ? await db.from("profiles").select("avatar_url").eq("email", email.toLowerCase()).limit(1)
        : sure ? await db.from("profiles").select("avatar_url").eq("name", name).limit(1) : null;
      avatar = String(account?.data?.[0]?.avatar_url || "");
    } catch (e) {
      console.error("[councilProfile]", e);
    }
  }

  return {
    slug,
    currentTenure,
    name: String(latest.Name).trim(),
    // this year's poster, else their latest earlier one, else their portal photo
    image: (() => {
      const withImage = rows.find((r) => String(r["Image URL"] || "").trim());
      return withImage ? toDirectImageUrl(String(withImage["Image URL"]), 900) : avatar;
    })(),
    tagline: String(latest.Tagline || "").trim(),
    // the council page already shows these; the person can hide them from their own page
    email: profile.showEmail === false ? "" : email,
    phone: profile.showPhone ? String(latest.Phone || "").trim() : "",
    terms: rows.map((r) => ({
      role: String(r.Role || "").trim(),
      tenure: tenureOf(r),
      tier: tierOf(r),
      region: regionFromRole(String(r.Role || "")),
      community: communityFromRole(String(r.Role || ""), String(r["Council Type"] || ""))?.slug ?? null,
    })),
    profile: {
      headline: profile.headline || "",
      about: profile.about || "",
      skills: profile.skills || [],
      linkedin: profile.linkedin || "",
      github: profile.github || "",
      instagram: profile.instagram || "",
      website: profile.website || "",
    },
  };
}
