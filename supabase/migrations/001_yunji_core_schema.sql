-- ============================================================================
-- 雲集 YUNJI APP — Supabase PostgreSQL Migration 001
-- 內容：
--   1. 核心資料表與索引（與 prisma/schema.prisma 對齊）
--   2. Row Level Security (RLS) 權限隔離政策
--   3. ACID 原子扣款與 15%–30% 自動拆帳 RPC（book_session_with_split）
--   4. 冪等性金流儲值 RPC（credit_wallet_topup_idempotent）
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. 核心資料表（摘要精簡版，可直接貼入 Supabase SQL Editor 執行）
-- ----------------------------------------------------------------------------

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  handle text unique not null,
  email text unique not null,
  primary_goal text not null default '減脂',
  height_cm numeric(5,1) not null default 170,
  weight_kg numeric(5,1) not null default 68,
  body_fat_percent numeric(4,1) not null default 20,
  token_balance integer not null default 1200 check (token_balance >= 0),
  subscription_tier text not null default 'FREE',
  subscription_status text not null default 'CANCELLED',
  streak_days integer not null default 0,
  daily_water_goal_ml integer not null default 2000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.coach_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.users(id) on delete set null,
  name text not null,
  english_name text not null,
  tier text not null check (tier in ('ELITE_COACH', 'PRO_BODY_MENTOR', 'REHAB_SPECIALIST')),
  hourly_tokens integer not null check (hourly_tokens > 0),
  platform_commission_rate numeric(4,2) not null default 0.20
    check (platform_commission_rate >= 0.15 and platform_commission_rate <= 0.30),
  is_online_now boolean not null default false,
  is_certified boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.coach_profiles(id) on delete cascade,
  course_title text not null,
  format text not null default 'ONE_ON_ONE',
  token_price integer not null check (token_price > 0),
  platform_commission_rate numeric(4,2) not null default 0.20
    check (platform_commission_rate >= 0.15 and platform_commission_rate <= 0.30),
  max_participants integer not null default 1,
  enrolled_count integer not null default 0,
  video_status text not null default 'UPCOMING',
  meeting_room_code text unique not null,
  scheduled_start_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  coach_id uuid references public.coach_profiles(id) on delete set null,
  item_type text not null,
  item_id text not null,
  item_title text not null,
  tokens_paid integer not null default 0,
  twd_paid integer not null default 0,
  platform_fee_rate numeric(4,2),
  platform_fee_tokens integer,
  coach_net_tokens integer,
  payment_provider text,
  provider_tx_id text unique,
  idempotency_key text unique,
  status text not null default 'PAID',
  created_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  title text not null,
  amount integer not null,
  balance_after integer not null,
  category text not null,
  platform_fee_rate numeric(4,2),
  platform_fee_tokens integer,
  coach_net_tokens integer,
  created_at timestamptz not null default now()
);

create table if not exists public.coach_payout_ledgers (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.coach_profiles(id) on delete cascade,
  order_id uuid unique not null references public.orders(id) on delete cascade,
  gross_tokens integer not null,
  platform_fee_rate numeric(4,2) not null,
  platform_fee_tokens integer not null,
  coach_net_tokens integer not null,
  status text not null default 'PENDING_SETTLEMENT',
  created_at timestamptz not null default now()
);

