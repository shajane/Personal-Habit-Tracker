-- =========================================================
-- HabitFlow — Supabase schema
-- Run this once in Supabase: SQL Editor → New query → Run.
-- Safe to run again (idempotent).
-- =========================================================

create table if not exists public.habitflow_states (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.habitflow_states is
  'One habit-tracker state blob per authenticated HabitFlow user.';

-- Keep updated_at accurate on every write.
create or replace function public.habitflow_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists habitflow_touch_updated_at on public.habitflow_states;
create trigger habitflow_touch_updated_at
  before update on public.habitflow_states
  for each row execute function public.habitflow_touch_updated_at();

-- Row-level security: every user sees only their own row.
alter table public.habitflow_states enable row level security;

drop policy if exists "habitflow read own state" on public.habitflow_states;
create policy "habitflow read own state"
  on public.habitflow_states
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "habitflow insert own state" on public.habitflow_states;
create policy "habitflow insert own state"
  on public.habitflow_states
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "habitflow update own state" on public.habitflow_states;
create policy "habitflow update own state"
  on public.habitflow_states
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "habitflow delete own state" on public.habitflow_states;
create policy "habitflow delete own state"
  on public.habitflow_states
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Table privileges (RLS still decides which rows are visible).
grant select, insert, update, delete on public.habitflow_states to authenticated;
