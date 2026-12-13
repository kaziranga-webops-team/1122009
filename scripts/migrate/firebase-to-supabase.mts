// ─────────────────────────────────────────────────────────────────────────────
// One-off copy: Firebase (Firestore + the old likes database) and the old
// Supabase content project → the new Supabase project.
//
// Reads Firebase and the old project; never writes to either. Safe to run
// again: rows are upserted by id, accounts are matched by email. Prints what
// it read and wrote for every table, so the counts can be compared.
//
//   node --env-file=.env.local scripts/migrate/firebase-to-supabase.mts --dry
//   node --env-file=.env.local scripts/migrate/firebase-to-supabase.mts
//
// Needs: FIREBASE_SERVICE_ACCOUNT_KEY; NEXT_PUBLIC_SUPABASE_URL +
// SUPABASE_SECRET_KEY (the new project); OLD_SUPABASE_URL +
// OLD_SUPABASE_SECRET_KEY (the old content project, until it is retired).
// ─────────────────────────────────────────────────────────────────────────────
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { createClient } from "@supabase/supabase-js";
import {
  AUDIT, EVENT, MAIN_EVENT, PROFILE, REGISTRATION, TEAM_INVITATION, TENURE,
  notificationToRow, toRow,
} from "../../lib/portal/db/map.ts";

const DRY = process.argv.includes("--dry");
type Obj = Record<string, unknown>;

