-- ════════════════════════════════════════════════════════════════════
--  Portal security check. Acts as each kind of person and checks what
--  they can read and change. Everything runs in one transaction that is
--  rolled back at the end, so it leaves no trace.
--
--  Run:  npx supabase db query --linked -f supabase/tests/portal_security.sql
--        (or paste into the SQL editor). It ends with "ALL CHECKS PASSED",
--        or stops at the first failed check with its message.
--  It runs beside real data: anything counted is limited to the test's own rows.
-- ════════════════════════════════════════════════════════════════════
begin;

-- ─── Test people ────────────────────────────────────────────────────
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in'),
  ('00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in'),
  ('00000000-0000-0000-0000-0000000000b1', 'head@ds.study.iitm.ac.in'),
  ('00000000-0000-0000-0000-0000000000c1', 'rc@ds.study.iitm.ac.in'),
  ('00000000-0000-0000-0000-0000000000d1', 'super@ds.study.iitm.ac.in'),
  ('00000000-0000-0000-0000-0000000000e1', 'outsider@ds.study.iitm.ac.in'),
  ('00000000-0000-0000-0000-0000000000f1', 'revoked@ds.study.iitm.ac.in');

insert into public.profiles (id, email, name, role, community_slugs, is_access_revoked) values
  ('00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in', 'Member One', 'USER', '{}', false),
  ('00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'Member Two', 'USER', '{}', false),
  ('00000000-0000-0000-0000-0000000000b1', 'head@ds.study.iitm.ac.in', 'Head', 'COMMUNITY_HEAD', '{codest}', false),
  ('00000000-0000-0000-0000-0000000000c1', 'rc@ds.study.iitm.ac.in', 'RC', 'RC', '{}', false),
  ('00000000-0000-0000-0000-0000000000d1', 'super@ds.study.iitm.ac.in', 'Super', 'SUPER_ADMIN', '{}', false),
  ('00000000-0000-0000-0000-0000000000e1', 'outsider@ds.study.iitm.ac.in', 'Outsider', 'USER', '{}', false),
  ('00000000-0000-0000-0000-0000000000f1', 'revoked@ds.study.iitm.ac.in', 'Revoked', 'ADMIN', '{}', true);

-- Everyone except the outsider is on the allocation sheet.
insert into public.allowed_members (email) values
  ('member1@ds.study.iitm.ac.in'), ('member2@ds.study.iitm.ac.in'),
  ('head@ds.study.iitm.ac.in'), ('rc@ds.study.iitm.ac.in'),
  ('super@ds.study.iitm.ac.in'), ('revoked@ds.study.iitm.ac.in');

-- ─── Test events ────────────────────────────────────────────────────
insert into public.tenures (id, name, active) values ('test-tenure', 'Test', true);
insert into public.house_events (id, tenure_id, name, status, community_slug) values
  ('ev-published', 'test-tenure', 'Published', 'PUBLISHED', null),
  ('ev-codest-draft', 'test-tenure', 'Codest draft', 'DRAFT', 'codest'),
  ('ev-other-draft', 'test-tenure', 'Other draft', 'DRAFT', 'srijan');

insert into public.registrations (id, event_id, user_id, email_snapshot, community_slug, status) values
  ('reg-m2', 'ev-published', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', null, 'CONFIRMED');

insert into public.notifications (id, audience, user_id, title) values
  ('n-m1', 'PERSON', '00000000-0000-0000-0000-0000000000a1', 'For member one'),
  ('n-m2', 'PERSON', '00000000-0000-0000-0000-0000000000a2', 'For member two'),
  ('n-all', 'ALL', null, 'For everyone'),
  ('n-super', 'SUPER_ADMIN', null, 'For super admins');

-- Acting as a person: the same role and token claims a browser request has.
create function pg_temp.act_as(p_id uuid, p_email text)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'email', p_email, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;

-- ═══ Member one ═════════════════════════════════════════════════════
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in');

do $$ begin
  assert (select count(*) from public.profiles) = 1, 'A member should see only their own profile';
  assert (select count(*) from public.house_events where tenure_id = 'test-tenure') = 1, 'A member should see only the published event';
  assert not exists (select 1 from public.house_events where status = 'DRAFT'), 'A member should see no draft at all';
  assert (select count(*) from public.registrations) = 0, 'A member should not see someone else''s registration';
  assert (select count(*) from public.notifications where id in ('n-m1', 'n-m2', 'n-all', 'n-super')) = 2, 'A member should see their own and the house-wide notification';
  assert not exists (select 1 from public.notifications where audience = 'PERSON' and user_id is distinct from '00000000-0000-0000-0000-0000000000a1'), 'A member should see nobody else''s notifications';
  assert (select count(*) from public.audit_log) = 0, 'A member should not read the audit log';
end $$;

-- Registering for the published event works, and the seat count follows.
insert into public.registrations (id, event_id, user_id, email_snapshot, status)
values ('reg-m1', 'ev-published', '00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in', 'CONFIRMED');

do $$ begin
  assert (select current_registration_count from public.house_events where id = 'ev-published') = 2,
    'The seat count should be 2 after the second registration';
end $$;

-- Registering someone else must fail.
do $$ begin
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status)
    values ('reg-fake', 'ev-published', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED');
    raise exception 'FAILED: a member registered someone else';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Changing their own phone works; changing their own role must fail.
update public.profiles set phone = '9999999999' where id = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  begin
    update public.profiles set role = 'SUPER_ADMIN' where id = '00000000-0000-0000-0000-0000000000a1';
    raise exception 'FAILED: a member made themselves super admin';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Confirming their own registration back from cancelled, or moving it, must fail.
update public.registrations set status = 'CANCELLED' where id = 'reg-m1';
do $$ begin
  assert (select current_registration_count from public.house_events where id = 'ev-published') = 1,
    'Cancelling should free the seat';
  begin
    update public.registrations set status = 'CONFIRMED' where id = 'reg-m1';
    raise exception 'FAILED: a member un-cancelled their own registration';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.registrations set event_id = 'ev-other-draft' where id = 'reg-m1';
    raise exception 'FAILED: a member moved their registration';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Members never write to events (not even the seat count).
update public.house_events set current_registration_count = 500 where id = 'ev-published';
do $$ begin
  assert (select current_registration_count from public.house_events where id = 'ev-published') = 1,
    'A member should not be able to change an event';
end $$;

-- Marking a notification read works; editing its text must fail.
update public.notifications set read = true where id = 'n-m1';
do $$ begin
  begin
    update public.notifications set title = 'changed' where id = 'n-m1';
    raise exception 'FAILED: a member edited a notification''s text';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Server-only tables are closed to the browser.
do $$ begin
  begin
    perform 1 from public.forms;
    raise exception 'FAILED: a member could read forms directly';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;

-- ═══ Outsider (signed in, not on the allocation sheet) ══════════════
select pg_temp.act_as('00000000-0000-0000-0000-0000000000e1', 'outsider@ds.study.iitm.ac.in');
do $$ begin
  assert (select count(*) from public.house_events) = 0, 'An outsider should see no events';
  assert (select count(*) from public.notifications) = 0, 'An outsider should not see house-wide notifications';
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status)
    values ('reg-out', 'ev-published', '00000000-0000-0000-0000-0000000000e1', 'outsider@ds.study.iitm.ac.in', 'CONFIRMED');
    raise exception 'FAILED: an outsider registered';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- ═══ Revoked admin ═════════════════════════════════════════════════
select pg_temp.act_as('00000000-0000-0000-0000-0000000000f1', 'revoked@ds.study.iitm.ac.in');
do $$ begin
  assert (select count(*) from public.house_events) = 0, 'A revoked account should see no events';
  assert (select count(*) from public.profiles) = 1, 'A revoked admin should see only their own profile';
end $$;
reset role;

-- ═══ Community head of codest ══════════════════════════════════════
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1', 'head@ds.study.iitm.ac.in');
do $$ begin
  assert not exists (select 1 from public.house_events where status = 'DRAFT' and community_slug is distinct from 'codest'), 'A head should see no draft outside their community';
  assert (select count(*) from public.house_events where tenure_id = 'test-tenure') = 2, 'A head should see the published event and their own draft';
  assert exists (select 1 from public.house_events where id = 'ev-codest-draft'), 'A head should see their draft';
  assert not exists (select 1 from public.house_events where id = 'ev-other-draft'), 'A head should not see another community''s draft';
end $$;

update public.house_events set name = 'Renamed' where id = 'ev-codest-draft';
update public.house_events set name = 'Hijacked' where id = 'ev-other-draft';
do $$ begin
  begin
    update public.house_events set community_slug = 'srijan' where id = 'ev-codest-draft';
    raise exception 'FAILED: a head moved an event to a community they don''t lead';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

do $$ begin
  assert (select name from public.house_events where id = 'ev-codest-draft') = 'Renamed', 'A head should edit their event';
  assert (select name from public.house_events where id = 'ev-other-draft') = 'Other draft', 'A head should not edit another community''s event';
end $$;

-- ═══ RC ═══════════════════════════════════════════════════════════
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1', 'rc@ds.study.iitm.ac.in');
do $$ begin
  assert (select count(*) from public.house_events where tenure_id = 'test-tenure') = 3, 'An RC should see every event';
  assert (select count(*) from public.registrations where event_id = 'ev-published') = 2, 'An RC should see every registration';
  assert (select count(*) from public.profiles) = 1, 'An RC is not an admin: only their own profile';
  begin
    delete from public.house_events where id = 'ev-other-draft';
    if found then raise exception 'FAILED: an RC deleted an event'; end if;
  end;
end $$;
reset role;

-- ═══ Super admin ═══════════════════════════════════════════════════
select pg_temp.act_as('00000000-0000-0000-0000-0000000000d1', 'super@ds.study.iitm.ac.in');
do $$ begin
  assert (select count(*) from public.profiles where id::text like '00000000-0000-0000-0000-0000000000%') = 7, 'A super admin should see every profile';
  assert (select count(*) from public.notifications where id in ('n-m1', 'n-m2', 'n-all', 'n-super')) = 2, 'A super admin sees house-wide and super-admin notes';
end $$;
update public.profiles set role = 'RC' where id = '00000000-0000-0000-0000-0000000000a2';
insert into public.audit_log (actor_id, actor_email, action, target)
values ('00000000-0000-0000-0000-0000000000d1', 'super@ds.study.iitm.ac.in', 'ROLE_CHANGED', 'member2');
do $$ begin
  begin
    insert into public.audit_log (actor_id, actor_email, action, target)
    values ('00000000-0000-0000-0000-0000000000a1', 'someone', 'FAKE', 'x');
    raise exception 'FAILED: an audit entry was written in someone else''s name';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

do $$ begin
  assert (select role from public.profiles where id = '00000000-0000-0000-0000-0000000000a2') = 'RC',
    'A super admin should change roles';
end $$;

-- ═══ Anyone (not signed in) ═══════════════════════════════════════
set local role anon;
do $$ begin
  begin
    perform 1 from public.profiles;
    raise exception 'FAILED: anonymous visitors could read profiles';
  exception when insufficient_privilege then null;
  end;
end $$;
select public.like_meme('test-meme', 1);
do $$ begin
  assert (select count from public.tak_likes where image_id = 'test-meme') = 1, 'A like should count';
  begin
    perform public.like_meme('test-meme', 50);
    raise exception 'FAILED: a like moved the count by 50';
  exception when invalid_parameter_value then null;
  end;
end $$;
reset role;

-- ═══ Teammates see each other's registrations (0016) ═══════════════
insert into public.house_events (id, tenure_id, name, status) values ('ev-team', 'test-tenure', 'Team event', 'PUBLISHED');
insert into public.registrations (id, event_id, user_id, email_snapshot, status, team_id, team_role) values
  ('reg-lead', 'ev-team', '00000000-0000-0000-0000-0000000000b1', 'head@ds.study.iitm.ac.in', 'CONFIRMED', 'team-1', 'INITIATOR'),
  ('reg-mate', 'ev-team', '00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in', 'CONFIRMED', 'team-1', 'MEMBER');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in');
do $$ begin
  assert exists (select 1 from public.registrations where id = 'reg-lead'), 'A teammate should see the team leader''s registration';
  assert not exists (select 1 from public.registrations where id = 'reg-m2'), 'A member should still not see a stranger''s registration';
end $$;
reset role;

-- ═══ Form response counts (0016) ════════════════════════════════════
insert into public.forms (id, title, status) values ('form-1', 'Test form', 'OPEN');
insert into public.form_responses (id, form_id) values ('resp-1', 'form-1'), ('resp-2', 'form-1');
delete from public.form_responses where id = 'resp-2';
do $$ begin
  assert (select response_count from public.forms where id = 'form-1') = 1, 'The form should count one response';
end $$;

-- ═══ Read receipts for house-wide notices (0017) ═══════════════════
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in');
insert into public.notification_reads (user_id, notification_id) values ('00000000-0000-0000-0000-0000000000a1', 'n-all');
do $$ begin
  assert (select count(*) from public.notification_reads) = 1, 'A member should see their own receipt';
  begin
    insert into public.notification_reads (user_id, notification_id) values ('00000000-0000-0000-0000-0000000000a2', 'n-all');
    raise exception 'FAILED: a member wrote a receipt for someone else';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in');
do $$ begin
  assert (select count(*) from public.notification_reads) = 0, 'A member should not see another member''s receipts';
end $$;
reset role;

-- ═══ The last seat, and one registration a person (0019) ═══════════
insert into public.house_events (id, tenure_id, name, status, maximum_participants) values
  ('ev-one-seat', 'test-tenure', 'One seat', 'PUBLISHED', 1), ('ev-open', 'test-tenure', 'No limit', 'PUBLISHED', null);

-- Each member as themselves: the first gets the seat, and can't take it twice.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in');
insert into public.registrations (id, event_id, user_id, email_snapshot, status) values ('seat-1', 'ev-one-seat', '00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in', 'CONFIRMED');
do $$ begin
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status)
    values ('seat-2', 'ev-one-seat', '00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in', 'CONFIRMED');
    raise exception 'FAILED: one person registered twice';
  exception when sqlstate 'KZ001' then null;
  end;
