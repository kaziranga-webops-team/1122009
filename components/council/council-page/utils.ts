import { toMember } from "@/components/home/council/members";
import type { CouncilRow } from "@/lib/content/api";
import { communityFromRole, regionFromRole, teamOf, tenureOf, tierOf } from "@/lib/council/council";
import type { Person } from "@/components/council/council-page/types";

export function toPeople(rows: CouncilRow[]): Person[] {
  return rows
    .map((r, i) => ({
      ...toMember(r, i),
      tier: tierOf(r),
      team: teamOf(String(r["Council Type"] || "")),
      tenure: tenureOf(r),
      region: regionFromRole(String(r.Role || "")),
      community: communityFromRole(String(r.Role || ""), String(r["Council Type"] || "")),
    }))
    .filter((p) => p.name);
}
