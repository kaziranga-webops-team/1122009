// ─────────────────────────────────────────────────────────────────────────────
// Contributors: members who help the house from outside the council. They
// don't edit anything; they take part in every event, win flagship events,
// guide people and sometimes take sessions.
// Admins (and RCs) add them in the portal; anyone on the list can add a photo
// of themselves from their profile. Stored in Firestore at contributors/{id};
// the public page shows name, what they helped with, the year and the photo.
// ─────────────────────────────────────────────────────────────────────────────

export interface Contributor {
  id: string;
  name: string;
  /** How they help, in a line: "Won Paradox and took Python revision sessions". */
  contribution: string;
  /** Council year they helped, e.g. "2026-27". */
  tenure: string;
  photo?: string;
  /** Only in the portal: used to let them add their own photo. Never public. */
  email?: string;
  createdAt?: string;
}

export const CONTRIBUTOR_LIMITS = { name: 80, contribution: 160, tenure: 9 } as const;

const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export function cleanContributor(body: Record<string, unknown>) {
  return {
    name: str(body.name, CONTRIBUTOR_LIMITS.name),
    contribution: str(body.contribution, CONTRIBUTOR_LIMITS.contribution),
    tenure: str(body.tenure, CONTRIBUTOR_LIMITS.tenure),
    email: str(body.email, 120).toLowerCase(),
  };
}
