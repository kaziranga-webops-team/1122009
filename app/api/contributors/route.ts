// GET /api/contributors: the public thank-you list (no emails).
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/portal/firebase/admin";
import type { Contributor } from "@/lib/portal/contributors";

export const runtime = "nodejs";
export const revalidate = 300;

export async function GET() {
  if (!adminDb) return NextResponse.json([]);
  try {
    const snap = await adminDb.collection("contributors").get();
    const list: Contributor[] = snap.docs.map((d) => {
      const c = d.data() as Contributor;
      return { id: d.id, name: c.name, contribution: c.contribution || "", tenure: c.tenure || "", photo: c.photo || undefined };
    });
    list.sort((a, b) => b.tenure.localeCompare(a.tenure) || a.name.localeCompare(b.name));
    return NextResponse.json(list);
  } catch (e) {
    console.error("[contributors]", e);
    return NextResponse.json([]);
  }
}
