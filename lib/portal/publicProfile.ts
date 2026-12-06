// ─────────────────────────────────────────────────────────────────────────────
// A member's public profile: the extra things they choose to show about
// themselves. Any member can fill it in from their portal profile; for
// council members it appears on their public page at /council/<name>.
// Stored in Firestore at publicProfiles/{uid}, with their email so a council
// row (which carries an email) can find it.
// ─────────────────────────────────────────────────────────────────────────────
import { cleanHttpsUrl } from "@/lib/portal/communityPages";

export interface PublicProfile {
  /** One line about what they do, e.g. "Data science, Diploma level, loves chess". */
  headline?: string;
  about?: string;
  skills?: string[];
  linkedin?: string;
  github?: string;
  instagram?: string;
  website?: string;
  /** Show the email/phone from their council entry on the public page. */
  showEmail?: boolean;
  showPhone?: boolean;
}

export const PROFILE_LIMITS = { headline: 90, about: 600, skill: 30, skills: 10 } as const;

const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Only known fields, trimmed; links https only. */
export function cleanProfile(body: Record<string, unknown>): PublicProfile {
  const skills = Array.isArray(body.skills) ? body.skills : typeof body.skills === "string" ? body.skills.split(",") : [];
  return {
    headline: str(body.headline, PROFILE_LIMITS.headline),
    about: str(body.about, PROFILE_LIMITS.about),
    skills: Array.from(new Set(skills.map((s) => str(s, PROFILE_LIMITS.skill)).filter(Boolean))).slice(0, PROFILE_LIMITS.skills),
    linkedin: cleanHttpsUrl(body.linkedin),
    github: cleanHttpsUrl(body.github),
    instagram: cleanHttpsUrl(body.instagram),
    website: cleanHttpsUrl(body.website),
    showEmail: body.showEmail !== false,
    showPhone: body.showPhone === true,
  };
}
