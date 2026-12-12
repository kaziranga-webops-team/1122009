// ─────────────────────────────────────────────────────────────────────────────
// Server only. One council member's public page: every year they served
// (from the council table) and what they chose to show about themselves
// (publicProfiles, matched by email).
// ─────────────────────────────────────────────────────────────────────────────
import { getCouncil } from "@/lib/content/server";
import { toDirectImageUrl } from "@/lib/content/api";
import { communityFromRole, personSlug, regionFromRole, tenureOf, tenures, tierOf, type Tier } from "@/lib/council/council";
import { adminDb } from "@/lib/portal/firebase/admin";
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
  const all = await getCouncil().catch(() => []);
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
  if (adminDb) {
    const name = String(latest.Name || "").trim();
    try {
      const [byEmail, byName] = await Promise.all([
        email ? adminDb.collection("publicProfiles").where("email", "==", email.toLowerCase()).limit(1).get() : null,
        adminDb.collection("publicProfiles").where("nameKey", "==", name.toLowerCase()).limit(1).get(),
      ]);
      const doc = (byEmail && !byEmail.empty ? byEmail : byName).docs[0];
      if (doc) profile = doc.data() as PublicProfile;
      const account = email
        ? await adminDb.collection("users").where("email", "==", email).limit(1).get()
        : await adminDb.collection("users").where("name", "==", name).limit(1).get();
      avatar = String((account.docs[0]?.data() as { avatarUrl?: string } | undefined)?.avatarUrl || "");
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
