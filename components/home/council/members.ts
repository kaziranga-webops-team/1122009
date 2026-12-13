import { toDirectImageUrl, type CouncilRow } from "@/lib/content/api";
import { currentCouncil, tenureOf } from "@/lib/council/council";

export type Member = {
  id: string;
  name: string;
  role: string;
  tagline: string;
  phone: string;
  email: string;
  image: string;
};

/**
 * Where a house-wide role sits: 0 House Secretary, 1 Deputy Secretary,
 * 2 Web Admin, -1 anyone else. The sheet spells it "Secratary" in places;
 * both count.
 */
export const rankOf = (role: string) => {
  const r = role.toLowerCase().replace(/secratary/g, "secretary");
  // "Deputy secretary" also contains "secretary": check the more specific roles first
  if (r.includes("deputy")) return 1;
  if (r.includes("web admin")) return 2;
  if (r.includes("house secretary") || r === "secretary") return 0;
  return -1;
};

export function toMember(row: CouncilRow, i: number): Member {
  return {
    id: `council-${i}`,
    name: (row.Name || "").trim(),
    role: (row.Role || "").trim(),
    tagline: (row.Tagline || "").trim(),
    phone: (row.Phone || row["Phone "] || row[" Phone"] || "").trim(),
    email: (row.Email || row["Email "] || row[" Email"] || "").trim(),
    image: toDirectImageUrl(row["Image URL"] || "", 800),
  };
}

/**
 * The three house-wide seats for the home page, House Secretary first. A seat
 * not filled in yet for this year is taken from the latest year that has it,
 * unless that person is already shown. Anyone without a poster this year
 * gets their latest one.
 */
export function homeCouncil(rows: CouncilRow[]): Member[] {
  const now = currentCouncil(rows).map(toMember);
  const all = [...rows].sort((a, b) => tenureOf(b).localeCompare(tenureOf(a))).map(toMember);
  const picked: Member[] = [];
  for (const seat of [0, 1, 2]) {
    const m =
      now.find((x) => x.name && rankOf(x.role) === seat) ??
      all.find((x) => x.name && rankOf(x.role) === seat && !picked.some((p) => p.name === x.name) && !now.some((p) => p.name === x.name));
    if (m && !picked.some((p) => p.name === m.name)) {
      picked.push({ ...m, image: m.image || all.find((x) => x.name === m.name && x.image)?.image || "" });
    }
  }
  return picked;
}
