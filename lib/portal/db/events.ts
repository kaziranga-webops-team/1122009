"use client";

// Events and umbrella ("main") events, read and written as the signed-in
// member. Row level security decides what each person sees: members get
// published, closed and completed events; organisers also get the drafts
// they run. So there is no "organiser query" here, just the table.

import type { EventItem, MainEvent } from "@/types/portal";
import { supabase } from "@/lib/supabase/browser";
import { EVENT, MAIN_EVENT, fromRow, toRow } from "@/lib/portal/db/map";

export const VISIBLE_STATUSES = ["PUBLISHED", "CLOSED", "COMPLETED"] as const;

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`${what}: ${error?.message ?? "unknown error"}`);
}

/** Every event this person may see, optionally narrowed. */
export async function listEvents(opts: {
  visibleOnly?: boolean;
  mainEventId?: string;
  communitySlugs?: string[] | null;
} = {}): Promise<EventItem[]> {
  let q = supabase().from("house_events").select("*");
  if (opts.visibleOnly) q = q.in("status", [...VISIBLE_STATUSES]);
  if (opts.mainEventId) q = q.eq("main_event_id", opts.mainEventId);
  if (opts.communitySlugs) q = q.in("community_slug", opts.communitySlugs.length ? opts.communitySlugs : ["-"]);
  const { data, error } = await q.order("display_order", { ascending: true, nullsFirst: false });
  if (error) fail("Could not load events", error);
  return (data ?? []).map((r) => fromRow<EventItem>(EVENT, r));
}

export async function getEvent(id: string): Promise<EventItem | null> {
  const { data, error } = await supabase().from("house_events").select("*").eq("id", id).maybeSingle();
  if (error) fail("Could not load the event", error);
  return data ? fromRow<EventItem>(EVENT, data) : null;
}

/** Just these events (those this person may see), for lists that already know which they need. */
export async function getEventsByIds(ids: string[]): Promise<EventItem[]> {
  const wanted = Array.from(new Set(ids));
  if (!wanted.length) return [];
  const { data, error } = await supabase().from("house_events").select("*").in("id", wanted);
  if (error) fail("Could not load events", error);
  return (data ?? []).map((r) => fromRow<EventItem>(EVENT, r));
}

/** An event in an umbrella event by its id or its slug. */
export async function findEvent(mainEventId: string, idOrSlug: string): Promise<EventItem | null> {
  const byId = await getEvent(idOrSlug);
  if (byId) return byId;
  const { data, error } = await supabase()
    .from("house_events")
    .select("*")
    .eq("main_event_id", mainEventId)
    .eq("slug", idOrSlug)
    .limit(1);
  if (error) fail("Could not load the event", error);
  return data?.[0] ? fromRow<EventItem>(EVENT, data[0]) : null;
}

/** Events in an umbrella event whose field equals a value (uniqueness checks). */
export async function eventsWhere(
  mainEventId: string,
  field: "name" | "slug" | "displayOrder",
  value: string | number
): Promise<EventItem[]> {
  const col = field === "displayOrder" ? "display_order" : field;
  const { data, error } = await supabase().from("house_events").select("*").eq("main_event_id", mainEventId).eq(col, value);
  if (error) fail("Could not check the event", error);
  return (data ?? []).map((r) => fromRow<EventItem>(EVENT, r));
}

export async function insertEvent(event: EventItem): Promise<void> {
  const { error } = await supabase().from("house_events").insert(toRow(EVENT, event as never));
  if (error) fail("Could not create the event", error);
}

/** Changes some of an event's fields, keeping the rest of its grouped settings. */
export async function updateEvent(id: string, patch: Partial<EventItem>): Promise<void> {
  const { data: current, error: readError } = await supabase()
    .from("house_events")
    .select("submission_settings, results, extra")
    .eq("id", id)
    .maybeSingle();
  if (readError) fail("Could not load the event", readError);
  const { error } = await supabase().from("house_events").update(toRow(EVENT, patch as never, current)).eq("id", id);
  if (error) fail("Could not save the event", error);
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase().from("house_events").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") throw new Error("This event has registrations, so it can't be deleted. Close it instead.");
    fail("Could not delete the event", error);
  }
}

// ─── Umbrella events ─────────────────────────────────────────────────────────

export async function listMainEvents(tenureId?: string): Promise<MainEvent[]> {
  let q = supabase().from("main_events").select("*");
  if (tenureId) q = q.eq("tenure_id", tenureId);
  const { data, error } = await q.order("created_at", { ascending: true });
  if (error) fail("Could not load event groups", error);
  return (data ?? []).map((r) => fromRow<MainEvent>(MAIN_EVENT, r));
}

export async function getMainEvent(id: string): Promise<MainEvent | null> {
  const { data, error } = await supabase().from("main_events").select("*").eq("id", id).maybeSingle();
  if (error) fail("Could not load the event group", error);
  return data ? fromRow<MainEvent>(MAIN_EVENT, data) : null;
}

export async function insertMainEvent(
  main: Partial<MainEvent> & { id: string; tenureId: string; coverImageUrl?: string | null }
): Promise<void> {
  const { error } = await supabase().from("main_events").insert(toRow(MAIN_EVENT, main as never));
  if (error) fail("Could not create the event group", error);
}
