import type { JoinAnswers } from "@/lib/communities/communityJoin";

/** A join request as GET /api/communities/join?mine=1 returns it. */
export interface SavedJoin {
  slug: string;
  createdAt: string;
  updatedAt: string;
  form: { communities?: string[]; name?: string; region?: string; phone?: string; extra?: JoinAnswers["extra"] } | null;
}
