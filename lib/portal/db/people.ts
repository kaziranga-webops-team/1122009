"use client";

// Profiles, notifications, the audit log, council years and announcements,
// as the signed-in member (row level security applies).

import type { AuditLog, NotificationItem, Tenure, UserProfile } from "@/types/portal";
import type { Announcement } from "@/lib/portal/announcements";
import { RECENT_ROWS } from "@/lib/core/everyRow";
import { supabase } from "@/lib/supabase/browser";
import {
  ANNOUNCEMENT, AUDIT, PROFILE, TENURE, fromRow, notificationFromRow, notificationToRow, toRow,
} from "@/lib/portal/db/map";

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`${what}: ${error?.message ?? "unknown error"}`);
}

// ─── Profiles ────────────────────────────────────────────────────────────────

/** What members may change on their own profile; everything else is the house's. */
export const MEMBER_EDITABLE = ["name", "phone", "level", "levelConfirmedAt", "programme", "avatarUrl", "lastLoginAt"] as const;

export async function getProfile(uid: string): Promise<UserProfile | null> {
  const { data, error } = await supabase().from("profiles").select("*").eq("id", uid).maybeSingle();
  if (error) fail("Could not load the profile", error);
  return data ? fromRow<UserProfile>(PROFILE, data) : null;
}

/**
 * People for the People screens: everyone who runs something, and the latest
 * RECENT_ROWS to join. The rest are looked after in Supabase itself, so the
 * portal never loads thousands of people to show a table.
 */
export async function listProfiles(): Promise<UserProfile[]> {
  const table = () => supabase().from("profiles").select("*");
  const [leads, latest] = await Promise.all([
    table().neq("role", "USER"),
    table().order("created_at", { ascending: false }).limit(RECENT_ROWS),
  ]);
  const error = leads.error ?? latest.error;
  if (error) fail("Could not load members", error);
  const byId = new Map([...(leads.data ?? []), ...(latest.data ?? [])].map((r) => [String(r.id), r]));
  return Array.from(byId.values())
    .map((r) => fromRow<UserProfile>(PROFILE, r))
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
}

/** The latest people whose access has ended. */
export async function listPastProfiles(max = 100): Promise<UserProfile[]> {
  const { data, error } = await supabase().from("profiles").select("*").eq("is_access_revoked", true).order("updated_at", { ascending: false }).limit(max);
  if (error) fail("Could not load past members", error);
  return (data ?? []).map((r) => fromRow<UserProfile>(PROFILE, r));
}

/** How many people have access, in all or in some roles: counted by the database, not by loading them. */
export async function countMembers(roles?: UserProfile["role"][]): Promise<number> {
  let q = supabase().from("profiles").select("id", { count: "exact", head: true }).eq("is_access_revoked", false);
  if (roles) q = q.in("role", roles);
  const { count, error } = await q;
  if (error) fail("Could not count members", error);
  return count ?? 0;
}

/** A member's own edit: only the editable fields are sent. */
export async function updateOwnProfile(uid: string, patch: Partial<UserProfile>): Promise<void> {
  const allowed: Partial<UserProfile> = {};
  for (const k of MEMBER_EDITABLE) if (patch[k] !== undefined) (allowed as Record<string, unknown>)[k] = patch[k];
  if (!Object.keys(allowed).length) return;
  const { error } = await supabase().from("profiles").update(toRow(PROFILE, allowed as never)).eq("id", uid);
  if (error) fail("Could not save your profile", error);
}

/** A super admin's edit of someone's profile (role, communities, access). */
export async function updateProfileAsAdmin(uid: string, patch: Partial<UserProfile>): Promise<void> {
  const { error } = await supabase().from("profiles").update(toRow(PROFILE, patch as never)).eq("id", uid);
  if (error) fail("Could not save the profile", error);
}

