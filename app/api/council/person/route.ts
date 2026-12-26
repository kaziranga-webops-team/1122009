// GET /api/council/person?slug=<name-slug>: one council member's public
// profile, for the panel that opens from their card. Public by design: it is
// what the council page shows, plus what they chose to share.
import { NextResponse } from "next/server";
import { getCouncilPerson } from "@/lib/council/councilProfile";

export const runtime = "nodejs";
export const revalidate = 300;

export async function GET(req: Request) {
  const slug = (new URL(req.url).searchParams.get("slug") || "").slice(0, 120);
  let person: Awaited<ReturnType<typeof getCouncilPerson>> = null;
  try {
    if (slug) person = await getCouncilPerson(slug);
  } catch (e) {
    // Not the same as "no such person": the panel keeps what the card already shows.
    console.error("[council/person]", e);
    return NextResponse.json({ error: "Could not be read right now." }, { status: 503 });
  }
  if (!person) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(person, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
