-- ════════════════════════════════════════════════════════════════════
--  Two small additions found while moving the screens over.
--
--  1. Teammates see each other's registrations. The team panel lists the
--     members of your team; Firestore's rules never allowed a member to
--     read a teammate's registration, so the panel only worked for
--     organisers. A member now reads registrations that share a team with
--     one of their own.
--  2. A form's response count is kept by the database, like seat counts.
-- ════════════════════════════════════════════════════════════════════

-- The teams the signed-in member is on.
create function private.my_team_ids()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(distinct r.team_id), '{}'::text[])
  from public.registrations r
  where r.user_id = auth.uid()
    and r.team_id is not null
    and r.status <> 'CANCELLED';
$$;
revoke execute on function private.my_team_ids() from public, anon;
grant execute on function private.my_team_ids() to authenticated, service_role;

drop policy "Read your registrations or the ones you organise" on public.registrations;
create policy "Read your registrations, your team's, or the ones you organise" on public.registrations for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_event_manager())
    or array[community_slug] <@ (select private.my_communities())
    or (team_id is not null and array[team_id] <@ (select private.my_team_ids()))
  );

-- Response counts.
create function private.sync_form_response_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  touched text := coalesce(new.form_id, old.form_id);
begin
  update public.forms f
  set response_count = (select count(*) from public.form_responses r where r.form_id = touched)
  where f.id = touched;
  return null;
end;
$$;
revoke execute on function private.sync_form_response_count() from public, anon, authenticated;

create trigger sync_form_response_count
  after insert or delete on public.form_responses
  for each row execute function private.sync_form_response_count();
