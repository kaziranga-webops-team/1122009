-- ════════════════════════════════════════════════════════════════════
--  Portal: people and access.
--
--  Replaces Firestore `users`, `allowedUsers` and `publicProfiles`, and
--  the helper functions every portal security rule is built on.
--
--  How access works:
--   • Sign-in is Supabase Auth (Google). auth.uid() is the member's id.
--   • /api/auth/verify-access checks the house allocation Google Sheet
--     and, if the member is in Kaziranga, writes allowed_members and their
--     profile with the server key. The browser can never do either.
--   • A "member" is someone signed in with an IIT Madras BS address that
--     is on allowed_members and whose profile is not revoked.
--   • Roles live on profiles.role and are read fresh on every request
--     (not copied into the login token), so a role change or a revoke
--     takes effect immediately.
--
--  Helper functions live in the `private` schema, which the Data API does
--  not expose. They are SECURITY DEFINER (they read profiles regardless of
--  the caller's own access) with an empty search_path, and policies call
--  them wrapped in (select …) so Postgres runs each once per query, not
--  once per row.
-- ════════════════════════════════════════════════════════════════════

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ─── Profiles ────────────────────────────────────────────────────────
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  email               text not null unique check (email = lower(email)),
  name                text not null default '',
  phone               text not null default '',
  region              text not null default '',
  level               text not null default '',
  level_confirmed_at  timestamptz,
  programme           text not null default '',
  role                text not null default 'USER'
                        check (role in ('USER', 'COMMUNITY_HEAD', 'RC', 'ADMIN', 'SUPER_ADMIN')),
  avatar_url          text,
  -- Links an RC to the public council_members row they may edit.
  council_member_id   text,
  -- Communities a COMMUNITY_HEAD runs (slugs from lib/communities).
  community_slugs     text[] not null default '{}',
  -- From the house allocation sheet; the member cannot change these.
  term                text,
  house               text,
  allocated_region    text,
  -- For an RC: the region they coordinate.
  rc_region           text,
  is_access_revoked   boolean not null default false,
  revoked_at          timestamptz,
  revoked_by          text,
  -- The member's id in Firebase, kept for the move and old references.
  firebase_uid        text unique,
  -- Any other field the old record carried, so the move loses nothing.
  extra               jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  last_login_at       timestamptz
);
comment on table public.profiles is 'One row per portal member. Written by the server after the allocation-sheet check; members edit their own contact details.';

create index profiles_role_idx on public.profiles (role) where role <> 'USER';
create index profiles_community_slugs_idx on public.profiles using gin (community_slugs);

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ─── Allowed members (synced from the allocation sheet) ─────────────
create table public.allowed_members (
  email        text primary key check (email = lower(email)),
  approved_at  timestamptz not null default now(),
  source       text not null default 'allocation-sheet',
  extra        jsonb not null default '{}'::jsonb
);
comment on table public.allowed_members is 'Emails the server has confirmed as Kaziranga members via the allocation sheet.';

-- ─── Public profile pages ───────────────────────────────────────────
create table public.public_profiles (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  email       text not null check (email = lower(email)),
  name        text not null default '',
  name_key    text not null default '',
  headline    text not null default '',
  about       text not null default '',
  skills      text[] not null default '{}',
  linkedin    text,
  github      text,
  instagram   text,
  website     text,
  show_email  boolean not null default true,
  show_phone  boolean not null default false,
  extra       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
create index public_profiles_email_idx on public.public_profiles (email);
create index public_profiles_name_key_idx on public.public_profiles (name_key);

-- ─── Helper functions for policies ──────────────────────────────────

-- The signed-in member's email, lower-cased, from their login token.
create function private.my_email()
returns text
language sql
stable
set search_path = ''
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

-- Their role, or null if they have no profile or are revoked.
create function private.my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and not p.is_access_revoked;
$$;

-- A house member right now: IIT Madras BS address, approved by the
-- allocation sheet, and not revoked.
create function private.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and private.my_email() ~ '^[^@\s]+@([a-z0-9-]+\.)*study\.iitm\.ac\.in$'
    and exists (select 1 from public.allowed_members a where a.email = private.my_email())
    and not exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_access_revoked
    );
$$;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.my_role() in ('ADMIN', 'SUPER_ADMIN'), false);
$$;

create function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.my_role() = 'SUPER_ADMIN', false);
$$;

-- Admins and Regional Coordinators run every event.
create function private.is_event_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.my_role() in ('ADMIN', 'SUPER_ADMIN', 'RC'), false);
$$;

-- The communities a community head leads (empty for everyone else).
create function private.my_communities()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.community_slugs
     from public.profiles p
     where p.id = auth.uid()
       and p.role = 'COMMUNITY_HEAD'
       and not p.is_access_revoked),
    '{}'::text[]
  );
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;

-- ─── Guard: what a member may change on their own profile ───────────
-- Row level security decides which rows; this decides which columns.
-- Role, email, sheet fields and access state change only through the
-- server (secret key) or a super admin.
create function private.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') and not private.is_super_admin() then
    if (new.id, new.email, new.role, new.council_member_id, new.community_slugs,
        new.term, new.house, new.region, new.allocated_region, new.rc_region,
        new.is_access_revoked, new.revoked_at, new.revoked_by,
        new.firebase_uid, new.extra, new.created_at)
       is distinct from
       (old.id, old.email, old.role, old.council_member_id, old.community_slugs,
        old.term, old.house, old.region, old.allocated_region, old.rc_region,
        old.is_access_revoked, old.revoked_at, old.revoked_by,
        old.firebase_uid, old.extra, old.created_at)
    then
      raise exception 'Only the house can change these profile details.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_profile_update() from public, anon, authenticated;

create trigger guard_profile_update before update on public.profiles
  for each row execute function private.guard_profile_update();

-- ─── Grants and policies ────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.allowed_members enable row level security;
alter table public.public_profiles enable row level security;

grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.allowed_members to service_role;
grant select, insert, update, delete on public.public_profiles to service_role;

-- Profiles: members read their own; admins read everyone's (the role
-- manager and past members lists). Updates: their own, or a super admin.
-- Creating and deleting profiles is the server's job only.
grant select, update on public.profiles to authenticated;

create policy "Members read their own profile; admins read all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "Members update their own profile; super admins any"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or (select private.is_super_admin()))
  with check (id = (select auth.uid()) or (select private.is_super_admin()));

-- Allowed members: you may check your own email; super admins see all.
grant select on public.allowed_members to authenticated;

create policy "Members see their own approval; super admins see all"
  on public.allowed_members for select
  to authenticated
  using (email = (select private.my_email()) or (select private.is_super_admin()));

-- Public profiles: read and written through the server only.
