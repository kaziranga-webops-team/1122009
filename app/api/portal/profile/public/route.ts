// GET/PUT /api/portal/profile/public: the signed-in member's own public profile.
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/portal/firebase/admin";
import { ApiError, requireUser } from "@/lib/portal/apiAuth";
import { cleanProfile, type PublicProfile } from "@/lib/portal/publicProfile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    const doc = await adminDb!.collection("publicProfiles").doc(user.uid).get();
    return NextResponse.json({ profile: (doc.data() as PublicProfile | undefined) ?? {} });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ error: "Could not load your profile." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const profile = cleanProfile(body);
    await adminDb!
      .collection("publicProfiles")
      .doc(user.uid)
      .set({ ...profile, email: user.email.toLowerCase(), name: user.name, nameKey: (user.name || '').trim().toLowerCase(), updatedAt: new Date().toISOString() }, { merge: true });
    return NextResponse.json({ ok: true, profile });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    console.error("[profile/public]", e);
    return NextResponse.json({ error: "Could not save your profile. Please try again." }, { status: 500 });
  }
}
