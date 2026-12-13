// GET /api/contributors: the public thank-you list (no emails).
import { NextResponse } from "next/server";
import { adminConfigError, supabaseAdmin } from "@/lib/supabase/admin";
import type { Contributor } from "@/lib/portal/contributors";

export const runtime = "nodejs";
export const revalidate = 300;

export async function GET() {
  if (adminConfigError()) return NextResponse.json([]);
  try {
    const { data, error } = await supabaseAdmin().from("contributors").select("id, name, contribution, tenure, photo");
    if (error) throw error;
    const list: Contributor[] = (data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      contribution: c.contribution || "",
      tenure: c.tenure || "",
      photo: c.photo || undefined,
    }));
    list.sort((a, b) => b.tenure.localeCompare(a.tenure) || a.name.localeCompare(b.name));
    return NextResponse.json(list);
  } catch (e) {
    console.error("[contributors]", e);
    return NextResponse.json([]);
  }
}
