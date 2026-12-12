import { NextResponse } from "next/server";
import { getEvents } from "@/lib/content/server";

export const revalidate = 300;

export async function GET() {
  try {
    return NextResponse.json(await getEvents());
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
