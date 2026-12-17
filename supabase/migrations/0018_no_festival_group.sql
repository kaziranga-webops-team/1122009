-- ════════════════════════════════════════════════════════════════════
--  Single events: a festival is now optional.
--
--  Every event's links, registrations and notices carry a festival id, so a
--  single event belongs to one hidden group, "Single events" (id
--  `standalone`, `NO_FESTIVAL_ID` in lib/portal/festivals.ts). The portal
--  never shows it as a festival: no banner, no label, no filter.
-- ════════════════════════════════════════════════════════════════════

insert into public.main_events (id, tenure_id, name, description, status)
values ('standalone', '2026-2027', 'Single events', 'Events that are not part of a festival.', 'PUBLISHED')
on conflict (id) do nothing;
