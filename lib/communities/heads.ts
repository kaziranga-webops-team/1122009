// ─────────────────────────────────────────────────────────────────────────────
// Who runs each community, read from the current council list (Website →
// Council in the portal, type "Community"). Used by the communities page, each
// community's own page and the page of all heads.
// ─────────────────────────────────────────────────────────────────────────────
import { toDirectImageUrl, type CouncilRow } from "@/lib/content/api";
import { COMMUNITIES, type Community } from "@/lib/communities/communities";
import { communityFromRole, currentCouncil, personSlug, tierOf } from "@/lib/council/council";

export interface CommunityHead {
  name: string;
  /** Their community. */
  slug: string;
  coHead: boolean;
  /** Empty when they have no photo yet: a drawn person stands in. */
  image: string;
  /** A line in their own words. */
  tagline: string;
  /** Their profile on the council page, when there is a way to reach them on it. */
  profile: string;
}

export const isCoHead = (role: string) => /\bco-?\s?head\b/i.test(role);

/** "Head of Codest", "Co-head of Rangmanch". */
export const headTitle = (c: Pick<Community, "name">, coHead = false) => `${coHead ? "Co-head" : "Head"} of ${c.name.replace(/^The /, "the ")}`;

/** This year's community heads: in the communities' own order, heads before co-heads. */
export function communityHeads(rows: CouncilRow[]): CommunityHead[] {
  const heads = currentCouncil(rows)
    .filter((r) => tierOf(r) === "heads" && String(r.Name || "").trim())
    .flatMap((r) => {
      const role = String(r.Role || "");
      const c = communityFromRole(role, String(r["Council Type"] || ""));
      if (!c) return [];
      const name = String(r.Name).trim();
      return [
        {
          name,
          slug: c.slug,
          coHead: isCoHead(role),
          image: toDirectImageUrl(String(r["Image URL"] || ""), 800),
          tagline: String(r.Tagline || "").trim(),
          profile: r.Phone || r.Email ? `/council?person=${personSlug(name)}` : "",
        },
      ];
    });
  const place = (h: CommunityHead) => COMMUNITIES.findIndex((c) => c.slug === h.slug) * 2 + (h.coHead ? 1 : 0);
  return heads.sort((a, b) => place(a) - place(b));
}

/** Just the face from a photo on Cloudinary, centred, for a circle; any other picture is left as it is. */
export const faceOnly = (url: string) => url.replace(/\bc_limit,w_\d+/, "c_thumb,g_face,z_0.7,w_240,h_240");

/** A few faces to stand for them all: people with a photo, each from a different community. */
export function headFaces(heads: CommunityHead[], count = 3): CommunityHead[] {
  const seen = new Set<string>();
  return heads.filter((h) => h.image && !seen.has(h.slug) && seen.add(h.slug)).slice(0, count);
}
