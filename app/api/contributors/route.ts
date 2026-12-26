// GET /api/contributors: the public thank-you list (no emails).
import { feed } from "@/lib/content/lastGood";
import { adminConfigError, supabaseAdmin } from "@/lib/supabase/admin";
import type { Contributor } from "@/lib/portal/contributors";

export const runtime = "nodejs";
export const revalidate = 300;

async function getContributors(): Promise<Contributor[]> {
  if (adminConfigError()) return [];
  const { data, error } = await supabaseAdmin().from("contributors").select("id, name, contribution, tenure, photo");
  if (error) throw error;
  const list: Contributor[] = (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    contribution: c.contribution || "",
    tenure: c.tenure || "",
    photo: c.photo || undefined,
  }));
  return list.sort((a, b) => b.tenure.localeCompare(a.tenure) || a.name.localeCompare(b.name));
}

export const GET = feed(getContributors);
