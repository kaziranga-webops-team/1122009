/** The festivals whose winners go up on the Achievers page, in page order. */
export const FESTIVALS = ["Paradox", "Margazhi", "Savan"] as const;
export type Festival = (typeof FESTIVALS)[number];

export const PLACES = ["1st", "2nd", "3rd"] as const;

/** One win: a person, or a team with one photo between them. */
export interface Win {
  id: string;
  names: string[];
  festival: string;
  year: number;
  event: string;
  place: string;
  photo: string;
}

export interface FestivalWins {
  festival: Festival;
  /** Newest year first; wins stay in the order set in the portal. */
  years: { year: number; wins: Win[] }[];
}

/** "Rahul Sen, Priya Nair" → each name. */
export const splitNames = (names: string) => names.split(/[,\n]/).map((n) => n.trim()).filter(Boolean);

/** The wins by festival and year. A festival with no wins yet is left out. */
export function byFestival(wins: Win[]): FestivalWins[] {
  return FESTIVALS.map((festival) => {
    const mine = wins.filter((w) => w.festival === festival);
    const years = Array.from(new Set(mine.map((w) => w.year))).sort((a, b) => b - a);
    return { festival, years: years.map((year) => ({ year, wins: mine.filter((w) => w.year === year) })) };
  }).filter((f) => f.years.length > 0);
}
