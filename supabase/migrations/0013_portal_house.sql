-- ════════════════════════════════════════════════════════════════════
--  Portal: house life.
--
--  Notifications, announcements and the audit log are read in the
--  browser. Everything else here (community pages and join requests,
--  contributors, forms and their responses, link reports, site settings)
--  is read and written only by our server with the secret key, so the
--  browser gets no access to those tables at all.
--
--  Tak likes are public: anyone may read the counts, and liking goes
--  through like_meme(), which only ever moves a count by one.
-- ════════════════════════════════════════════════════════════════════

-- ─── Notifications (the bell) ───────────────────────────────────────
-- audience PERSON: for user_id, or for an email before they have a
-- profile (e.g. a team invite). ALL: every member. SUPER_ADMIN: the
-- super admins' inbox (e.g. a reported link).
create table public.notifications (
  id                  text primary key default gen_random_uuid()::text,
  audience            text not null default 'PERSON'
                        check (audience in ('PERSON', 'ALL', 'SUPER_ADMIN')),
  user_id             uuid references public.profiles (id) on delete cascade,
  email               text check (email = lower(email)),
  title               text not null default '',
  message             text not null default '',
  type                text not null default 'INFO'
                        check (type in ('INFO', 'SUCCESS', 'WARNING', 'EVENT', 'ROLE_CHANGE', 'TEAM_INVITE')),
  link_url            text,
  read                boolean not null default false,
  team_invitation_id  text,
  extra               jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  check (audience <> 'PERSON' or user_id is not null or email is not null)
);
create index notifications_user_idx on public.notifications (user_id, created_at desc) where user_id is not null;
create index notifications_email_idx on public.notifications (email, created_at desc) where email is not null;
create index notifications_audience_idx on public.notifications (audience, created_at desc) where audience <> 'PERSON';

-- ─── Announcements ──────────────────────────────────────────────────
create table public.announcements (
  id              text primary key default gen_random_uuid()::text,
  title           text not null default '',
  body            text not null default '',
  link_url        text,
  audience        text not null default 'HOUSE',
  region          text,
  community_slug  text,
  pinned          boolean not null default false,
  author_id       uuid references public.profiles (id) on delete set null,
  author_name     text not null default '',
  author_role     text not null default '',
  extra           jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);
create index announcements_created_idx on public.announcements (pinned desc, created_at desc);
create index announcements_author_idx on public.announcements (author_id);

-- ─── Audit log (append only) ────────────────────────────────────────
create table public.audit_log (
  id           text primary key default gen_random_uuid()::text,
  actor_id     uuid references public.profiles (id) on delete set null,
  actor_email  text not null default '',
  action       text not null,
  target       text not null default '',
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id);

-- ─── Communities ────────────────────────────────────────────────────
create table public.community_pages (
  slug           text primary key,
  focus          text,
  line           text,
  join_url       text,
  instagram_url  text,
  head_name      text,
  head_about     text,
  head_photo     text,
  head_link      text,
  updated_by     uuid references public.profiles (id) on delete set null,
  extra          jsonb not null default '{}'::jsonb,
  updated_at     timestamptz not null default now()
);
create index community_pages_updated_by_idx on public.community_pages (updated_by);

create table public.community_joins (
  slug        text not null,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  email       text not null default '',
  answers     jsonb not null default '{}'::jsonb,
  form        jsonb not null default '{}'::jsonb,
  -- PENDING, SENT or FAILED: whether the row reached the join-requests sheet.
  sheet       text not null default 'PENDING',
  extra       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (slug, user_id)
);
create index community_joins_user_idx on public.community_joins (user_id);
create trigger set_updated_at before update on public.community_joins
  for each row execute function public.set_updated_at();

