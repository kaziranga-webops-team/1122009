-- ════════════════════════════════════════════════════════════════════
--  A rush for the last seats.
--
--  The page hides Register once an event is full, but two people tapping at
--  the same moment both saw a free seat, and a double tap could register one
--  person twice. The database now decides: a new registration waits its turn
--  on the event's row, then is refused if the event is full or this person
--  already holds a place. The messages are shown to the member as written.
--
--  Existing registrations are left exactly as they are.
-- ════════════════════════════════════════════════════════════════════

create function private.guard_new_registration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  seats integer;
  taken integer;
begin
  -- Naming someone else is refused by the row rules, which run after this.
  -- Say nothing here, or the message would reveal who has registered.
  if (select auth.uid()) is not null and new.user_id is distinct from (select auth.uid()) then
    return new;
  end if;

  -- One at a time for each event: the next one sees this one's seat.
  select e.maximum_participants into seats
  from public.house_events e
  where e.id = coalesce(new.sub_event_id, new.event_id)
  for no key update;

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

  if new.status = 'CONFIRMED' and coalesce(seats, 0) > 0 then
    select count(*) into taken
    from public.registrations r
    where r.counted_event_id = coalesce(new.sub_event_id, new.event_id)
      and r.status <> 'CANCELLED';
    if taken >= seats then
      raise exception 'The last seat was just taken.' using errcode = 'KZ002';
    end if;
  end if;

  return new;
end;
$$;
revoke execute on function private.guard_new_registration() from public, anon, authenticated;

create trigger guard_new_registration before insert on public.registrations
  for each row execute function private.guard_new_registration();
