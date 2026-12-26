-- Leia's Journey 2027: push reminders. Run once in Supabase > SQL Editor.
-- Private tables: RLS on with no policies, so only the Edge Function (service role) can read them.
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  sub jsonb not null,
  tz text not null default 'Asia/Bangkok',
  created_at timestamptz not null default now()
);
create table if not exists public.push_sent (
  user_id uuid not null,
  key text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);
create table if not exists public.push_config (
  id int primary key,
  public_key text not null,
  private_key text not null
);
alter table public.push_subs enable row level security;
alter table public.push_sent enable row level security;
alter table public.push_config enable row level security;
-- Newer Supabase projects do not grant new tables to the API roles automatically.
grant select, insert, update, delete on public.push_subs, public.push_sent, public.push_config to service_role;
-- The reminder check reads the app's data (read only).
grant select on public.docs to service_role;

-- Run the reminder check every minute.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.unschedule('lifeos-push-tick') where exists (select 1 from cron.job where jobname = 'lifeos-push-tick');
select cron.schedule('lifeos-push-tick', '* * * * *', $$
  select net.http_post(
    url := 'https://ichyjisjuhzxatljbgdw.supabase.co/functions/v1/lifeos-push',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"action": "tick"}'::jsonb
  );
$$);
