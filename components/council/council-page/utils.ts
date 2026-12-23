import { toDirectImageUrl, type CouncilRow } from "@/lib/content/api";
import { communityFromRole, personSlug, regionFromRole, teamOf, tenureOf, tenures, tierOf } from "@/lib/council/council";
import type { Person } from "@/components/council/council-page/types";

export function toPeople(rows: CouncilRow[]): Person[] {
  const people = rows
    .map((r, i) => ({
      id: `council-${i}`,
      name: (r.Name || "").trim(),
      role: (r.Role || "").trim(),
      tagline: (r.Tagline || "").trim(),
      phone: (r.Phone || "").trim(),
      email: (r.Email || "").trim(),
      image: toDirectImageUrl(r["Image URL"] || "", 800),
      tier: tierOf(r),
      team: teamOf(String(r["Council Type"] || "")),
      tenure: tenureOf(r),
      region: regionFromRole(String(r.Role || "")),
      community: communityFromRole(String(r.Role || ""), String(r["Council Type"] || "")),
    }))
    .filter((p) => p.name);
  // What they last did on an earlier council, so a returning member's card can say so.
  return people.map((p) => {
    const past = people.filter((q) => q.tenure < p.tenure && personSlug(q.name) === personSlug(p.name)).sort((a, b) => b.tenure.localeCompare(a.tenure))[0];
    return { ...p, before: past ? { role: past.role, tenure: past.tenure } : null };
  });
}

/** The upper council by post; the live list spells "Secretary" more than one way. */
export function podiumOf(people: Person[]) {
  const has = (p: Person, w: string) => p.role.toLowerCase().replace(/secratary/g, "secretary").includes(w);
  const secretary = people.find((p) => has(p, "secretary") && !has(p, "deputy"));
  const deputy = people.find((p) => has(p, "deputy"));
  const web = people.find((p) => has(p, "web"));
  return { secretary, deputy, web, rest: people.filter((p) => p !== secretary && p !== deputy && p !== web) };
}

/** One year's council; someone with no poster that year shows their latest other one. */
export const councilOf = (people: Person[], tenure: string) =>
  people
    .filter((p) => p.tenure === tenure)
    .map((p) => (p.image ? p : { ...p, image: people.filter((q) => q.name === p.name && q.image).sort((a, b) => b.tenure.localeCompare(a.tenure))[0]?.image ?? "" }));

/**
 * The upper council for the home page. A post nobody holds yet this year is
 * taken from the latest year that has it, unless that person is shown already.
 */
export function currentLeaders(rows: CouncilRow[]): Person[] {
  const people = toPeople(rows);
  const now = councilOf(people, tenures(rows)[0] ?? "");
  const have = podiumOf(now.filter((p) => p.tier === "leadership"));
  const earlier = people.filter((p) => p.tier === "leadership" && !now.some((q) => q.name === p.name)).sort((a, b) => b.tenure.localeCompare(a.tenure));
  const past = podiumOf(earlier);
  return [have.secretary ?? past.secretary, have.deputy ?? past.deputy, have.web ?? past.web].filter((p) => !!p);
}
