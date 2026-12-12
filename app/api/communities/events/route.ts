// GET /api/communities/events: each community's events from the heads'
// Google Sheet, as event-feed rows keyed by community slug.
import { NextResponse } from "next/server";
import { getWorkspace } from "@/lib/communities/communitySheet";

export const revalidate = 300;

export async function GET() {
  const { events } = await getWorkspace();
  return NextResponse.json(events);
}
