-- ════════════════════════════════════════════════════════════════════
--  Live updates (Supabase Realtime, Postgres changes).
--
--  The screens that update live today: your own profile and role, the
--  bell, My registrations, the organisers' registrations and event hub,
--  and Tak like counts. Realtime checks each change against the
--  subscriber's own row level security, so people only receive rows they
--  could read anyway.
-- ════════════════════════════════════════════════════════════════════

alter publication supabase_realtime add table
  public.profiles,
  public.notifications,
  public.registrations,
  public.house_events,
  public.team_invitations,
  public.tak_likes;
