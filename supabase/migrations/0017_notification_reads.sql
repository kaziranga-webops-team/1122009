-- ════════════════════════════════════════════════════════════════════
--  Read receipts for house-wide notifications.
--
--  A notice to everyone (audience ALL) is one row; who has read it was kept
--  in each browser's storage, so reading it on the phone left it unread on
--  the laptop. Now each member's reads are rows here, live on every device.
--  Personal notifications keep their own `read` column.
-- ════════════════════════════════════════════════════════════════════

create table public.notification_reads (
  user_id          uuid not null references public.profiles (id) on delete cascade,
  notification_id  text not null references public.notifications (id) on delete cascade,
  read_at          timestamptz not null default now(),
  primary key (user_id, notification_id)
);
create index notification_reads_notification_idx on public.notification_reads (notification_id);

alter table public.notification_reads enable row level security;
grant select, insert, update, delete on public.notification_reads to service_role;
grant select, insert, delete on public.notification_reads to authenticated;

-- Your own receipts only.
create policy "Read your own receipts" on public.notification_reads for select
  to authenticated using (user_id = (select auth.uid()));
create policy "Add your own receipts" on public.notification_reads for insert
  to authenticated with check (user_id = (select auth.uid()));
create policy "Remove your own receipts" on public.notification_reads for delete
  to authenticated using (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.notification_reads;
