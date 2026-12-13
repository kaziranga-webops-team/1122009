-- Supabase adds public.rls_auto_enable() when "Enable RLS on new tables
-- automatically" is ticked. It is an event trigger function (it switches
-- row level security on for every new table), so it cannot be called
-- directly, but by default anyone holds EXECUTE on it and the security
-- advisor flags that. Nobody but the database itself needs it.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
