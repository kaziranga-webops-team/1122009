// /api/portal/contributors: admins and RCs manage the contributors list
// (members who help from outside the council).
//   GET → every contributor (with emails)   POST → add   PATCH → edit   DELETE ?id= → remove
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { adminDb } from "@/lib/portal/firebase/admin";
import { ApiError, requireUser, writeAudit } from "@/lib/portal/apiAuth";
import { canUsePortalAdmin } from "@/lib/portal/permissions";
import { cleanContributor, type Contributor } from "@/lib/portal/contributors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function manager(req: Request) {
  const user = await requireUser(req);
  if (!canUsePortalAdmin(user.role)) throw new ApiError(403, "Only admins and RCs can change the contributors list.");
  return user;
}

const done = () => {
  revalidatePath("/api/contributors");
  return NextResponse.json({ ok: true });
};

export async function GET(req: Request) {
  try {
    await manager(req);
    const snap = await adminDb!.collection("contributors").get();
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Contributor, "id">) }));
    list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    return NextResponse.json({ contributors: list });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ error: "Could not load contributors." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await manager(req);
    const c = cleanContributor((await req.json().catch(() => ({}))) as Record<string, unknown>);
    if (!c.name) throw new ApiError(400, "Add their name.");
    if (!c.contribution) throw new ApiError(400, "Say in a line how they help: events, sessions, guiding people.");
    const ref = await adminDb!.collection("contributors").add({ ...c, createdAt: new Date().toISOString(), addedBy: user.uid });
    await writeAudit({ actor: user, action: "CONTRIBUTOR_ADDED", target: c.name, metadata: { id: ref.id } });
    return done();
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ error: "Could not add them. Try again." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await manager(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) throw new ApiError(400, "Which contributor?");
    const c = cleanContributor(body);
    const patch: Record<string, string> = { ...c, updatedAt: new Date().toISOString() };
    if (body.photo === "") patch.photo = "";
    await adminDb!.collection("contributors").doc(id).set(patch, { merge: true });
    await writeAudit({ actor: user, action: "CONTRIBUTOR_UPDATED", target: c.name, metadata: { id } });
    return done();
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ error: "Could not save. Try again." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await manager(req);
    const id = new URL(req.url).searchParams.get("id") || "";
    if (!id) throw new ApiError(400, "Which contributor?");
    await adminDb!.collection("contributors").doc(id).delete();
    await writeAudit({ actor: user, action: "CONTRIBUTOR_REMOVED", target: id, metadata: { id } });
    return done();
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ error: "Could not remove them. Try again." }, { status: 500 });
  }
}