// ─── Connections ─────────────────────────────────────────────────────────────
function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}
const raw = need("FIREBASE_SERVICE_ACCOUNT_KEY");
const sa = JSON.parse(raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
initializeApp({ credential: cert({ projectId: sa.project_id, clientEmail: sa.client_email, privateKey: sa.private_key?.replace(/\\n/g, "\n") }) });
const fs = getFirestore();

// A dry run only reads Firebase (and the old content project if set).
const NEW_URL = DRY ? "" : need("NEXT_PUBLIC_SUPABASE_URL").replace(/\/+$/, "");
if (!DRY && !NEW_URL.includes("zdidynuhpswoxcmlxqtt")) throw new Error("NEXT_PUBLIC_SUPABASE_URL should be the new kaziranga-house project");
const db = DRY ? (null as never) : createClient(NEW_URL, need("SUPABASE_SECRET_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
const OLD_URL = (process.env.OLD_SUPABASE_URL || (DRY ? process.env.NEXT_PUBLIC_SUPABASE_URL : ""))?.replace(/\/+$/, "");
const OLD_KEY = process.env.OLD_SUPABASE_SECRET_KEY || (DRY ? process.env.SUPABASE_SERVICE_ROLE_KEY : "");

// ─── Helpers ─────────────────────────────────────────────────────────────────
/** Firestore Timestamps → ISO strings, everywhere in a document. */
function plain(v: unknown): unknown {
  if (v instanceof Timestamp) return v.toDate().toISOString();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Obj).map(([k, x]) => [k, plain(x)]));
  return v;
}
const data = (d: DocumentSnapshot) => plain(d.data() ?? {}) as Obj;
const lower = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");

const report: { table: string; read: number; written: number; note?: string }[] = [];

async function upsert(table: string, rows: Obj[], onConflict = "id", read = rows.length, note?: string) {
  report.push({ table, read, written: DRY ? 0 : rows.length, note });
  if (DRY || !rows.length) return;
  for (let i = 0; i < rows.length; i += 200) {
    // Fields a row doesn't have take the column's default, not null.
    const { error } = await db.from(table).upsert(rows.slice(i, i + 200), { onConflict, defaultToNull: false });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

// ─── Accounts: one Supabase Auth user per email ──────────────────────────────
const authIdByEmail = new Map<string, string>();
async function loadAuthUsers() {
  for (let page = 1; ; page++) {
    const { data: list, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of list.users) if (u.email) authIdByEmail.set(u.email.toLowerCase(), u.id);
    if (list.users.length < 1000) break;
  }
}
/** The member's Supabase id, creating their account (confirmed email) if needed. */
async function ensureAuthUser(email: string, name: string): Promise<string> {
  const known = authIdByEmail.get(email);
  if (known) return known;
  if (DRY) {
    const fake = `dry-${email}`;
    authIdByEmail.set(email, fake);
    return fake;
  }
  const { data: made, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw new Error(`account for ${email}: ${error.message}`);
  authIdByEmail.set(email, made.user.id);
  return made.user.id;
}

// ─── The copy ────────────────────────────────────────────────────────────────
async function main() {
  console.log(DRY ? "DRY RUN: reading only, nothing is written.\n" : "Copying into the new project.\n");
  if (!DRY) await loadAuthUsers();

  // People.
  const usersSnap = await fs.collection("users").get();
  const idByFirebaseUid = new Map<string, string>();
  const profiles: Obj[] = [];
  for (const d of usersSnap.docs) {
    const u = data(d);
    const email = lower(u.email);
    if (!email) continue;
    const id = await ensureAuthUser(email, String(u.name || ""));
    idByFirebaseUid.set(d.id, id);
    const { uid: _uid, ...rest } = u;
    profiles.push({ ...toRow(PROFILE, { ...rest, uid: id, email } as Obj, null, { copying: true }), firebase_uid: d.id });
  }

  const allowedSnap = await fs.collection("allowedUsers").get();
  const allowed = allowedSnap.docs
    .map((d) => {
      const a = data(d);
      const email = lower(a.email) || lower(d.id);
      const { email: _e, importedAt, ...extra } = a;
      return email ? { email, approved_at: importedAt ?? new Date().toISOString(), source: "allocation-sheet", extra } : null;
    })
    .filter(Boolean) as Obj[];

  // Events (with where they lived in Firestore).
  const tenures: Obj[] = [];
  const mains: Obj[] = [];
  const events: Obj[] = [];
  const regDocs: { d: DocumentSnapshot; tenureId: string; mainId: string; eventId: string }[] = [];
  const subDocs: { d: DocumentSnapshot }[] = [];
  for (const t of (await fs.collection("tenures").get()).docs) {
    tenures.push(toRow(TENURE, { ...data(t), id: t.id } as Obj, null, { copying: true }));
    for (const m of (await t.ref.collection("mainEvents").get()).docs) {
      mains.push(toRow(MAIN_EVENT, { ...data(m), id: m.id, tenureId: t.id } as Obj, null, { copying: true }));
      for (const e of (await m.ref.collection("events").get()).docs) {
        events.push(toRow(EVENT, { ...data(e), id: e.id, tenureId: t.id, mainEventId: m.id } as Obj, null, { copying: true }));
        for (const r of (await e.ref.collection("registrations").get()).docs) regDocs.push({ d: r, tenureId: t.id, mainId: m.id, eventId: e.id });
        for (const s of (await e.ref.collection("submissions").get()).docs) subDocs.push({ d: s });
      }
    }
  }
  // Event creators: Firebase uid → new id where known (else kept in extra).
  for (const row of [...mains, ...events]) {
    const extra = (row.extra ?? {}) as Obj;
    const fbCreator = typeof extra.createdBy === "string" ? extra.createdBy : null;
    if (fbCreator && idByFirebaseUid.has(fbCreator)) row.created_by = idByFirebaseUid.get(fbCreator);
  }

  // Registrations. A registrant with no Firebase profile (imported from the
  // old portal) gets an account by their email, so their history stays theirs.
  const legacySubmissions = new Map<string, Obj[]>();
  for (const { d } of subDocs) {
    const s = data(d);
    const key = String(s.registrationId || "");
    if (key) legacySubmissions.set(key, [...(legacySubmissions.get(key) ?? []), s]);
  }
  const registrations: Obj[] = [];
  const skipped: string[] = [];
  const extraProfiles: Obj[] = [];
  for (const { d, tenureId, mainId, eventId } of regDocs) {
    const r = data(d);
    let userId = idByFirebaseUid.get(String(r.userId || ""));
    if (!userId) {
      const email = lower(r.emailSnapshot) || lower(r.email);
      if (!email) {
        skipped.push(d.ref.path);
        continue;
      }
      const name = String(r.nameSnapshot || r.name || "");
      userId = await ensureAuthUser(email, name);
      if (!profiles.some((p) => p.id === userId) && !extraProfiles.some((p) => p.id === userId)) {
        extraProfiles.push({ id: userId, email, name, extra: { importedFrom: "old-portal-registration" } });
      }
    }
    const subs = legacySubmissions.get(d.id);
    registrations.push(
      toRow(
        REGISTRATION,
        {
          ...r,
          ...(subs ? { legacySubmissions: subs } : {}),
          id: d.id,
          tenureId,
          mainEventId: mainId,
          eventId,
          userId,
          firebaseUserId: r.userId,
        } as Obj,
        null,
        { copying: true }
      )
    );
  }

  // Team invitations (none today, but copied if any appear before go-live).
  const invitations = (await fs.collection("teamInvitations").get()).docs.map((d) => {
    const i = data(d);
    return toRow(
      TEAM_INVITATION,
      {
        ...i,
        id: d.id,
        inviterUserId: idByFirebaseUid.get(String(i.inviterUserId)) ?? i.inviterUserId,
        inviteeUserId: i.inviteeUserId ? idByFirebaseUid.get(String(i.inviteeUserId)) ?? null : null,
        inviteeEmail: lower(i.inviteeEmail),
      } as Obj,
      null,
      { copying: true }
    );
  });

  // Notifications: addressed by Firebase uid, email, GLOBAL or SUPER_ADMIN.
  const notifSnap = await fs.collection("notifications").get();
  const notifications: Obj[] = [];
  let notifSkipped = 0;
  for (const d of notifSnap.docs) {
    const n = data(d);
    const target = String(n.userId || "");
    const mapped = idByFirebaseUid.get(target) ?? target;
    if (!mapped) {
      notifSkipped++;
      continue;
    }
    const row = notificationToRow({ ...n, id: d.id, userId: mapped });
    if (row.audience === "PERSON" && !row.user_id && !row.email) {
      notifSkipped++;
      continue;
    }
    notifications.push(row);
  }

  // Audit log.
  const audit = (await fs.collection("auditLogs").get()).docs.map((d) => {
    const a = data(d);
    const actor = idByFirebaseUid.get(String(a.actorUserId || ""));
    const row = toRow(AUDIT, { ...a, id: d.id, actorUserId: actor ?? null } as Obj, null, { copying: true });
    if (!actor && a.actorUserId) row.metadata = { ...((row.metadata as Obj) ?? {}), firebaseActorId: a.actorUserId };
    return row;
  });

  // Forms and their responses.
  const forms: Obj[] = [];
  const responses: Obj[] = [];
  for (const f of (await fs.collection("forms").get()).docs) {
    const x = data(f);
    const { title, description, status, fields, settings, ownerUid, ownerName, communitySlug, responseCount: _rc, createdAt, updatedAt, ...extra } = x;
    forms.push({
      id: f.id, title, description, status, fields, settings,
      owner_id: idByFirebaseUid.get(String(ownerUid)) ?? null, owner_name: ownerName ?? "",
      community_slug: communitySlug ?? null, created_at: createdAt, updated_at: updatedAt,
      extra: { ...extra, ...(idByFirebaseUid.has(String(ownerUid)) ? {} : { ownerUid }) },
    });
    for (const r of (await f.ref.collection("responses").get()).docs) {
      const y = data(r);
      responses.push({
        id: `${f.id}:${r.id}`, form_id: f.id, answers: y.answers ?? {},
        user_id: idByFirebaseUid.get(String(y.userId)) ?? null, name: y.name ?? "", email: y.email ?? "", created_at: y.createdAt,
      });
    }
  }

  // Small server-side collections.
  const linkReports = (await fs.collection("linkReports").get()).docs.map((d) => {
    const l = data(d);
    return {
      id: d.id, page: l.page ?? "", link_title: l.linkTitle ?? "", link_url: l.linkUrl ?? "", new_url: l.newUrl || null,
      note: l.note || null, contact: l.contact || null, status: l.status ?? "OPEN", created_at: l.createdAt,
    };
  });
  const settings: Obj[] = [];
  const bar = await fs.collection("siteSettings").doc("announcementBar").get();
  if (bar.exists) settings.push({ key: "announcementBar", value: data(bar) });
  const meta = await fs.collection("meta").doc("notices").get();
  if (meta.exists) settings.push({ key: "notices", value: data(meta) });

  const communityPages = (await fs.collection("communities").get()).docs.map((d) => {
    const c = data(d);
    return {
      slug: d.id, focus: c.focus ?? null, line: c.line ?? null, join_url: c.joinUrl ?? null, instagram_url: c.instagramUrl ?? null,
      head_name: c.headName ?? null, head_about: c.headAbout ?? null, head_photo: c.headPhoto ?? null, head_link: c.headLink ?? null,
      updated_by: idByFirebaseUid.get(String(c.updatedBy)) ?? null, updated_at: c.updatedAt ?? new Date().toISOString(),
    };
  });
  const contributors = (await fs.collection("contributors").get()).docs.map((d) => {
    const c = data(d);
    return {
      id: d.id, name: c.name ?? "", contribution: c.contribution ?? "", tenure: c.tenure ?? "", photo: c.photo || null,
      email: lower(c.email) || null, added_by: idByFirebaseUid.get(String(c.addedBy)) ?? null, created_at: c.createdAt ?? new Date().toISOString(),
    };
  });
  const publicProfiles = (await fs.collection("publicProfiles").get()).docs
    .filter((d) => idByFirebaseUid.has(d.id))
    .map((d) => {
      const p = data(d);
      return {
        user_id: idByFirebaseUid.get(d.id), email: lower(p.email), name: p.name ?? "", name_key: p.nameKey ?? "", headline: p.headline ?? "",
        about: p.about ?? "", skills: p.skills ?? [], linkedin: p.linkedin || null, github: p.github || null, instagram: p.instagram || null,
        website: p.website || null, show_email: p.showEmail !== false, show_phone: p.showPhone === true,
      };
    });
  const joins = (await fs.collection("communityJoins").get()).docs
    .filter((d) => idByFirebaseUid.has(String(d.get("uid"))))
    .map((d) => {
      const j = data(d);
      return {
        slug: j.slug, user_id: idByFirebaseUid.get(String(j.uid)), email: j.email ?? "", answers: j.answers ?? {}, form: j.form ?? {},
        sheet: j.sheet ?? "PENDING", created_at: j.createdAt ?? new Date().toISOString(), updated_at: j.updatedAt ?? new Date().toISOString(),
      };
    });

  // Tak likes, from the old likes database (public to read).
  const likesRes = await fetch("https://kaziranga-now-default-rtdb.asia-southeast1.firebasedatabase.app/likes.json");
  const likesRaw = ((await likesRes.json()) ?? {}) as Record<string, { count?: number }>;
  const likes = Object.entries(likesRaw)
    .filter(([id]) => id.length >= 1 && id.length <= 200)
    .map(([image_id, v]) => ({ image_id, count: Math.max(0, Number(v?.count) || 0) }));

  // Older events may hold one category as text; the column is a list.
  for (const e of events) if (typeof e.categories === "string") e.categories = [e.categories];

  // ─── Check every value the database restricts, before writing anything ─────
  const problems: string[] = [];
  const allowedValues = (table: string, rows: Obj[], col: string, ok: unknown[], nullable = true) => {
    for (const r of rows) {
      const v = r[col];
      if ((v === null || v === undefined) && nullable) continue;
      if (!ok.includes(v)) problems.push(`${table}.${col} = ${JSON.stringify(v)} (row ${String(r.id ?? r.email ?? "?")})`);
    }
  };
  const STATUS = ["DRAFT", "PUBLISHED", "CLOSED", "COMPLETED"];
  allowedValues("profiles", profiles, "role", ["USER", "COMMUNITY_HEAD", "RC", "ADMIN", "SUPER_ADMIN"]);
  allowedValues("main_events", mains, "status", STATUS);
  allowedValues("house_events", events, "status", STATUS);
  allowedValues("house_events", events, "registration_type", ["INDIVIDUAL", "TEAM"]);
  allowedValues("house_events", events, "venue_type", ["LINK", "TEXT"]);
  allowedValues("registrations", registrations, "status", ["CONFIRMED", "WAITLISTED", "CANCELLED"]);
  allowedValues("registrations", registrations, "registration_type", ["INDIVIDUAL", "TEAM"]);
  allowedValues("registrations", registrations, "team_role", ["INITIATOR", "MEMBER"]);
  allowedValues("notifications", notifications, "type", ["INFO", "SUCCESS", "WARNING", "EVENT", "ROLE_CHANGE", "TEAM_INVITE"]);
  allowedValues("forms", forms, "status", ["DRAFT", "OPEN", "CLOSED"]);
  for (const e of events) {
    for (const col of ["minimum_team_size", "maximum_team_size"]) {
      const v = e[col];
      if (v !== null && v !== undefined && !(Number.isInteger(v) && (v as number) >= 1)) problems.push(`house_events.${col} = ${JSON.stringify(v)} (row ${String(e.id)})`);
    }
  }
  if (problems.length) {
    console.log(`\n${problems.length} value(s) the database would refuse:`);
    for (const p of problems) console.log("  -", p);
    if (!DRY) throw new Error("Fix or map the values above first; nothing was written.");
  }

  // ─── Write, parents before children ────────────────────────────────────────
  await upsert("profiles", [...profiles, ...extraProfiles], "id", profiles.length + extraProfiles.length,
    extraProfiles.length ? `${extraProfiles.length} made for past registrants with no portal profile` : undefined);
  await upsert("allowed_members", allowed, "email");
  await upsert("tenures", tenures);
  await upsert("main_events", mains);
  await upsert("house_events", events);
  await upsert("registrations", registrations, "id", regDocs.length, skipped.length ? `${skipped.length} skipped (no person or email)` : undefined);
  await upsert("team_invitations", invitations);
  await upsert("notifications", notifications, "id", notifSnap.size, notifSkipped ? `${notifSkipped} skipped (no recipient)` : undefined);
  await upsert("audit_log", audit);
  await upsert("forms", forms);
  await upsert("form_responses", responses);
  await upsert("link_reports", linkReports);
  await upsert("site_settings", settings, "key");
  await upsert("community_pages", communityPages, "slug");
  await upsert("contributors", contributors);
  await upsert("public_profiles", publicProfiles, "user_id");
  await upsert("community_joins", joins, "slug,user_id");
  await upsert("tak_likes", likes, "image_id");

  // ─── Public content, from the old Supabase project ─────────────────────────
  const CONTENT = [
    "episodes", "events", "gallery_items", "meetups", "council_members", "study_links", "revision_sessions",
    "study_resources", "iitm_links", "course_channels", "site_images", "site_sections", "academic_dates",
  ];
  if (OLD_URL && OLD_KEY) {
    const headers: Record<string, string> = OLD_KEY.startsWith("eyJ") ? { apikey: OLD_KEY, Authorization: `Bearer ${OLD_KEY}` } : { apikey: OLD_KEY };
    for (const table of CONTENT) {
      const rows: Obj[] = [];
      for (let from = 0; ; from += 1000) {
        const res = await fetch(`${OLD_URL}/rest/v1/${table}?select=*`, { headers: { ...headers, Range: `${from}-${from + 999}` } });
        if (!res.ok) throw new Error(`old ${table}: ${res.status} ${await res.text()}`);
        const page = (await res.json()) as Obj[];
        rows.push(...page);
        if (page.length < 1000) break;
      }
      // The old project is the content's source: the new table becomes an
      // exact mirror (its migration seed rows, never edited, give way).
      if (!DRY) {
        const keep = rows.map((r) => String(r.id));
        const q = db.from(table).delete();
        const { error } = keep.length ? await q.not("id", "in", `(${keep.join(",")})`) : await q.neq("id", "00000000-0000-0000-0000-000000000000");
        if (error) throw new Error(`${table} (clearing seed rows): ${error.message}`);
      }
      await upsert(table, rows);
    }
  } else {
    report.push({ table: "(public content)", read: 0, written: 0, note: "OLD_SUPABASE_URL / OLD_SUPABASE_SECRET_KEY not set: skipped" });
  }

  console.table(report);
  if (skipped.length) console.log("Registrations skipped:", skipped);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error("\nSTOPPED:", e.message ?? e);
    process.exit(1);
  }
);
