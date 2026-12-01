-- Nexa: daily usage limits. Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again.

-- One row per user, per day (Jakarta time), per kind ("ai" replies, "search" for Scout's web searches).
create table if not exists public.usage_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  kind    text not null,
  count   integer not null default 0,
  primary key (user_id, day, kind)
);
alter table public.usage_daily enable row level security;
grant all on public.usage_daily to service_role;

-- Atomically uses one unit of quota. Returns how many are left today, or -1 when the limit is reached.
create or replace function public.use_quota(p_user uuid, p_kind text, p_limit integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  used  integer;
begin
  insert into public.usage_daily (user_id, day, kind, count)
  values (p_user, today, p_kind, 1)
  on conflict (user_id, day, kind) do update set count = public.usage_daily.count + 1
  returning count into used;

  if used > p_limit then
    update public.usage_daily set count = count - 1
    where user_id = p_user and day = today and kind = p_kind;
    return -1;
  end if;
  return p_limit - used;
end;
$$;

-- Only the Nexa server (secret key) may call it.
revoke all on function public.use_quota(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.use_quota(uuid, text, integer) to service_role;

-- Old usage rows are not needed: keep a short history only.
create or replace function public.prune_usage() returns void language sql security definer set search_path = public as $$
  delete from public.usage_daily where day < (now() at time zone 'Asia/Jakarta')::date - 30;
$$;
revoke all on function public.prune_usage() from public, anon, authenticated;
grant execute on function public.prune_usage() to service_role;
