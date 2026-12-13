"use client";

// Registrations, team invitations and their reads, as the signed-in member.
// Row level security: you see your own registrations; organisers see the
// ones for events they run. Seat counts are kept by the database, so
// nothing here touches an event's count.

import type { Registration, TeamInvitation } from "@/types/portal";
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

export async function listRegistrations(opts: {
  userId?: string;
  eventId?: string;
  teamId?: string;
  status?: Registration["status"];
  communitySlugs?: string[] | null;
} = {}): Promise<Registration[]> {
  let q = supabase().from("registrations").select("*");
  if (opts.userId) q = q.eq("user_id", opts.userId);
  if (opts.eventId) q = q.eq("event_id", opts.eventId);
  if (opts.teamId) q = q.eq("team_id", opts.teamId);
  if (opts.status) q = q.eq("status", opts.status);
  if (opts.communitySlugs) q = q.in("community_slug", opts.communitySlugs.length ? opts.communitySlugs : ["-"]);
  const { data, error } = await q.order("created_at", { ascending: false });
  if (error) fail("Could not load registrations", error);
  return (data ?? []).map((r) => withSnapshots(fromRow<Registration>(REGISTRATION, r)));
}

export async function getRegistration(id: string): Promise<Registration | null> {
  const { data, error } = await supabase().from("registrations").select("*").eq("id", id).maybeSingle();
  if (error) fail("Could not load the registration", error);
  return data ? withSnapshots(fromRow<Registration>(REGISTRATION, data)) : null;
}

export async function insertRegistration(reg: Registration): Promise<void> {
  const { error } = await supabase().from("registrations").insert(toRow(REGISTRATION, reg as never));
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
