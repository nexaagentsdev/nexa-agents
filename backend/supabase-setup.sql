-- Nexa: run this once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again: it only creates what is missing.

-- 1) Each user's Studio data (chats, saved items, tasks, custom agents, paused agents).
create table if not exists public.user_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;

drop policy if exists "read own state"   on public.user_state;
drop policy if exists "insert own state" on public.user_state;
drop policy if exists "update own state" on public.user_state;
create policy "read own state"   on public.user_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own state" on public.user_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own state" on public.user_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 2) Short share links for agents (written and read only by the Nexa server).
create table if not exists public.shared_agents (
  code       text primary key,
  agent      jsonb not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.shared_agents enable row level security;

-- 3) Waitlist emails (written only by the Nexa server).
create table if not exists public.waitlist (
  email      text primary key,
  created_at timestamptz not null default now()
);
alter table public.waitlist enable row level security;

-- Newer Supabase projects need explicit grants before the API can reach a table.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update on public.user_state to authenticated;
grant all on public.user_state, public.shared_agents, public.waitlist to service_role;
-- shared_agents and waitlist get no grants for anon/authenticated: only the server (secret key) uses them.