-- ─── Contributors ───────────────────────────────────────────────────
create table public.contributors (
  id            text primary key default gen_random_uuid()::text,
  name          text not null default '',
  contribution  text not null default '',
  tenure        text not null default '',
  photo         text,
  -- Portal only: lets them add their own photo. Never public.
  email         text check (email = lower(email)),
  added_by      uuid references public.profiles (id) on delete set null,
  extra         jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
create index contributors_email_idx on public.contributors (email);
create index contributors_added_by_idx on public.contributors (added_by);

-- ─── Forms and responses ────────────────────────────────────────────
create table public.forms (
  id              text primary key default gen_random_uuid()::text,
  title           text not null default '',
  description     text not null default '',
  status          text not null default 'DRAFT' check (status in ('DRAFT', 'OPEN', 'CLOSED')),
  fields          jsonb not null default '[]'::jsonb,
  settings        jsonb not null default '{}'::jsonb,
  owner_id        uuid references public.profiles (id) on delete set null,
  owner_name      text not null default '',
  community_slug  text,
  response_count  integer not null default 0,
  extra           jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index forms_owner_idx on public.forms (owner_id);
create index forms_community_idx on public.forms (community_slug) where community_slug is not null;
create trigger set_updated_at before update on public.forms
  for each row execute function public.set_updated_at();

create table public.form_responses (
  id          text primary key default gen_random_uuid()::text,
  form_id     text not null references public.forms (id) on update cascade on delete cascade,
  answers     jsonb not null default '{}'::jsonb,
  user_id     uuid references public.profiles (id) on delete set null,
  name        text not null default '',
  email       text not null default '',
  extra       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index form_responses_form_idx on public.form_responses (form_id, created_at desc);
create index form_responses_user_idx on public.form_responses (user_id);

-- ─── Link reports, site settings ────────────────────────────────────
create table public.link_reports (
  id          text primary key default gen_random_uuid()::text,
  page        text not null default '',
  link_title  text not null default '',
  link_url    text not null default '',
  new_url     text,
  note        text,
  contact     text,
  status      text not null default 'OPEN',
  extra       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index link_reports_status_idx on public.link_reports (status, created_at desc);

-- One row per setting: 'announcementBar', 'notices' (the scanner's last run).
create table public.site_settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
create trigger set_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ─── Tak likes ──────────────────────────────────────────────────────
create table public.tak_likes (
  image_id    text primary key check (char_length(image_id) between 1 and 200),
  count       integer not null default 0 check (count >= 0),
  updated_at  timestamptz not null default now()
);

-- Moves one meme's count up or down by one. The only way to change it.
create function public.like_meme(p_image_id text, p_delta integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  result integer;
begin
  if p_delta not in (1, -1) then
    raise exception 'A like moves the count by one.' using errcode = '22023';
  end if;
  if p_image_id is null or char_length(p_image_id) not between 1 and 200 then
    raise exception 'Unknown meme.' using errcode = '22023';
  end if;

  insert into public.tak_likes as t (image_id, count, updated_at)
  values (p_image_id, greatest(p_delta, 0), now())
  on conflict (image_id) do update
    set count = greatest(t.count + p_delta, 0),
        updated_at = now()
  returning t.count into result;

  return result;
end;
$$;
revoke execute on function public.like_meme(text, integer) from public;
grant execute on function public.like_meme(text, integer) to anon, authenticated, service_role;

-- ─── Grants and policies ────────────────────────────────────────────
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_log enable row level security;
alter table public.community_pages enable row level security;
alter table public.community_joins enable row level security;
alter table public.contributors enable row level security;
alter table public.forms enable row level security;
alter table public.form_responses enable row level security;
alter table public.link_reports enable row level security;
alter table public.site_settings enable row level security;
alter table public.tak_likes enable row level security;

grant select, insert, update, delete on public.notifications, public.announcements,
  public.audit_log, public.community_pages, public.community_joins, public.contributors,
  public.forms, public.form_responses, public.link_reports, public.site_settings,
  public.tak_likes to service_role;

-- Notifications: you read what is addressed to you (by id or email),
-- every member reads house-wide ones, super admins read their inbox.
-- Organisers (admins, RCs) may notify anyone; a member may only file a
-- personal note to themselves. Marking as read is the only change a
-- recipient makes (column grant below); you may delete your own.
grant select, insert, delete on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;

create policy "Read notifications addressed to you" on public.notifications for select
  to authenticated
  using (
    (audience = 'PERSON' and (user_id = (select auth.uid()) or email = (select private.my_email())))
    or (audience = 'ALL' and (select private.is_member()))
    or (audience = 'SUPER_ADMIN' and (select private.is_super_admin()))
  );
create policy "Organisers notify anyone; members note themselves" on public.notifications for insert
  to authenticated
  with check (
    (select private.is_event_manager())
    or (audience = 'PERSON' and user_id = (select auth.uid()))
  );
create policy "Mark your notifications as read" on public.notifications for update
  to authenticated
  using (
    (audience = 'PERSON' and (user_id = (select auth.uid()) or email = (select private.my_email())))
    or (audience = 'SUPER_ADMIN' and (select private.is_super_admin()))
  )
  with check (
    (audience = 'PERSON' and (user_id = (select auth.uid()) or email = (select private.my_email())))
    or (audience = 'SUPER_ADMIN' and (select private.is_super_admin()))
  );
create policy "Delete your own notifications" on public.notifications for delete
  to authenticated
  using (audience = 'PERSON' and user_id = (select auth.uid()));

-- Announcements: every member reads; posting goes through the server,
-- which checks who may post to which audience.
grant select on public.announcements to authenticated;

create policy "Members read announcements" on public.announcements for select
  to authenticated using ((select private.is_member()));

-- Audit log: super admins read; from the browser only a super admin may
-- add an entry, in their own name. Never edited or deleted.
grant select, insert on public.audit_log to authenticated;

create policy "Super admins read the audit log" on public.audit_log for select
  to authenticated using ((select private.is_super_admin()));
create policy "Super admins add entries in their own name" on public.audit_log for insert
  to authenticated
  with check ((select private.is_super_admin()) and actor_id = (select auth.uid()));

-- Tak likes: counts are public. Changing them goes through like_meme().
grant select on public.tak_likes to anon, authenticated;

create policy "Anyone reads like counts" on public.tak_likes for select
  to anon, authenticated using (true);

-- community_pages, community_joins, contributors, forms, form_responses,
-- link_reports and site_settings: server only (no browser grants, no
-- policies needed).
