-- ════════════════════════════════════════════════════════════════════
--  Portal: events, registrations and team invitations.
--
--  Firestore nested these as tenures → mainEvents → events → subEvents →
--  registrations. Here they are flat tables that point at each other:
--   • house_events holds events and sub-events; a sub-event points to its
--     parent with parent_event_id.
--   • registrations.event_id is the event; sub_event_id is set when the
--     member registered for a sub-event of it.
--
--  Old Firestore ids are kept as the primary keys, so links don't break.
--  Fields that vary per event (custom questions, guests, submission
--  rules, results) stay as JSON, as they were.
--
--  Seat counts are kept by the database (a trigger recounts after every
--  registration change). Members never write to events at all.
-- ════════════════════════════════════════════════════════════════════

-- ─── Tenures (council years) ────────────────────────────────────────
create table public.tenures (
  id            text primary key,
  name          text not null default '',
  display_name  text not null default '',
  active        boolean not null default false,
  extra         jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger set_updated_at before update on public.tenures
  for each row execute function public.set_updated_at();

-- ─── Main events (umbrella events, e.g. Community Day) ──────────────
create table public.main_events (
  id               text primary key default gen_random_uuid()::text,
  tenure_id        text not null references public.tenures (id) on update cascade,
  name             text not null default '',
  title            text,
  slug             text,
  description      text not null default '',
  cover_image_url  text,
  status           text not null default 'DRAFT'
                     check (status in ('DRAFT', 'PUBLISHED', 'CLOSED', 'COMPLETED')),
  created_by       uuid references public.profiles (id) on delete set null,
  extra            jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index main_events_tenure_idx on public.main_events (tenure_id);
create index main_events_created_by_idx on public.main_events (created_by);
create trigger set_updated_at before update on public.main_events
  for each row execute function public.set_updated_at();

-- ─── Events and sub-events ──────────────────────────────────────────
create table public.house_events (
  id                          text primary key default gen_random_uuid()::text,
  tenure_id                   text not null references public.tenures (id) on update cascade,
  main_event_id               text references public.main_events (id) on update cascade,
  parent_event_id             text references public.house_events (id) on update cascade on delete cascade,
  name                        text not null default '',
  slug                        text,
  description                 text not null default '',
  categories                  text[] not null default '{}',
  display_order               integer,
  start_at                    timestamptz,
  end_at                      timestamptz,
  registration_end_at         timestamptz,
  registration_deadline       timestamptz,
  venue                       text not null default '',
  venue_type                  text check (venue_type in ('LINK', 'TEXT')),
  registration_type           text not null default 'INDIVIDUAL'
                                check (registration_type in ('INDIVIDUAL', 'TEAM')),
  maximum_participants        integer check (maximum_participants >= 0),
  minimum_team_size           integer check (minimum_team_size >= 1),
  maximum_team_size           integer check (maximum_team_size >= 1),
  rulebook_url                text,
  cover_image_url             text,
  -- The community running it, if any; its heads may manage it.
  community_slug              text,
  status                      text not null default 'DRAFT'
                                check (status in ('DRAFT', 'PUBLISHED', 'CLOSED', 'COMPLETED')),
  has_been_published          boolean not null default false,
  -- False for internal events: portal only, never on the public site.
  show_on_website             boolean not null default true,
  -- Kept by the database; see sync_registration_count below.
  current_registration_count  integer not null default 0,
  custom_questions            jsonb not null default '[]'::jsonb,
  require_submission          boolean not null default false,
  -- timing, type, instructions, deadline, requirements
  submission_settings         jsonb not null default '{}'::jsonb,
  has_guests                  boolean not null default false,
  guests                      jsonb not null default '[]'::jsonb,
  -- winner, runner-ups, honourable mentions
  results                     jsonb not null default '{}'::jsonb,
  results_published_at        timestamptz,
  created_by                  uuid references public.profiles (id) on delete set null,
  extra                       jsonb not null default '{}'::jsonb,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);
create index house_events_tenure_idx on public.house_events (tenure_id);
create index house_events_main_event_idx on public.house_events (main_event_id);
create index house_events_parent_idx on public.house_events (parent_event_id);
create index house_events_status_idx on public.house_events (status);
create index house_events_community_idx on public.house_events (community_slug) where community_slug is not null;
create index house_events_start_idx on public.house_events (start_at);
create index house_events_created_by_idx on public.house_events (created_by);
create trigger set_updated_at before update on public.house_events
  for each row execute function public.set_updated_at();

-- ─── Registrations ──────────────────────────────────────────────────
create table public.registrations (
  id                  text primary key default gen_random_uuid()::text,
  tenure_id           text references public.tenures (id) on update cascade,
  main_event_id       text references public.main_events (id) on update cascade,
  event_id            text not null references public.house_events (id) on update cascade on delete restrict,
  sub_event_id        text references public.house_events (id) on update cascade on delete restrict,
  -- The event whose seat count this registration takes up.
  counted_event_id    text generated always as (coalesce(sub_event_id, event_id)) stored,
  event_title         text,
  -- Copied from the event, so the community's heads can see who registered.
  community_slug      text,
  user_id             uuid not null references public.profiles (id) on delete restrict,
  name_snapshot       text not null default '',
  email_snapshot      text not null default '',
  phone_snapshot      text not null default '',
  region_snapshot     text not null default '',
  level_snapshot      text not null default '',
  programme_snapshot  text not null default '',
  registration_type   text not null default 'INDIVIDUAL'
                        check (registration_type in ('INDIVIDUAL', 'TEAM')),
  status              text not null default 'CONFIRMED'
                        check (status in ('CONFIRMED', 'WAITLISTED', 'CANCELLED')),
  custom_answers      jsonb not null default '{}'::jsonb,
  submission_content  text,
  submission_answers  jsonb not null default '{}'::jsonb,
  submitted_at        timestamptz,
  -- Team: team_id is the initiator's registration id.
  team_id             text,
  team_name           text,
  team_role           text check (team_role in ('INITIATOR', 'MEMBER')),
  team_invitation_id  text,
  extra               jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index registrations_user_idx on public.registrations (user_id);
create index registrations_event_idx on public.registrations (event_id);
create index registrations_sub_event_idx on public.registrations (sub_event_id) where sub_event_id is not null;
create index registrations_counted_idx on public.registrations (counted_event_id, status);
create index registrations_community_idx on public.registrations (community_slug) where community_slug is not null;
create index registrations_team_idx on public.registrations (team_id) where team_id is not null;
create index registrations_tenure_idx on public.registrations (tenure_id);
create index registrations_main_event_idx on public.registrations (main_event_id);
create trigger set_updated_at before update on public.registrations
  for each row execute function public.set_updated_at();

-- ─── Team invitations ───────────────────────────────────────────────
create table public.team_invitations (
  id                    text primary key default gen_random_uuid()::text,
  team_registration_id  text not null references public.registrations (id) on update cascade on delete cascade,
  event_id              text not null references public.house_events (id) on update cascade on delete cascade,
  main_event_id         text references public.main_events (id) on update cascade,
  tenure_id             text references public.tenures (id) on update cascade,
  inviter_user_id       uuid not null references public.profiles (id) on delete cascade,
  inviter_name          text not null default '',
  inviter_email         text not null default '',
  invitee_email         text not null check (invitee_email = lower(invitee_email)),
  invitee_user_id       uuid references public.profiles (id) on delete set null,
  status                text not null default 'PENDING'
                          check (status in ('PENDING', 'ACCEPTED', 'REJECTED')),
  event_name            text not null default '',
  extra                 jsonb not null default '{}'::jsonb,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index team_invitations_invitee_idx on public.team_invitations (invitee_email);
create index team_invitations_inviter_idx on public.team_invitations (inviter_user_id);
create index team_invitations_invitee_user_idx on public.team_invitations (invitee_user_id);
create index team_invitations_registration_idx on public.team_invitations (team_registration_id);
create index team_invitations_event_idx on public.team_invitations (event_id);
create index team_invitations_main_event_idx on public.team_invitations (main_event_id);
create index team_invitations_tenure_idx on public.team_invitations (tenure_id);
create trigger set_updated_at before update on public.team_invitations
  for each row execute function public.set_updated_at();

-- ─── Seat counts, kept by the database ──────────────────────────────
-- Recounts the events a registration change touches: every registration
-- that is not cancelled takes a seat.
create function private.sync_registration_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  touched text[];
begin
  if tg_op = 'INSERT' then
    touched := array[new.counted_event_id];
  else
    touched := array[new.counted_event_id, old.counted_event_id];
  end if;

  update public.house_events e
  set current_registration_count = (
    select count(*)
    from public.registrations r
    where r.counted_event_id = e.id
      and r.status <> 'CANCELLED'
  )
  where e.id = any (touched);

  return null;
end;
$$;
revoke execute on function private.sync_registration_count() from public, anon, authenticated;

create trigger sync_registration_count
  after insert or update of status, event_id, sub_event_id on public.registrations
  for each row execute function private.sync_registration_count();

-- ─── Guard: what each person may change on a registration ───────────
-- Organisers manage registrations (confirm, waitlist, cancel) but never
-- move one to another event, person or community. A member may change
-- only their own details, answers and submission, and may cancel.
create function private.guard_registration_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if (new.user_id, new.event_id, new.sub_event_id, new.community_slug)
     is distinct from (old.user_id, old.event_id, old.sub_event_id, old.community_slug) then
    raise exception 'A registration cannot be moved to another event, person or community.'
      using errcode = '42501';
  end if;

  if private.is_event_manager() or old.community_slug = any (private.my_communities()) then
    return new;
  end if;

  -- The member themselves: only these columns, and status may only stay
  -- the same or become CANCELLED.
  if (to_jsonb(new) - array['phone_snapshot', 'region_snapshot', 'level_snapshot',
        'programme_snapshot', 'custom_answers', 'submission_answers',
        'submission_content', 'submitted_at', 'updated_at', 'status', 'counted_event_id'])
     is distinct from
     (to_jsonb(old) - array['phone_snapshot', 'region_snapshot', 'level_snapshot',
        'programme_snapshot', 'custom_answers', 'submission_answers',
        'submission_content', 'submitted_at', 'updated_at', 'status', 'counted_event_id'])
  then
    raise exception 'You can only change your own details, answers and submission.'
      using errcode = '42501';
  end if;

  if new.status <> old.status and new.status <> 'CANCELLED' then
    raise exception 'You can cancel a registration, not change its status otherwise.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;
revoke execute on function private.guard_registration_update() from public, anon, authenticated;

create trigger guard_registration_update before update on public.registrations
  for each row execute function private.guard_registration_update();

-- ─── Guard: answering and withdrawing team invitations ──────────────
-- The invitee accepts or declines (and is recorded as the one who did);
-- the inviter may withdraw. Neither can rewrite the event, team or people.
create function private.guard_team_invitation_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  rest_new jsonb := to_jsonb(new) - array['status', 'invitee_user_id', 'updated_at'];
  rest_old jsonb := to_jsonb(old) - array['status', 'invitee_user_id', 'updated_at'];
begin
  if current_user not in ('authenticated', 'anon') or private.is_admin() then
    return new;
  end if;

  if rest_new is distinct from rest_old then
    raise exception 'Only the answer to an invitation can change.' using errcode = '42501';
  end if;

  if old.invitee_email = private.my_email() then
    if new.status in ('ACCEPTED', 'REJECTED') and new.invitee_user_id = auth.uid() then
      return new;
    end if;
  elsif old.inviter_user_id = auth.uid() then
    if new.status = 'REJECTED' and new.invitee_user_id is not distinct from old.invitee_user_id then
      return new;
    end if;
  end if;

  raise exception 'You cannot make that change to this invitation.' using errcode = '42501';
end;
$$;
revoke execute on function private.guard_team_invitation_update() from public, anon, authenticated;

create trigger guard_team_invitation_update before update on public.team_invitations
  for each row execute function private.guard_team_invitation_update();

-- ─── Grants and policies ────────────────────────────────────────────
alter table public.tenures enable row level security;
alter table public.main_events enable row level security;
alter table public.house_events enable row level security;
alter table public.registrations enable row level security;
alter table public.team_invitations enable row level security;

grant select, insert, update, delete on public.tenures, public.main_events, public.house_events,
  public.registrations, public.team_invitations to service_role;

-- Tenures and main events: members read; admins write.
grant select, insert, update, delete on public.tenures, public.main_events to authenticated;

create policy "Members read tenures" on public.tenures for select
  to authenticated using ((select private.is_member()));
create policy "Admins add tenures" on public.tenures for insert
  to authenticated with check ((select private.is_admin()));
create policy "Admins edit tenures" on public.tenures for update
  to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete tenures" on public.tenures for delete
  to authenticated using ((select private.is_admin()));

create policy "Members read main events" on public.main_events for select
  to authenticated using ((select private.is_member()));
create policy "Admins add main events" on public.main_events for insert
  to authenticated with check ((select private.is_admin()));
create policy "Admins edit main events" on public.main_events for update
  to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete main events" on public.main_events for delete
  to authenticated using ((select private.is_admin()));

-- Events: members see published, closed and completed ones; organisers
-- also see drafts they run. Admins and RCs run every event; a community
-- head runs their communities' events and cannot move one to a community
-- they don't lead. Only a super admin deletes.
grant select, insert, update, delete on public.house_events to authenticated;

create policy "Members read visible events; organisers read theirs" on public.house_events for select
  to authenticated
  using (
    (select private.is_member())
    and (
      status in ('PUBLISHED', 'CLOSED', 'COMPLETED')
      or (select private.is_event_manager())
      or array[community_slug] <@ (select private.my_communities())
    )
  );
create policy "Organisers add events" on public.house_events for insert
  to authenticated
  with check (
    (select private.is_event_manager())
    or array[community_slug] <@ (select private.my_communities())
  );
create policy "Organisers edit their events" on public.house_events for update
  to authenticated
  using (
    (select private.is_event_manager())
    or array[community_slug] <@ (select private.my_communities())
  )
  with check (
    (select private.is_event_manager())
    or array[community_slug] <@ (select private.my_communities())
  );
create policy "Super admins delete events" on public.house_events for delete
  to authenticated
  using ((select private.is_super_admin()));

-- Registrations: your own, or the ones you organise. Members register
-- themselves only; nobody deletes (kept for the record).
grant select, insert, update on public.registrations to authenticated;

create policy "Read your registrations or the ones you organise" on public.registrations for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_event_manager())
    or array[community_slug] <@ (select private.my_communities())
  );
create policy "Members register themselves" on public.registrations for insert
  to authenticated
  with check (
    (select private.is_member())
    and user_id = (select auth.uid())
    and status in ('CONFIRMED', 'WAITLISTED')
    and lower(email_snapshot) = (select private.my_email())
  );
create policy "Update your registration or the ones you organise" on public.registrations for update
  to authenticated
  using (
    ((select private.is_member()) and user_id = (select auth.uid()))
    or (select private.is_event_manager())
    or array[community_slug] <@ (select private.my_communities())
  )
  with check (
    ((select private.is_member()) and user_id = (select auth.uid()))
    or (select private.is_event_manager())
    or array[community_slug] <@ (select private.my_communities())
  );

-- Team invitations: the invitee, the inviter, and admins.
grant select, insert, update on public.team_invitations to authenticated;

create policy "Invitee, inviter and admins read invitations" on public.team_invitations for select
  to authenticated
  using (
    invitee_email = (select private.my_email())
    or inviter_user_id = (select auth.uid())
    or (select private.is_admin())
  );
create policy "Members send invitations as themselves" on public.team_invitations for insert
  to authenticated
  with check (
    (select private.is_member())
    and inviter_user_id = (select auth.uid())
    and status = 'PENDING'
  );
create policy "Invitee answers, inviter withdraws, admins manage" on public.team_invitations for update
  to authenticated
  using (
    ((select private.is_member()) and invitee_email = (select private.my_email()))
    or inviter_user_id = (select auth.uid())
    or (select private.is_admin())
  )
  with check (
    ((select private.is_member()) and invitee_email = (select private.my_email()))
    or inviter_user_id = (select auth.uid())
    or (select private.is_admin())
  );