/** Calls back with a profile whenever it changes; returns an unsubscribe. */
export function watchProfile(uid: string, onChange: (p: UserProfile) => void): () => void {
  const channel = supabase()
    .channel(`profile:${uid}`)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${uid}` }, (payload) =>
      onChange(fromRow<UserProfile>(PROFILE, payload.new as Record<string, unknown>))
    )
    .subscribe();
  return () => void supabase().removeChannel(channel);
}

/** Calls back with every profile whenever any changes (role manager). */
export function watchProfiles(onChange: (all: UserProfile[]) => void, onError?: (e: Error) => void): () => void {
  // Loaded once; after that only the changed profile is swapped in. Every
  // sign-in touches a profile, so loading the list again each time would keep
  // this screen (and the database) busy all day.
  let all: Map<string, UserProfile> | null = null;
  const early: UserProfile[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  const show = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => all && onChange(Array.from(all.values()).sort((a, b) => (a.name || "").localeCompare(b.name || ""))), 250);
  };
  listProfiles()
    .then((list) => {
      all = new Map(list.map((p) => [p.uid, p]));
      for (const p of early) all.set(p.uid, p);
      onChange(Array.from(all.values()));
    })
    .catch((e) => onError?.(e));
  const channel = supabase()
    .channel("profiles:all")
    .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, (payload) => {
      if (payload.eventType === "DELETE") all?.delete(String((payload.old as { id?: string }).id));
      else {
        const p = fromRow<UserProfile>(PROFILE, payload.new as Record<string, unknown>);
        if (all) all.set(p.uid, p);
        else early.push(p);
      }
      show();
    })
    .subscribe();
  return () => {
    if (timer) clearTimeout(timer);
    void supabase().removeChannel(channel);
  };
}

// ─── Notifications ───────────────────────────────────────────────────────────

export async function addNotification(n: Partial<NotificationItem> & { userId: string; title: string }): Promise<void> {
  const { error } = await supabase().from("notifications").insert(notificationToRow({ read: false, ...n }));
  if (error) fail("Could not send the notification", error);
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase().from("notifications").update({ read: true }).eq("id", id);
  if (error) fail("Could not mark it read", error);
}

/** Everything the bell may show this person (row level security filters it). */
export async function listNotifications(): Promise<NotificationItem[]> {
  const { data, error } = await supabase().from("notifications").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) fail("Could not load notifications", error);
  return (data ?? []).map((r) => notificationFromRow<NotificationItem>(r));
}

/** The house-wide notices this person has read (on any device). */
export async function listReadReceipts(): Promise<Set<string>> {
  const { data, error } = await supabase().from("notification_reads").select("notification_id").order("read_at", { ascending: false }).limit(1000);
  if (error) fail("Could not load read notices", error);
  return new Set((data ?? []).map((r) => r.notification_id as string));
}

/** Marks house-wide notices read for this person, everywhere they are signed in. */
export async function addReadReceipts(uid: string, ids: string[]): Promise<void> {
  if (!ids.length) return;
  const { error } = await supabase()
    .from("notification_reads")
    .upsert(ids.map((notification_id) => ({ user_id: uid, notification_id })), { onConflict: "user_id,notification_id", ignoreDuplicates: true });
  if (error) fail("Could not mark them read", error);
}

/**
 * Calls back with the bell's notifications, house-wide ones carrying this
 * person's own read state, now and whenever either changes (on any device).
 */
export function watchNotifications(onChange: (all: NotificationItem[]) => void, onError?: (e: Error) => void): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const reload = (wait = 120) => {
    // Several changes in a burst (mark all as read) load once.
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      Promise.all([listNotifications(), listReadReceipts()])
        .then(([all, reads]) => onChange(all.map((n) => (n.userId === "GLOBAL" ? { ...n, read: reads.has(n.id) } : n))))
        .catch((e) => onError?.(e));
    }, wait);
  };
  // A notice to the whole house reaches every open portal in the same instant:
  // each waits its own moment, so they don't all ask the database at once.
  const onNotice = () => reload(300 + Math.random() * 2700);
  reload();
  const channel = supabase()
    .channel("notifications:mine")
    .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, onNotice)
    .on("postgres_changes", { event: "*", schema: "public", table: "notification_reads" }, () => reload())
    .subscribe();
  return () => {
    if (timer) clearTimeout(timer);
    void supabase().removeChannel(channel);
  };
}

// ─── Audit log ───────────────────────────────────────────────────────────────

export async function listAudit(limit?: number): Promise<AuditLog[]> {
  let q = supabase().from("audit_log").select("*").order("created_at", { ascending: false });
  if (limit) q = q.limit(limit);
  const { data, error } = await q;
  if (error) fail("Could not load the activity log", error);
  return (data ?? []).map((r) => fromRow<AuditLog>(AUDIT, r));
}

export async function addAudit(entry: Omit<AuditLog, "id" | "timestamp"> & { timestamp?: string }): Promise<void> {
  const { error } = await supabase().from("audit_log").insert(toRow(AUDIT, entry as never));
  if (error) fail("Could not record the change", error);
}

// ─── Council years ───────────────────────────────────────────────────────────

export async function listTenures(): Promise<Tenure[]> {
  const { data, error } = await supabase().from("tenures").select("*").order("created_at", { ascending: false });
  if (error) fail("Could not load council years", error);
  return (data ?? []).map((r) => fromRow<Tenure>(TENURE, r));
}

/** Adds a council year (or updates it), optionally making it the only active one. */
export async function saveTenure(t: Pick<Tenure, "id" | "name" | "displayName" | "active">): Promise<void> {
  if (t.active) {
    const { error } = await supabase().from("tenures").update({ active: false }).neq("id", t.id);
    if (error) fail("Could not update council years", error);
  }
  const { error } = await supabase().from("tenures").upsert(toRow(TENURE, t as never));
  if (error) fail("Could not save the council year", error);
}

export async function setActiveTenure(id: string): Promise<void> {
  const { error: offError } = await supabase().from("tenures").update({ active: false }).neq("id", id);
  if (offError) fail("Could not update council years", offError);
  const { error } = await supabase().from("tenures").update({ active: true }).eq("id", id);
  if (error) fail("Could not update council years", error);
}

// ─── Announcements ───────────────────────────────────────────────────────────

export async function listAnnouncements(max: number): Promise<Announcement[]> {
  const { data, error } = await supabase().from("announcements").select("*").order("created_at", { ascending: false }).limit(max);
  if (error) fail("Could not load announcements", error);
  return (data ?? []).map((r) => fromRow<Announcement>(ANNOUNCEMENT, r));
}
