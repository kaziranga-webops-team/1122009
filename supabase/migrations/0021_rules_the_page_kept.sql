-- ════════════════════════════════════════════════════════════════════
--  Rules only the page was keeping.
--
--  The browser talks to the database directly, so a rule the page keeps by
--  hiding a button is not kept at all for someone who skips the page:
--
--  1. Registration could still be made after the deadline, or for an event
--     that is closed, finished or a draft. That also earned house points.
--  2. A registration could name any team. Teammates read each other's
--     registrations (0016), so naming a team showed its phone numbers.
--     Joining now takes an invitation to that team, accepted by this person.
--  3. Invitations could be written by the browser in anyone's words. The
--     server writes them (/api/team/invite), after checking the team, the
--     event and the house list, so the browser no longer may.
--  4. A withdrawn invitation could still be accepted.
--  5. A form with a response limit could pass it when answers came together.
--
--  Existing rows are left exactly as they are. The messages are shown to the
--  person as written.
-- ════════════════════════════════════════════════════════════════════

-- ─── Registrations ──────────────────────────────────────────────────
create or replace function private.guard_new_registration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  event_row record;
  taken integer;
begin
  -- Naming someone else is refused by the row rules, which run after this.
  -- Say nothing here, or the message would reveal who has registered.
  if me is not null and new.user_id is distinct from me then
    return new;
  end if;

  -- One at a time for each event: the next one sees this one's seat.
  select e.status, e.registration_deadline, e.maximum_participants, e.community_slug
  into event_row
  from public.house_events e
  where e.id = coalesce(new.sub_event_id, new.event_id)
  for no key update;

  -- No such event: the foreign key refuses it.
  if not found then
    return new;
  end if;

  -- Which community's heads see this comes from the event, never the sender.
  new.community_slug := event_row.community_slug;

  if new.status = 'CANCELLED' then
    return new;
  end if;

  if exists (
    select 1
    from public.registrations r
    where r.user_id = new.user_id
      and r.counted_event_id = coalesce(new.sub_event_id, new.event_id)
      and r.status <> 'CANCELLED'
  ) then
    raise exception 'You are already registered for this event.' using errcode = 'KZ001';
  end if;

  -- The server (no signed-in person) may still add someone late.
  if me is not null then
    if event_row.status <> 'PUBLISHED' or event_row.registration_deadline <= now() then
      raise exception 'Registration for this event has closed.' using errcode = 'KZ003';
    end if;

    -- Your own team carries your own registration's id. Any other takes an invitation.
    if new.team_id is not null and new.team_id <> new.id then
      if not exists (
        select 1
        from public.team_invitations i
        where i.id = new.team_invitation_id
          and i.team_registration_id = new.team_id
          and i.event_id = new.event_id
          and i.invitee_email = private.my_email()
          and i.status = 'ACCEPTED'
      ) then
        raise exception 'You need an accepted invitation to join this team.' using errcode = 'KZ004';
      end if;
      new.team_role := 'MEMBER';
    end if;
  end if;

  if new.status = 'CONFIRMED' and coalesce(event_row.maximum_participants, 0) > 0 then
    select count(*) into taken
    from public.registrations r
    where r.counted_event_id = coalesce(new.sub_event_id, new.event_id)
      and r.status <> 'CANCELLED';
    if taken >= event_row.maximum_participants then
      raise exception 'The last seat was just taken.' using errcode = 'KZ002';
    end if;
  end if;

  return new;
end;
$$;

-- ─── Team invitations ───────────────────────────────────────────────
drop policy "Members send invitations as themselves" on public.team_invitations;
revoke insert on public.team_invitations from authenticated;

create or replace function private.guard_team_invitation_update()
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
    -- Declined or withdrawn is final: the team can send a new one.
    if old.status = 'REJECTED' and new.status = 'ACCEPTED' then
      raise exception 'This invitation is no longer open. Ask your team for a new one.' using errcode = 'KZ004';
    end if;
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

-- ─── Form response limits ───────────────────────────────────────────
create function private.guard_form_response_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  most jsonb;
begin
  -- One at a time for each form, so two answers can't both take the last place.
  select f.settings -> 'responseLimit' into most
  from public.forms f
  where f.id = new.form_id
  for no key update;

  if jsonb_typeof(most) = 'number' and most::numeric > 0
     and (select count(*) from public.form_responses r where r.form_id = new.form_id) >= most::numeric then
    raise exception 'This form has all the responses it can take.' using errcode = 'KZ005';
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_form_response_limit() from public, anon, authenticated;

create trigger guard_form_response_limit before insert on public.form_responses
  for each row execute function private.guard_form_response_limit();