create table if not exists public.session_bookings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  rating integer check (rating between 1 and 5),
  status text not null default 'CONFIRMED',
  created_at timestamptz not null default now(),
  unique(session_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 2. Row Level Security (RLS) 策略
-- ----------------------------------------------------------------------------

alter table public.users enable row level security;
alter table public.coach_profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.orders enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.coach_payout_ledgers enable row level security;
alter table public.session_bookings enable row level security;

-- 用戶僅可讀寫自身檔案（token_balance 異動必須透過 SECURITY DEFINER RPC）
create policy "users_select_own" on public.users
  for select using (auth.uid() = auth_user_id);

create policy "users_update_own_profile" on public.users
  for update using (auth.uid() = auth_user_id);

-- 教練檔案與課程排程公開可讀
create policy "coaches_public_read" on public.coach_profiles
  for select using (true);

create policy "sessions_public_read" on public.sessions
  for select using (true);

-- 訂單與代幣流水僅限本人檢視
create policy "orders_select_own" on public.orders
  for select using (
    user_id in (select id from public.users where auth_user_id = auth.uid())
  );

create policy "wallet_tx_select_own" on public.wallet_transactions
  for select using (
    user_id in (select id from public.users where auth_user_id = auth.uid())
  );

-- 教練拆帳帳本僅限對應教練本人檢視
create policy "payout_select_own_coach" on public.coach_payout_ledgers
  for select using (
    coach_id in (
      select cp.id from public.coach_profiles cp
      join public.users u on cp.user_id = u.id
      where u.auth_user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 3. ACID 原子預約扣款與 15%–30% 拆帳 RPC
-- ----------------------------------------------------------------------------

create or replace function public.book_session_with_split(
  p_user_id uuid,
  p_session_id uuid
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_user_balance integer;
  v_session record;
  v_rate numeric(4,2);
  v_platform_fee integer;
  v_coach_net integer;
  v_next_balance integer;
  v_order_id uuid;
begin
  -- 1) 鎖定用戶錢包列，防止併發超扣
  select token_balance into v_user_balance
  from public.users
  where id = p_user_id
  for update;

  if not found then
    raise exception 'USER_NOT_FOUND';
  end if;

  -- 2) 鎖定課程排程列，防止名額超賣
  select * into v_session
  from public.sessions
  where id = p_session_id
  for update;

  if not found then
    raise exception 'SESSION_NOT_FOUND';
  end if;

  if v_session.enrolled_count >= v_session.max_participants then
    raise exception 'SESSION_FULL';
  end if;

  if v_user_balance < v_session.token_price then
    raise exception 'INSUFFICIENT_BALANCE';
  end if;

  -- 3) 計算 15%–30% 平台服務費與教練淨實得
  v_rate := greatest(0.15, least(0.30, v_session.platform_commission_rate));
  v_platform_fee := round(v_session.token_price * v_rate)::integer;
  v_coach_net := v_session.token_price - v_platform_fee;
  v_next_balance := v_user_balance - v_session.token_price;

  -- 4) 扣款、建立訂單、寫入錢包流水、寫入教練拆帳帳本與預約紀錄
  update public.users
  set token_balance = v_next_balance, updated_at = now()
  where id = p_user_id;

  update public.sessions
  set enrolled_count = enrolled_count + 1
  where id = p_session_id;

  insert into public.orders (
    user_id, coach_id, item_type, item_id, item_title,
    tokens_paid, twd_paid, platform_fee_rate, platform_fee_tokens,
    coach_net_tokens, payment_provider, status
  )
  values (
    p_user_id, v_session.coach_id, 'SINGLE_SESSION', v_session.id::text, v_session.course_title,
    v_session.token_price, 0, v_rate, v_platform_fee,
    v_coach_net, 'INTERNAL_TOKEN', 'PAID'
  )
  returning id into v_order_id;

  insert into public.wallet_transactions (
    user_id, order_id, title, amount, balance_after, category,
    platform_fee_rate, platform_fee_tokens, coach_net_tokens
  )
  values (
    p_user_id, v_order_id, '預約排程：' || v_session.course_title,
    -v_session.token_price, v_next_balance, 'SESSION_BOOKING',
    v_rate, v_platform_fee, v_coach_net
  );

  insert into public.coach_payout_ledgers (
    coach_id, order_id, gross_tokens, platform_fee_rate,
    platform_fee_tokens, coach_net_tokens, status
  )
  values (
    v_session.coach_id, v_order_id, v_session.token_price,
    v_rate, v_platform_fee, v_coach_net, 'PENDING_SETTLEMENT'
  );

  insert into public.session_bookings (session_id, user_id, order_id, status)
  values (p_session_id, p_user_id, v_order_id, 'CONFIRMED');

  return jsonb_build_object(
    'orderId', v_order_id,
    'balanceAfter', v_next_balance,
    'grossTokens', v_session.token_price,
    'platformFeeRate', v_rate,
    'platformFeeTokens', v_platform_fee,
    'coachNetTokens', v_coach_net,
    'meetingRoomCode', v_session.meeting_room_code
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. 金流 Webhook 冪等性階梯儲值 RPC（防止綠界 / Stripe 重複回呼入帳）
-- ----------------------------------------------------------------------------

create or replace function public.credit_wallet_topup_idempotent(
  p_user_id uuid,
  p_pack_id text,
  p_pack_title text,
  p_total_tokens integer,
  p_twd_paid integer,
  p_provider text,
  p_provider_tx_id text,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_existing_order_id uuid;
  v_current_balance integer;
  v_next_balance integer;
  v_order_id uuid;
begin
  -- 冪等性檢查：若此交易已入帳則直接回傳原結果
  select id into v_existing_order_id
  from public.orders
  where idempotency_key = p_idempotency_key or provider_tx_id = p_provider_tx_id
  limit 1;

  if v_existing_order_id is not null then
    select token_balance into v_current_balance from public.users where id = p_user_id;
    return jsonb_build_object(
      'duplicate', true,
      'orderId', v_existing_order_id,
      'balanceAfter', v_current_balance
    );
  end if;

  select token_balance into v_current_balance
  from public.users
  where id = p_user_id
  for update;

  v_next_balance := v_current_balance + p_total_tokens;

  update public.users
  set token_balance = v_next_balance, updated_at = now()
  where id = p_user_id;

  insert into public.orders (
    user_id, item_type, item_id, item_title, tokens_paid, twd_paid,
    payment_provider, provider_tx_id, idempotency_key, status
  )
  values (
    p_user_id, 'TOKEN_TOPUP', p_pack_id, p_pack_title, 0, p_twd_paid,
    p_provider, p_provider_tx_id, p_idempotency_key, 'PAID'
  )
  returning id into v_order_id;

  insert into public.wallet_transactions (
    user_id, order_id, title, amount, balance_after, category
  )
  values (
    p_user_id, v_order_id, '階梯儲值：' || p_pack_title,
    p_total_tokens, v_next_balance, 'TOPUP'
  );

  return jsonb_build_object(
    'duplicate', false,
    'orderId', v_order_id,
    'creditedTokens', p_total_tokens,
    'balanceAfter', v_next_balance
  );
end;
$$;
