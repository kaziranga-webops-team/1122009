/**
 * The house's regions — the same cities the meetup gallery is filed under.
 * Profiles, registrations and the member ID card all use this list.
 */
export const REGIONS = [
  'Bengaluru',
  'Chandigarh',
  'Chennai',
  'Delhi',
  'Hyderabad',
  'Kolkata',
  'Lucknow',
  'Mumbai',
  'Patna',
  'Other',
] as const;

export type Region = (typeof REGIONS)[number];

/** Matches older free-text regions ("mumbai ", "MUMBAI", "Chandigarh Region") to the list. */
export function toRegion(value: string | null | undefined): Region | '' {
  const v = (value || '')
    .trim()
    .replace(/\s+region$/i, '')
    .trim()
    .toLowerCase();
  if (!v) return '';
  const alias = v === 'bangalore' ? 'bengaluru' : v;
  return REGIONS.find((r) => r.toLowerCase() === alias) ?? 'Other';
}

/**
 * Normalizes an Allocated_Region cell from the house sheet (e.g. "Chandigarh Region" -> "Chandigarh").
 * Preserves unknown region names cleanly instead of forcing "Other" on the stored profile.
 */
export function normalizeAllocatedRegion(value: string | null | undefined): string {
  const stripped = (value || '')
    .trim()
    .replace(/\s+region$/i, '')
    .trim();
  if (!stripped) return '';
  const lower = stripped.toLowerCase() === 'bangalore' ? 'bengaluru' : stripped.toLowerCase();
  const known = REGIONS.find((r) => r.toLowerCase() === lower);
  return known ?? stripped;
}

/** How many RCs a region may have. Chennai is big enough for two; every other region has one. */
export const RC_SEATS: Partial<Record<Region, number>> = { Chennai: 2 };
export const rcSeats = (region: string) => RC_SEATS[region as Region] ?? 1;
