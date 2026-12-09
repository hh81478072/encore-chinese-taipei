-- ============================================================================
-- Encore Chinese Taipei — Unified Guest Identity & 3D Lottery Schema
-- Run this script once in your Supabase Project -> SQL Editor.
-- ============================================================================

-- 1. Site-wide guest registry (shared across lottery, future polls, stage barrage, etc.)
create table if not exists public.guests (
  id text primary key,
  nickname text not null check (char_length(trim(nickname)) between 1 and 24),
  avatar text not null default '🐻',
  color text not null default '#F5A623',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Lottery rounds (active state, registration toggle, 3+ prizes JSONB)
create table if not exists public.lottery_rounds (
  id text primary key,
  title text not null default '安可之夜 · 樂透彩球大抽獎',
  is_current boolean not null default true,
  registration_open boolean not null default true,
  phase text not null default 'idle' check (phase in ('idle', 'spinning', 'revealing')),
  active_prize_id text not null default 'prize-1',
  active_winner_id uuid,
  prizes jsonb not null default '[
    {"id":"prize-1","rankLabel":"特獎","title":"神秘豪華大紅包","subtitle":"主持人現場加碼現金大禮","quantity":1,"accentColor":"#F5A623"},
    {"id":"prize-2","rankLabel":"頭獎","title":"雙人星級饗宴餐券","subtitle":"今晚最幸運的美食通行證","quantity":1,"accentColor":"#D92B3A"},
    {"id":"prize-3","rankLabel":"貳獎","title":"精選咖啡派對禮盒","subtitle":"聚會續攤必備人氣好禮","quantity":2,"accentColor":"#3CE3B4"}
  ]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Lottery ball pool entries (enforces unique guest_id AND unique normalized nickname per round)
create table if not exists public.lottery_entries (
  id uuid primary key default gen_random_uuid(),
  round_id text not null references public.lottery_rounds(id) on delete cascade,
  guest_id text not null references public.guests(id) on delete cascade,
  ball_number integer not null,
  nickname text not null,
  avatar text not null default '🐻',
  color text not null default '#F5A623',
  status text not null default 'active' check (status in ('active', 'won', 'voided')),
  joined_at timestamptz not null default now(),
  unique (round_id, guest_id),
  unique (round_id, ball_number)
);

create unique index if not exists lottery_entries_unique_nickname_per_round
  on public.lottery_entries (round_id, lower(trim(nickname)));

-- 4. Draw history / winners
create table if not exists public.lottery_winners (
  id uuid primary key default gen_random_uuid(),
  round_id text not null references public.lottery_rounds(id) on delete cascade,
  prize_id text not null,
  prize_title text not null,
  prize_rank_label text not null default '獎項',
  entry_id uuid not null references public.lottery_entries(id) on delete cascade,
  ball_number integer not null,
  nickname text not null,
  avatar text not null default '🐻',
  color text not null default '#F5A623',
  voided boolean not null default false,
  drawn_at timestamptz not null default now()
);

-- Seed initial default round if none exists
insert into public.lottery_rounds (id, title, is_current)
values ('round-main-2026', '安可之夜 · 樂透彩球大抽獎', true)
on conflict (id) do nothing;

-- ============================================================================
-- Atomic RPC: Guest Check-in + Join Lottery Round (Concurrency-Safe & Foolproof)
-- ============================================================================
create or replace function public.encore_join_lottery_round(
  p_round_id text,
  p_guest_id text,
  p_nickname text,
  p_avatar text default '🐻',
  p_color text default '#F5A623'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_name text := left(trim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g')), 18);
  v_round public.lottery_rounds%rowtype;
  v_existing public.lottery_entries%rowtype;
  v_next_ball integer;
  v_inserted public.lottery_entries%rowtype;
begin
  if char_length(v_clean_name) = 0 then
    raise exception 'NICKNAME_REQUIRED';
  end if;

  select * into v_round from public.lottery_rounds where id = p_round_id;
  if not found then
    raise exception 'ROUND_NOT_FOUND';
  end if;

  -- Upsert site-wide guest identity
  insert into public.guests (id, nickname, avatar, color, updated_at)
  values (p_guest_id, v_clean_name, coalesce(p_avatar, '🐻'), coalesce(p_color, '#F5A623'), now())
  on conflict (id) do update
    set nickname = excluded.nickname,
        avatar = excluded.avatar,
        color = excluded.color,
        updated_at = now();

  -- 1. Check if this device/guest already joined this round
  select * into v_existing
    from public.lottery_entries
   where round_id = p_round_id and guest_id = p_guest_id;

  if found then
    return jsonb_build_object(
      'already_joined', true,
      'reason', 'guest_id',
      'entry', to_jsonb(v_existing)
    );
  end if;

  -- 2. Check if the same nickname already exists in this round (handles LINE/Safari browser switch)
  select * into v_existing
    from public.lottery_entries
   where round_id = p_round_id and lower(trim(nickname)) = lower(v_clean_name);

  if found then
    return jsonb_build_object(
      'already_joined', true,
      'reason', 'nickname',
      'entry', to_jsonb(v_existing)
    );
  end if;

  if not v_round.registration_open then
    raise exception 'REGISTRATION_CLOSED';
  end if;

  -- Serialize ball number allocation per round to avoid race conditions
  perform pg_advisory_xact_lock(hashtext('encore_lottery_' || p_round_id));

  select coalesce(max(ball_number), 0) + 1
    into v_next_ball
    from public.lottery_entries
   where round_id = p_round_id;

  insert into public.lottery_entries (round_id, guest_id, ball_number, nickname, avatar, color, status)
  values (p_round_id, p_guest_id, v_next_ball, v_clean_name, coalesce(p_avatar, '🐻'), coalesce(p_color, '#F5A623'), 'active')
  returning * into v_inserted;

  update public.lottery_rounds
     set updated_at = now()
   where id = p_round_id;

  return jsonb_build_object(
    'already_joined', false,
    'entry', to_jsonb(v_inserted)
  );
end;
$$;

-- ============================================================================
-- Atomic RPC: Host-Only Random Draw (Server-Side Selection)
-- ============================================================================
create or replace function public.encore_draw_lottery_winner(
  p_round_id text,
  p_prize_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_round public.lottery_rounds%rowtype;
  v_prize jsonb;
  v_candidate public.lottery_entries%rowtype;
  v_winner public.lottery_winners%rowtype;
begin
  if auth.role() <> 'authenticated' then
    raise exception 'ADMIN_AUTH_REQUIRED';
  end if;

  select * into v_round from public.lottery_rounds where id = p_round_id for update;
  if not found then
    raise exception 'ROUND_NOT_FOUND';
  end if;

  select elem into v_prize
    from jsonb_array_elements(v_round.prizes) as elem
   where elem->>'id' = p_prize_id
   limit 1;

  if v_prize is null then
    raise exception 'PRIZE_NOT_FOUND';
  end if;

  select * into v_candidate
    from public.lottery_entries
   where round_id = p_round_id and status = 'active'
   order by random()
   limit 1;

  if not found then
    raise exception 'NO_ACTIVE_ENTRIES';
  end if;

  update public.lottery_entries
     set status = 'won'
   where id = v_candidate.id;

  insert into public.lottery_winners (
    round_id,
    prize_id,
    prize_title,
    prize_rank_label,
    entry_id,
    ball_number,
    nickname,
    avatar,
    color
  )
  values (
    p_round_id,
    p_prize_id,
    coalesce(v_prize->>'title', '抽獎獎項'),
    coalesce(v_prize->>'rankLabel', '獎項'),
    v_candidate.id,
    v_candidate.ball_number,
    v_candidate.nickname,
    v_candidate.avatar,
    v_candidate.color
  )
  returning * into v_winner;

  update public.lottery_rounds
     set phase = 'revealing',
         active_prize_id = p_prize_id,
         active_winner_id = v_winner.id,
         updated_at = now()
   where id = p_round_id;

  return to_jsonb(v_winner);
end;
$$;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
alter table public.guests enable row level security;
alter table public.lottery_rounds enable row level security;
alter table public.lottery_entries enable row level security;
alter table public.lottery_winners enable row level security;

-- Public read access for big screen & mobile ticket views
drop policy if exists "public_read_guests" on public.guests;
create policy "public_read_guests" on public.guests for select using (true);

drop policy if exists "public_read_rounds" on public.lottery_rounds;
create policy "public_read_rounds" on public.lottery_rounds for select using (true);

drop policy if exists "public_read_entries" on public.lottery_entries;
create policy "public_read_entries" on public.lottery_entries for select using (true);

drop policy if exists "public_read_winners" on public.lottery_winners;
create policy "public_read_winners" on public.lottery_winners for select using (true);

-- Guests can register their own site-wide profile
drop policy if exists "public_upsert_guests" on public.guests;
create policy "public_upsert_guests" on public.guests for insert with check (true);

drop policy if exists "public_update_guests" on public.guests;
create policy "public_update_guests" on public.guests for update using (true) with check (true);

-- Only authenticated Host account(s) can mutate rounds, entries, and winners directly
drop policy if exists "admin_manage_rounds" on public.lottery_rounds;
create policy "admin_manage_rounds" on public.lottery_rounds
  for all to authenticated using (true) with check (true);

drop policy if exists "admin_manage_entries" on public.lottery_entries;
create policy "admin_manage_entries" on public.lottery_entries
  for all to authenticated using (true) with check (true);

drop policy if exists "admin_manage_winners" on public.lottery_winners;
create policy "admin_manage_winners" on public.lottery_winners
  for all to authenticated using (true) with check (true);

-- Explicit schema & table privileges (required on newer Supabase Postgres instances alongside RLS)
grant usage on schema public to anon, authenticated;
grant select on public.guests, public.lottery_rounds, public.lottery_entries, public.lottery_winners to anon, authenticated;
grant insert, update on public.guests to anon, authenticated;
grant insert, update, delete on public.lottery_rounds, public.lottery_entries, public.lottery_winners to authenticated;

-- Grant RPC execution permissions
grant execute on function public.encore_join_lottery_round(text, text, text, text, text) to anon, authenticated;
grant execute on function public.encore_draw_lottery_winner(text, text) to authenticated;

-- Enable Realtime replication for live big-screen updates
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lottery_rounds'
  ) then
    alter publication supabase_realtime add table public.lottery_rounds;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lottery_entries'
  ) then
    alter publication supabase_realtime add table public.lottery_entries;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lottery_winners'
  ) then
    alter publication supabase_realtime add table public.lottery_winners;
  end if;
end $$;
