-- LeiFit: run once in Supabase → SQL Editor → New query → Run
create table if not exists public.docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  path text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);
alter table public.docs enable row level security;
drop policy if exists "own rows" on public.docs;
create policy "own rows" on public.docs
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Data API access (needed when "auto-grant new tables" is off)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
