-- ============================================================================
-- 雲集 YUNJI APP — Supabase Migration 003 (封測上線雲端同步)
-- 內容：
--   1. profiles 新增 line_user_id 預留欄位（供 LINE 官方帳號綁定）
--   2. user_schedule_states（週碳循環、訓練清單、睡眠、圍度、經期 — 本人讀寫 RLS）
--   3. daily_habit_logs（每日餐食、喝水、心率、步數 — 本人讀寫 RLS）
--   4. community_notes / community_note_likes / community_note_comments（小紅書風格跨裝置社群筆記）
-- ============================================================================

alter table public.profiles
  add column if not exists line_user_id text unique;

create table if not exists public.user_schedule_states (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  weekly_carb_plan jsonb not null default '{"週一":"中碳日","週二":"低碳日","週三":"高碳日","週四":"低碳日","週五":"中碳日","週六":"高碳日","週日":"低碳日"}'::jsonb,
  weekly_high_carb_days integer not null default 2 check (weekly_high_carb_days between 0 and 7),
  weekly_low_carb_days integer not null default 3 check (weekly_low_carb_days between 0 and 7),
  sleep_hours numeric(4,1) not null default 7.5,
  sleep_quality text not null default '良好',
  measurements jsonb not null default '{"waistCm":76.5,"hipCm":95,"chestCm":94,"armCm":32}'::jsonb,
  period_enabled boolean not null default false,
  period_phase text not null default '濾泡期',
  period_note text not null default '',
  workouts jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_schedule_states enable row level security;

create policy "schedule_owner_select" on public.user_schedule_states
  for select to authenticated using ((select auth.uid()) = auth_user_id);
create policy "schedule_owner_insert" on public.user_schedule_states
  for insert to authenticated with check ((select auth.uid()) = auth_user_id);
create policy "schedule_owner_update" on public.user_schedule_states
  for update to authenticated using ((select auth.uid()) = auth_user_id) with check ((select auth.uid()) = auth_user_id);
create policy "schedule_owner_delete" on public.user_schedule_states
  for delete to authenticated using ((select auth.uid()) = auth_user_id);

create table if not exists public.daily_habit_logs (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  water_intake_ml integer not null default 0 check (water_intake_ml >= 0),
  water_goal_ml integer not null default 2000 check (water_goal_ml > 0),
  heart_rate_bpm integer,
  daily_steps integer default 0 check (daily_steps >= 0),
  sleep_hours numeric(4,1) default 7.5,
  meal_logs jsonb not null default '[]'::jsonb,
  checked_in boolean not null default false,
  updated_at timestamptz not null default now(),
  unique(auth_user_id, log_date)
);

create index if not exists idx_daily_habit_logs_user_date
  on public.daily_habit_logs (auth_user_id, log_date desc);

alter table public.daily_habit_logs enable row level security;

create policy "habit_owner_select" on public.daily_habit_logs
  for select to authenticated using ((select auth.uid()) = auth_user_id);
create policy "habit_owner_insert" on public.daily_habit_logs
  for insert to authenticated with check ((select auth.uid()) = auth_user_id);
create policy "habit_owner_update" on public.daily_habit_logs
  for update to authenticated using ((select auth.uid()) = auth_user_id) with check ((select auth.uid()) = auth_user_id);
create policy "habit_owner_delete" on public.daily_habit_logs
  for delete to authenticated using ((select auth.uid()) = auth_user_id);

create table if not exists public.community_notes (
  id text primary key,
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  avatar_initials text not null default 'YJ',
  title text not null,
  body text not null default '',
  tags jsonb not null default '[]'::jsonb,
  image_url text,
  cover_gradient text not null default 'from-[#18181B] via-[#3F3F46] to-[#FF5500]',
  cover_badge text not null default '運動筆記',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_community_notes_created_at
  on public.community_notes (created_at desc);
create index if not exists idx_community_notes_author
  on public.community_notes (auth_user_id);

alter table public.community_notes enable row level security;

create policy "notes_public_select" on public.community_notes
  for select to anon, authenticated using (true);
create policy "notes_owner_insert" on public.community_notes
  for insert to authenticated with check ((select auth.uid()) = auth_user_id);
create policy "notes_owner_update" on public.community_notes
  for update to authenticated using ((select auth.uid()) = auth_user_id) with check ((select auth.uid()) = auth_user_id);
create policy "notes_owner_delete" on public.community_notes
  for delete to authenticated using ((select auth.uid()) = auth_user_id);

create table if not exists public.community_note_likes (
  note_id text not null references public.community_notes(id) on delete cascade,
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, auth_user_id)
);

create index if not exists idx_community_note_likes_user
  on public.community_note_likes (auth_user_id);

alter table public.community_note_likes enable row level security;

create policy "note_likes_public_select" on public.community_note_likes
  for select to anon, authenticated using (true);
create policy "note_likes_owner_insert" on public.community_note_likes
  for insert to authenticated with check ((select auth.uid()) = auth_user_id);
create policy "note_likes_owner_delete" on public.community_note_likes
  for delete to authenticated using ((select auth.uid()) = auth_user_id);

create table if not exists public.community_note_comments (
  id uuid primary key default gen_random_uuid(),
  note_id text not null references public.community_notes(id) on delete cascade,
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  avatar_initials text not null default 'YJ',
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_community_note_comments_note_created
  on public.community_note_comments (note_id, created_at asc);
create index if not exists idx_community_note_comments_user
  on public.community_note_comments (auth_user_id);

alter table public.community_note_comments enable row level security;

create policy "note_comments_public_select" on public.community_note_comments
  for select to anon, authenticated using (true);
create policy "note_comments_owner_insert" on public.community_note_comments
  for insert to authenticated with check ((select auth.uid()) = auth_user_id);
create policy "note_comments_owner_delete" on public.community_note_comments
  for delete to authenticated using ((select auth.uid()) = auth_user_id);

grant select, insert, update, delete on public.user_schedule_states to authenticated;
grant select, insert, update, delete on public.daily_habit_logs to authenticated;
grant select on public.community_notes, public.community_note_likes, public.community_note_comments to anon, authenticated;
grant insert, update, delete on public.community_notes to authenticated;
grant insert, delete on public.community_note_likes, public.community_note_comments to authenticated;
