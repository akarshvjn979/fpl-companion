-- FPL Companion — database schema.
-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query).

-- 1) Profiles: one row per auth user, holds their linked FPL manager ID.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  fpl_manager_id integer,
  created_at timestamptz not null default now()
);

-- 2) Row-Level Security: a user can only read/update their own profile.
alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by owner" on public.profiles;
create policy "Profiles are viewable by owner"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Profiles are updatable by owner" on public.profiles;
create policy "Profiles are updatable by owner"
  on public.profiles for update
  using (auth.uid() = id);

-- 3) Auto-create a profile row whenever a new auth user signs up
--    (email/password or Google).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ============================================================
-- Prediction game: picks, settled results, and mini-leagues.
-- ============================================================

-- Frozen option set for each question in a gameweek (so scoring is stable
-- even though questions are generated from live, changing data).
create table if not exists public.prediction_questions (
  gw integer not null,
  question_id text not null,
  option_ids integer[] not null,
  primary key (gw, question_id)
);

-- Each user's pick per question per gameweek.
create table if not exists public.prediction_picks (
  user_id uuid not null references auth.users (id) on delete cascade,
  gw integer not null,
  question_id text not null,
  element_id integer not null,
  created_at timestamptz not null default now(),
  primary key (user_id, gw, question_id)
);
alter table public.prediction_picks enable row level security;
drop policy if exists "own picks read" on public.prediction_picks;
create policy "own picks read" on public.prediction_picks
  for select using (auth.uid() = user_id);
drop policy if exists "own picks write" on public.prediction_picks;
create policy "own picks write" on public.prediction_picks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Settled winners per question per gameweek (the option that scored most).
create table if not exists public.prediction_results (
  gw integer not null,
  question_id text not null,
  winner_id integer not null,
  settled_at timestamptz not null default now(),
  primary key (gw, question_id)
);

-- Private prediction mini-leagues, joined by invite code.
create table if not exists public.prediction_leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  owner uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.prediction_leagues enable row level security;

create table if not exists public.prediction_league_members (
  league_id uuid not null references public.prediction_leagues (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text,
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);
alter table public.prediction_league_members enable row level security;

-- A member can see leagues they belong to; anyone signed in can look up a
-- league by code to join it (handled by a security-definer RPC below).
drop policy if exists "members read leagues" on public.prediction_leagues;
create policy "members read leagues" on public.prediction_leagues
  for select using (
    exists (
      select 1 from public.prediction_league_members m
      where m.league_id = id and m.user_id = auth.uid()
    )
  );
drop policy if exists "owner creates league" on public.prediction_leagues;
create policy "owner creates league" on public.prediction_leagues
  for insert with check (auth.uid() = owner);

-- Simple, non-recursive: a user can read/insert/delete only their OWN
-- membership rows. Reading a whole league's board goes through the
-- security-definer RPC below (which checks membership without recursion).
drop policy if exists "read own memberships" on public.prediction_league_members;
create policy "read own memberships" on public.prediction_league_members
  for select using (user_id = auth.uid());
drop policy if exists "join leaves self" on public.prediction_league_members;
create policy "join leaves self" on public.prediction_league_members
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Join-by-code: find a league by its code and add the caller as a member,
-- storing a privacy-preserving display name (email local-part).
create or replace function public.join_league_by_code(join_code text)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  target uuid;
begin
  select id into target from public.prediction_leagues where code = upper(join_code);
  if target is null then
    raise exception 'League not found';
  end if;
  insert into public.prediction_league_members (league_id, user_id, display_name)
  values (target, auth.uid(), split_part(coalesce(auth.email(), 'player'), '@', 1))
  on conflict do nothing;
  return target;
end;
$$;

-- Ranked leaderboard for a league: correct predictions per member across all
-- settled gameweeks. Only members may read it.
create or replace function public.league_leaderboard(p_league uuid)
returns table (user_id uuid, display_name text, score bigint)
language plpgsql
security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from public.prediction_league_members
    where league_id = p_league and user_id = auth.uid()
  ) then
    raise exception 'Not a member of this league';
  end if;

  return query
    select m.user_id, m.display_name,
      coalesce(count(*) filter (where p.element_id = r.winner_id), 0)::bigint
    from public.prediction_league_members m
    left join public.prediction_picks p on p.user_id = m.user_id
    left join public.prediction_results r
      on r.gw = p.gw and r.question_id = p.question_id
    where m.league_id = p_league
    group by m.user_id, m.display_name
    order by 3 desc, m.display_name asc;
end;
$$;

-- The caller's own total correct predictions (all-time).
create or replace function public.my_prediction_score()
returns bigint
language sql
security definer set search_path = public
as $$
  select coalesce(count(*), 0)::bigint
  from public.prediction_picks p
  join public.prediction_results r
    on r.gw = p.gw and r.question_id = p.question_id
  where p.user_id = auth.uid() and p.element_id = r.winner_id;
$$;
