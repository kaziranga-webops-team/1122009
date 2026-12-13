-- ════════════════════════════════════════════════════════════════════
--  Lock down what the Data API can reach.
--
--  Supabase is moving to "nothing is exposed unless you grant it". This
--  migration makes that true here, for the content tables (0001–0009)
--  and for everything created after it:
--
--   • Content tables are read and written only by our server, with the
--     secret key (Postgres role service_role). The browser never queries
--     them, so anon and authenticated get no access at all.
--   • New tables, sequences and functions grant nothing by default. Each
--     later migration grants exactly what its table needs, next to its
--     row level security policies.
--   • set_updated_at() gets a fixed search_path (advisor lint 0011).
-- ════════════════════════════════════════════════════════════════════

-- The shared updated_at trigger, with a fixed search_path.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- Content tables: server only.
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
revoke all on all sequences in schema public from anon, authenticated;
grant usage, select on all sequences in schema public to service_role;

-- Nothing new is exposed unless a migration grants it.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;
alter default privileges for role postgres
  revoke execute on functions from public;