end $$;
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in');
do $$ begin
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status)
    values ('seat-3', 'ev-one-seat', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED');
    raise exception 'FAILED: a full event took another person';
  exception when sqlstate 'KZ002' then null;
  end;
end $$;
-- An event without a limit still takes them, once.
insert into public.registrations (id, event_id, user_id, email_snapshot, status) values ('open-1', 'ev-open', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED');
do $$ begin
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status)
    values ('open-2', 'ev-open', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED');
    raise exception 'FAILED: one person registered twice for an open event';
  exception when sqlstate 'KZ001' then null;
  end;
end $$;
reset role;

-- A seat given up is free again, and its owner may come back while one is left.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in');
update public.registrations set status = 'CANCELLED' where id = 'seat-1';
insert into public.registrations (id, event_id, user_id, email_snapshot, status) values ('seat-4', 'ev-one-seat', '00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in', 'CONFIRMED');
reset role;

-- The server's own key (no signed-in person) keeps to the same rule.
select set_config('request.jwt.claims', '', true);
do $$ begin
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status)
    values ('seat-5', 'ev-one-seat', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED');
    raise exception 'FAILED: the server overfilled an event';
  exception when sqlstate 'KZ002' then null;
  end;
end $$;

-- ═══ Registration rules the page alone used to keep (0021) ═════════
insert into public.house_events (id, tenure_id, name, status, registration_deadline, community_slug) values
  ('ev-late', 'test-tenure', 'Deadline passed', 'PUBLISHED', now() - interval '1 hour', null),
  ('ev-soon', 'test-tenure', 'Still open', 'PUBLISHED', now() + interval '1 hour', 'codest'),
  ('ev-done', 'test-tenure', 'Completed', 'COMPLETED', null, null),
  ('ev-teams', 'test-tenure', 'Teams', 'PUBLISHED', now() + interval '1 day', null);
insert into public.registrations (id, event_id, user_id, email_snapshot, phone_snapshot, status, team_id, team_role) values
  ('lead-reg', 'ev-teams', '00000000-0000-0000-0000-0000000000b1', 'head@ds.study.iitm.ac.in', '9000000001', 'CONFIRMED', 'lead-reg', 'INITIATOR');
insert into public.team_invitations (id, team_registration_id, event_id, inviter_user_id, invitee_email, status) values
  ('inv-yes', 'lead-reg', 'ev-teams', '00000000-0000-0000-0000-0000000000b1', 'member1@ds.study.iitm.ac.in', 'PENDING'),
  ('inv-no', 'lead-reg', 'ev-teams', '00000000-0000-0000-0000-0000000000b1', 'member2@ds.study.iitm.ac.in', 'REJECTED');

select pg_temp.act_as('00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in');
do $$ begin
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status)
    values ('late-1', 'ev-late', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED');
    raise exception 'FAILED: a member registered after the deadline';
  exception when sqlstate 'KZ003' then null;
  end;
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status)
    values ('late-2', 'ev-done', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED');
    raise exception 'FAILED: a member registered for a finished event';
  exception when sqlstate 'KZ003' then null;
  end;
  -- Naming a team would show that team's phone numbers, so it takes an accepted invitation.
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status, team_id, team_role)
    values ('crash-1', 'ev-teams', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED', 'lead-reg', 'MEMBER');
    raise exception 'FAILED: a member put themselves on a team';
  exception when sqlstate 'KZ004' then null;
  end;
  begin
    insert into public.registrations (id, event_id, user_id, email_snapshot, status, team_id, team_role, team_invitation_id)
    values ('crash-2', 'ev-teams', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED', 'lead-reg', 'MEMBER', 'inv-no');
    raise exception 'FAILED: a member joined on an invitation they declined';
  exception when sqlstate 'KZ004' then null;
  end;
  begin
    update public.team_invitations set status = 'ACCEPTED', invitee_user_id = '00000000-0000-0000-0000-0000000000a2' where id = 'inv-no';
    raise exception 'FAILED: a withdrawn invitation was accepted';
  exception when sqlstate 'KZ004' then null;
  end;
  -- Invitations are written by the server, which checks the team and the house list.
  begin
    insert into public.team_invitations (id, team_registration_id, event_id, inviter_user_id, inviter_name, invitee_email, status)
    values ('inv-fake', 'lead-reg', 'ev-teams', '00000000-0000-0000-0000-0000000000a2', 'The Secretary', 'member1@ds.study.iitm.ac.in', 'PENDING');
    raise exception 'FAILED: a member wrote an invitation themselves';
  exception when insufficient_privilege then null;
  end;
end $$;
-- An open event takes them, filed under the event's own community whatever was sent.
insert into public.registrations (id, event_id, user_id, email_snapshot, status, community_slug)
values ('soon-1', 'ev-soon', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED', 'srijan');
do $$ begin
  assert (select community_slug from public.registrations where id = 'soon-1') = 'codest', 'A registration should carry its event''s community';
end $$;
-- Starting a team of their own still works: the team is their own registration.
insert into public.registrations (id, event_id, user_id, email_snapshot, status, team_id, team_role)
values ('own-team', 'ev-teams', '00000000-0000-0000-0000-0000000000a2', 'member2@ds.study.iitm.ac.in', 'CONFIRMED', 'own-team', 'INITIATOR');
reset role;

-- Accepting an invitation, then registering, joins the team.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in');
do $$ begin
  assert not exists (select 1 from public.registrations where id = 'lead-reg'), 'Someone invited but not on the team yet should not see its registrations';
end $$;
update public.team_invitations set status = 'ACCEPTED', invitee_user_id = '00000000-0000-0000-0000-0000000000a1' where id = 'inv-yes';
insert into public.registrations (id, event_id, user_id, email_snapshot, status, team_id, team_role, team_invitation_id)
values ('mate-1', 'ev-teams', '00000000-0000-0000-0000-0000000000a1', 'member1@ds.study.iitm.ac.in', 'CONFIRMED', 'lead-reg', 'MEMBER', 'inv-yes');
do $$ begin
  assert exists (select 1 from public.registrations where id = 'lead-reg'), 'A teammate should see their leader''s registration';
end $$;
reset role;

-- A form's response limit holds even when answers arrive together.
select set_config('request.jwt.claims', '', true);
insert into public.forms (id, title, status, settings) values
  ('form-two', 'Two answers', 'OPEN', '{"responseLimit": 2}'), ('form-any', 'No limit', 'OPEN', '{"responseLimit": null}');
insert into public.form_responses (id, form_id) values ('two-1', 'form-two'), ('two-2', 'form-two'), ('any-1', 'form-any');
do $$ begin
  begin
    insert into public.form_responses (id, form_id) values ('two-3', 'form-two');
    raise exception 'FAILED: a form took more responses than its limit';
  exception when sqlstate 'KZ005' then null;
  end;
end $$;

select 'ALL CHECKS PASSED' as result;
rollback;
