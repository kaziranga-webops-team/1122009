// ─────────────────────────────────────────────────────────────────────────────
// Rows ↔ the portal's types.
//
// The database uses snake_case columns (supabase/migrations/0011–0013); the
// screens use the camelCase shapes in types/portal.ts, as they did with
// Firestore. Each table has a spec: plain columns, fields grouped into one
// JSON column, and timestamp columns (always handed back as ISO strings
// ending in Z, the format Firestore held). Anything else rides in `extra`,
// so a field the schema doesn't name is kept, never dropped.
// ─────────────────────────────────────────────────────────────────────────────

type Obj = Record<string, unknown>;

export interface TableSpec {
  /** camelCase field → column. */
  cols: Record<string, string>;
  /** JSON column → the camelCase fields stored inside it. */
  groups?: Record<string, string[]>;
  /** Columns holding timestamps. */
  dates?: string[];
  /** Columns holding a profile id (uuid). A value that isn't one goes to `extra`. */
  uuids?: string[];
  /** Columns the database keeps itself; never written from here. */
  readOnly?: string[];
  /** Whether the table has an `extra` JSON column. */
  extra?: boolean;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

function toIso(v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** A row from the database → the portal's object. */
export function fromRow<T>(spec: TableSpec, row: Obj | null | undefined): T {
  if (!row) return row as T;
  const out: Obj = { ...((row.extra as Obj) ?? {}) };
  for (const [group, fields] of Object.entries(spec.groups ?? {})) {
    const g = (row[group] as Obj) ?? {};
    for (const f of fields) if (g[f] !== undefined) out[f] = g[f];
  }
  for (const [field, col] of Object.entries(spec.cols)) {
    if (!(col in row)) continue;
    const v = row[col];
    out[field] = spec.dates?.includes(col) ? (v == null ? v : toIso(v) ?? v) : v;
  }
  return out as T;
}

/**
 * The portal's object (or part of one) → columns to write. `extra` and the
 * JSON groups are only included when the object has fields for them; pass
 * `current` (the row as stored) to merge into them instead of replacing.
 */
export function toRow(spec: TableSpec, obj: Obj, current?: Obj | null, opts: { copying?: boolean } = {}): Obj {
  const row: Obj = {};
  const colOf = new Map(Object.entries(spec.cols));
  const groupOf = new Map<string, string>();
  for (const [g, fields] of Object.entries(spec.groups ?? {})) for (const f of fields) groupOf.set(f, g);
  const extra: Obj = { ...((current?.extra as Obj) ?? {}) };
  let extraTouched = false;
  const groups: Record<string, Obj> = {};

  for (const [field, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    const col = colOf.get(field);
    if (col) {
      // The one-off data copy keeps original dates; the app never writes them.
      if (spec.readOnly?.includes(col) && !(opts.copying && col !== "current_registration_count")) continue;
      if (spec.uuids?.includes(col) && value !== null && !isUuid(value)) {
        extra[field] = value;
        extraTouched = true;
        continue;
      }
      row[col] = spec.dates?.includes(col) ? toIso(value) : value;
      continue;
    }
    const g = groupOf.get(field);
    if (g) {
      groups[g] ??= { ...((current?.[g] as Obj) ?? {}) };
      groups[g][field] = value;
      continue;
    }
    if (spec.extra) {
      extra[field] = value;
      extraTouched = true;
    }
  }
  Object.assign(row, groups);
  if (spec.extra && extraTouched) row.extra = extra;
  return row;
}

// ─── Table specs ─────────────────────────────────────────────────────────────

const stamps = { createdAt: "created_at", updatedAt: "updated_at" };

export const PROFILE: TableSpec = {
  cols: {
    uid: "id", email: "email", name: "name", phone: "phone", region: "region", level: "level",
    levelConfirmedAt: "level_confirmed_at", programme: "programme", role: "role", avatarUrl: "avatar_url",
    councilMemberId: "council_member_id", communitySlugs: "community_slugs", term: "term", house: "house",
    allocatedRegion: "allocated_region", rcRegion: "rc_region", isAccessRevoked: "is_access_revoked",
    revokedAt: "revoked_at", revokedBy: "revoked_by", lastLoginAt: "last_login_at", ...stamps,
  },
  dates: ["level_confirmed_at", "revoked_at", "last_login_at", "created_at", "updated_at"],
  readOnly: ["created_at", "updated_at"],
  extra: true,
};

export const TENURE: TableSpec = {
  cols: { id: "id", name: "name", displayName: "display_name", active: "active", ...stamps },
  dates: ["created_at", "updated_at"],
  readOnly: ["updated_at"],
  extra: true,
};

export const MAIN_EVENT: TableSpec = {
  cols: {
    id: "id", tenureId: "tenure_id", name: "name", title: "title", slug: "slug", description: "description",
    coverImageUrl: "cover_image_url", status: "status", createdBy: "created_by", ...stamps,
  },
  dates: ["created_at", "updated_at"],
  uuids: ["created_by"],
  readOnly: ["updated_at"],
  extra: true,
};

export const EVENT: TableSpec = {
  cols: {
    id: "id", tenureId: "tenure_id", mainEventId: "main_event_id", parentEventId: "parent_event_id", name: "name",
    slug: "slug", description: "description", category: "categories", displayOrder: "display_order",
    startDateTime: "start_at", endDateTime: "end_at", registrationEndDateTime: "registration_end_at",
    registrationDeadline: "registration_deadline", venue: "venue", venueType: "venue_type",
    registrationType: "registration_type", maximumParticipants: "maximum_participants",
    minimumTeamSize: "minimum_team_size", maximumTeamSize: "maximum_team_size", rulebookUrl: "rulebook_url",
    coverImageUrl: "cover_image_url", communitySlug: "community_slug", status: "status",
    hasBeenPublished: "has_been_published", showOnWebsite: "show_on_website",
    currentRegistrationCount: "current_registration_count", customQuestions: "custom_questions",
    requireSubmission: "require_submission", hasGuests: "has_guests", guests: "guests",
    resultsPublishedAt: "results_published_at", createdBy: "created_by", ...stamps,
  },
  groups: {
    submission_settings: [
      "submissionTiming", "submissionType", "submissionInstructions", "duringSubmissionInstructions",
      "afterSubmissionInstructions", "submissionDeadline", "submissionRequirements",
    ],
    results: ["winner", "runnerUp1", "runnerUp2", "honourableMentions"],
  },
  dates: ["start_at", "end_at", "registration_end_at", "registration_deadline", "results_published_at", "created_at", "updated_at"],
  uuids: ["created_by"],
  readOnly: ["current_registration_count", "updated_at"],
  extra: true,
};

export const REGISTRATION: TableSpec = {
  cols: {
    id: "id", tenureId: "tenure_id", mainEventId: "main_event_id", eventId: "event_id", subEventId: "sub_event_id",
    eventTitle: "event_title", communitySlug: "community_slug", userId: "user_id", nameSnapshot: "name_snapshot",
    emailSnapshot: "email_snapshot", phoneSnapshot: "phone_snapshot", regionSnapshot: "region_snapshot",
    levelSnapshot: "level_snapshot", programmeSnapshot: "programme_snapshot", registrationType: "registration_type",
    status: "status", customAnswers: "custom_answers", submissionContent: "submission_content",
    submissionAnswers: "submission_answers", submittedAt: "submitted_at", teamId: "team_id", teamName: "team_name",
    teamRole: "team_role", teamInvitationId: "team_invitation_id", ...stamps,
  },
  dates: ["submitted_at", "created_at", "updated_at"],
  readOnly: ["updated_at"],
  extra: true,
};

export const TEAM_INVITATION: TableSpec = {
  cols: {
    id: "id", teamRegistrationId: "team_registration_id", eventId: "event_id", mainEventId: "main_event_id",
    tenureId: "tenure_id", inviterUserId: "inviter_user_id", inviterName: "inviter_name", inviterEmail: "inviter_email",
    inviteeEmail: "invitee_email", inviteeUserId: "invitee_user_id", status: "status", eventName: "event_name", ...stamps,
  },
  dates: ["created_at", "updated_at"],
  readOnly: ["updated_at"],
  extra: true,
};

export const AUDIT: TableSpec = {
  cols: { id: "id", actorUserId: "actor_id", actorEmail: "actor_email", action: "action", target: "target", metadata: "metadata", timestamp: "created_at" },
  dates: ["created_at"],
  uuids: ["actor_id"],
};

export const ANNOUNCEMENT: TableSpec = {
  cols: {
    id: "id", title: "title", body: "body", linkUrl: "link_url", audience: "audience", region: "region",
    communitySlug: "community_slug", pinned: "pinned", authorUid: "author_id", authorName: "author_name",
    authorRole: "author_role", createdAt: "created_at",
  },
  dates: ["created_at"],
  uuids: ["author_id"],
  extra: true,
};

// ─── Notifications: Firestore addressed them by userId ───────────────────────
// userId was a profile id, an email, 'GLOBAL' or 'SUPER_ADMIN'. Here that is
// audience + user_id / email.

const NOTIFICATION_COLS: TableSpec = {
  cols: {
    id: "id", title: "title", message: "message", type: "type", linkUrl: "link_url", read: "read",
    teamInvitationId: "team_invitation_id", createdAt: "created_at",
  },
  dates: ["created_at"],
  extra: true,
};

export function notificationFromRow<T>(row: Obj): T {
  const n = fromRow<Obj>(NOTIFICATION_COLS, row);
  n.userId = row.audience === "ALL" ? "GLOBAL" : row.audience === "SUPER_ADMIN" ? "SUPER_ADMIN" : row.user_id ?? row.email;
  n.isGlobal = row.audience === "ALL";
  return n as T;
}

export function notificationToRow(n: Obj): Obj {
  const { userId, isGlobal, ...rest } = n;
  const row = toRow(NOTIFICATION_COLS, rest);
  if (isGlobal === true || userId === "GLOBAL") row.audience = "ALL";
  else if (userId === "SUPER_ADMIN") row.audience = "SUPER_ADMIN";
  else {
    row.audience = "PERSON";
    if (isUuid(userId)) row.user_id = userId;
    else if (typeof userId === "string" && userId.includes("@")) row.email = userId.toLowerCase();
  }
  return row;
}
