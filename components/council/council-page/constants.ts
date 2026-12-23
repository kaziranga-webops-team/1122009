import type { Region } from "@/lib/portal/regions";

/** The colour of the stamp round each region's coordinator, arranged so no two neighbours match. */
export const REGION_FRAMES: Record<Region, string> = {
  Bengaluru: "#f6b51e",
  Chandigarh: "#0f5e48",
  Chennai: "#c8102e",
  Delhi: "#2343b8",
  Hyderabad: "#e2387a",
  Kolkata: "#f6b51e",
  Lucknow: "#0f5e48",
  Mumbai: "#2343b8",
  Patna: "#c8102e",
  Other: "#e2387a",
};

export interface Inks {
  bg: string;
  ink: string;
  label: string;
}

/** The colour each team is printed in, the same every year. */
const TEAM_INKS: Record<string, Inks> = {
  Events: { bg: "#f6b51e", ink: "#1c130c", label: "#a50d25" },
  Design: { bg: "#e2387a", ink: "#fff", label: "#fff3c4" },
  Content: { bg: "#2343b8", ink: "#f5e9cf", label: "#f6b51e" },
  "Social media": { bg: "#ef7a2d", ink: "#1c130c", label: "#5c0f14" },
  "PR & outreach": { bg: "#0f5e48", ink: "#f5e9cf", label: "#f6b51e" },
  Multimedia: { bg: "#c8102e", ink: "#fff", label: "#f6b51e" },
  Video: { bg: "#c8102e", ink: "#fff", label: "#f6b51e" },
  Web: { bg: "#1d2a5b", ink: "#f5e9cf", label: "#f2c66b" },
};

/** A team's colour; a team the house has not had before gets a plain dark one. */
export const inksOf = (team: string): Inks => TEAM_INKS[team] ?? { bg: "#1c130c", ink: "#f5e9cf", label: "#f6b51e" };
