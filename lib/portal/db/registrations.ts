"use client";

// Registrations, team invitations and their reads, as the signed-in member.
// Row level security: you see your own registrations; organisers see the
// ones for events they run. Seat counts are kept by the database, so
// nothing here touches an event's count.

import type { Registration, TeamInvitation } from "@/types/portal";
import { RECENT_ROWS, everyRow } from "@/lib/core/everyRow";
import { supabase } from "@/lib/supabase/browser";
import { REGISTRATION, TEAM_INVITATION, fromRow, toRow } from "@/lib/portal/db/map";

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`${what}: ${error?.message ?? "unknown error"}`);
}

/** Older registrations kept contact details under plain names; prefer the snapshot. */
function withSnapshots(r: Registration): Registration {
  const legacy = r as Registration & Record<string, string | undefined>;
  return {
    ...r,
    nameSnapshot: r.nameSnapshot || legacy.name || "",
    emailSnapshot: r.emailSnapshot || legacy.email || "",
    phoneSnapshot: r.phoneSnapshot || legacy.phone || "",
    regionSnapshot: r.regionSnapshot || legacy.region || "",
    levelSnapshot: r.levelSnapshot || legacy.level || "",
    programmeSnapshot: r.programmeSnapshot || legacy.programme || "",
  };
}

/**
 * Registrations, newest first. One event's register comes back whole; a list
 * across events stops at the latest RECENT_ROWS (the rest are in Supabase).
 */
export async function listRegistrations(opts: {
  userId?: string;
  userIds?: string[];
  eventId?: string;
  teamId?: string;
  status?: Registration["status"];
  communitySlugs?: string[] | null;
} = {}): Promise<Registration[]> {
  const rows = (from: number, to: number) => {
    let q = supabase().from("registrations").select("*");
    if (opts.userId) q = q.eq("user_id", opts.userId);
    if (opts.userIds) q = q.in("user_id", opts.userIds);
    if (opts.eventId) q = q.eq("event_id", opts.eventId);
    if (opts.teamId) q = q.eq("team_id", opts.teamId);
    if (opts.status) q = q.eq("status", opts.status);
    if (opts.communitySlugs) q = q.in("community_slug", opts.communitySlugs.length ? opts.communitySlugs : ["-"]);
    return q.order("created_at", { ascending: false }).order("id").range(from, to);
  };
  const narrow = opts.userId || opts.userIds || opts.eventId || opts.teamId;
  const { data, error } = narrow ? await everyRow<Record<string, unknown>>(rows) : await rows(0, RECENT_ROWS - 1);
  if (error) fail("Could not load registrations", error);
  return (data ?? []).map((r) => withSnapshots(fromRow<Registration>(REGISTRATION, r)));
}

/** How many registrations have a status, across every event: counted by the database. */
export async function countRegistrations(status: Registration["status"]): Promise<number> {
  const { count, error } = await supabase().from("registrations").select("id", { count: "exact", head: true }).eq("status", status);
  if (error) fail("Could not count registrations", error);
  return count ?? 0;
}

export async function insertRegistration(reg: Registration): Promise<void> {
  const { error } = await supabase().from("registrations").insert(toRow(REGISTRATION, reg as never));
  // The database refuses a full event or a second registration (0019) in words
  // meant for the member.
  if (error?.code?.startsWith("KZ")) throw new Error(error.message);
  if (error) fail("Could not register", error);
}

export async function updateRegistration(id: string, patch: Partial<Registration>): Promise<void> {
  const keepsExtra = Object.keys(patch).some((k) => !(k in REGISTRATION.cols));
  let current: Record<string, unknown> | null = null;
  if (keepsExtra) {
    const { data } = await supabase().from("registrations").select("extra").eq("id", id).maybeSingle();
    current = data;
  }
  const { error } = await supabase().from("registrations").update(toRow(REGISTRATION, patch as never, current)).eq("id", id);
  if (error) fail("Could not save the registration", error);
}

// ─── Team invitations ────────────────────────────────────────────────────────

export async function getInvitation(id: string): Promise<TeamInvitation | null> {
  const { data, error } = await supabase().from("team_invitations").select("*").eq("id", id).maybeSingle();
  if (error) fail("Could not load the invitation", error);
  return data ? fromRow<TeamInvitation>(TEAM_INVITATION, data) : null;
}

export async function listInvitations(opts: { teamRegistrationId?: string; inviteeEmail?: string } = {}): Promise<TeamInvitation[]> {
  let q = supabase().from("team_invitations").select("*");
  if (opts.teamRegistrationId) q = q.eq("team_registration_id", opts.teamRegistrationId);
  if (opts.inviteeEmail) q = q.eq("invitee_email", opts.inviteeEmail.toLowerCase());
  const { data, error } = await q.order("created_at", { ascending: false });
  if (error) fail("Could not load invitations", error);
  return (data ?? []).map((r) => fromRow<TeamInvitation>(TEAM_INVITATION, r));
}

export async function updateInvitation(id: string, patch: Partial<TeamInvitation>): Promise<void> {
  const { error } = await supabase().from("team_invitations").update(toRow(TEAM_INVITATION, patch as never)).eq("id", id);
  if (error) fail("Could not update the invitation", error);
}
