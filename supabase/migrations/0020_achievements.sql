-- ════════════════════════════════════════════════════════════════════
--  Achievers: members who won at Paradox, Margazhi and Savan.
--
--  One row per win. A team is one row with every name in it and one group
--  photo. Photos stay on Cloudinary; only the link is kept here. Read and
--  written by our server alone, like every other content table (0010).
-- ════════════════════════════════════════════════════════════════════

create table public.achievements (
  id          uuid primary key default gen_random_uuid(),
  -- One name, or a team's names with commas between them.
  names       text not null check (names <> ''),
  festival    text not null check (festival in ('Paradox', 'Margazhi', 'Savan')),
  year        integer not null check (year between 2020 and 2100),
  event       text not null check (event <> ''),
  place       text not null check (place in ('1st', '2nd', '3rd')),
  image_url   text not null default '',
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger set_updated_at before update on public.achievements
  for each row execute function public.set_updated_at();

alter table public.achievements enable row level security;
revoke all on public.achievements from anon, authenticated;
grant select, insert, update, delete on public.achievements to service_role;
