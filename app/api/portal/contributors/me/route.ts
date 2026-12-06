// /api/portal/contributors/me: a contributor's own entry.
//   GET → { contributor | null }   POST (multipart "file") → upload their photo   DELETE → remove their photo
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/portal/firebase/admin";
import { ApiError, requireUser } from "@/lib/portal/apiAuth";
import { UploadError, uploadImage } from "@/lib/portal/cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function mine(req: Request) {
  const user = await requireUser(req);
  const snap = await adminDb!.collection("contributors").where("email", "==", user.email.toLowerCase()).limit(1).get();
  return snap.empty ? null : snap.docs[0];
}

export async function GET(req: Request) {
  try {
    const doc = await mine(req);
    return NextResponse.json({ contributor: doc ? { id: doc.id, ...doc.data() } : null });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ contributor: null });
  }
}

export async function POST(req: Request) {
  try {
    const doc = await mine(req);
    if (!doc) throw new ApiError(403, "You are not on the contributors list.");
    const form = await req.formData();
    const url = await uploadImage(form.get("file"), "kaziranga-contributors");
    await doc.ref.set({ photo: url, updatedAt: new Date().toISOString() }, { merge: true });
    revalidatePath("/api/contributors");
    return NextResponse.json({ ok: true, photo: url });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    if (e instanceof UploadError) return NextResponse.json({ error: e.message }, { status: e.status });
    return NextResponse.json({ error: "Upload failed. Try again." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const doc = await mine(req);
    if (!doc) throw new ApiError(403, "You are not on the contributors list.");
    await doc.ref.set({ photo: "", updatedAt: new Date().toISOString() }, { merge: true });
    revalidatePath("/api/contributors");
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ error: "Could not remove your photo. Try again." }, { status: 500 });
  }
}
