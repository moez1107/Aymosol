-- AYMO Digital — Normalized PostgreSQL Schema for Rewards, Spin Wheel,
-- Mystery Gift Box, Referrals, Service Orders & Distributed Rate Limiting.
-- Compatible with PostgreSQL 15 / 16 / 17 on Supabase.

-- 1. Member Profiles
CREATE TABLE IF NOT EXISTS public.reward_members (
  user_id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT 'Member',
  referral_code text NOT NULL UNIQUE,
  referred_by_code text,
  referred_by_email text,
  referred_by_name text,
  referral_discount_pct integer NOT NULL DEFAULT 0 CHECK (referral_discount_pct >= 0 AND referral_discount_pct <= 80),
  bonus_spins integer NOT NULL DEFAULT 0 CHECK (bonus_spins >= 0),
  streak_days integer NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  last_check_in_date text,
  claimed_milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reward_members_email_lower ON public.reward_members (lower(email));
CREATE INDEX IF NOT EXISTS idx_reward_members_ref_code ON public.reward_members (referral_code);

-- 2. Spin Wheel History
CREATE TABLE IF NOT EXISTS public.reward_spins (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  email text NOT NULL,
  name text NOT NULL DEFAULT 'Member',
  prize_id text NOT NULL,
  prize_label text NOT NULL,
  reward_type text NOT NULL,
  value numeric(12,2) NOT NULL DEFAULT 0,
  coupon_code text NOT NULL DEFAULT '',
  was_targeted boolean NOT NULL DEFAULT false,
  claimed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reward_spins_user_id ON public.reward_spins (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reward_spins_email_lower ON public.reward_spins (lower(email), created_at DESC);

-- 3. Daily Scratch Cards
CREATE TABLE IF NOT EXISTS public.reward_scratches (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  email text NOT NULL,
  label text NOT NULL,
  discount_pct integer NOT NULL DEFAULT 0 CHECK (discount_pct >= 0 AND discount_pct <= 80),
  coupon_code text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reward_scratches_email_date ON public.reward_scratches (lower(email), created_at DESC);

-- 4. Mystery Gift Boxes
CREATE TABLE IF NOT EXISTS public.reward_gift_boxes (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  email text NOT NULL,
  name text NOT NULL DEFAULT 'Member',
  box_index integer NOT NULL CHECK (box_index >= 0 AND box_index <= 2),
  prize_id text NOT NULL,
  prize_label text NOT NULL,
  reward_type text NOT NULL,
  value numeric(12,2) NOT NULL DEFAULT 0,
  coupon_code text NOT NULL DEFAULT '',
  was_targeted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reward_gift_boxes_email ON public.reward_gift_boxes (lower(email), created_at DESC);

-- 5. Referral Conversions Ledger
CREATE TABLE IF NOT EXISTS public.reward_conversions (
  id text PRIMARY KEY,
  code text NOT NULL,
  referrer_user_id text,
  referrer_email text NOT NULL,
  referrer_name text NOT NULL DEFAULT 'Partner',
  referred_user_id text NOT NULL,
  referred_email text NOT NULL,
  referred_name text NOT NULL DEFAULT 'Member',
  discount_pct integer NOT NULL DEFAULT 0 CHECK (discount_pct >= 0 AND discount_pct <= 80),
  referrer_reward_pct integer NOT NULL DEFAULT 0 CHECK (referrer_reward_pct >= 0 AND referrer_reward_pct <= 80),
  service_slug text,
  service_title text,
  quoted_amount numeric(14,2),
  discounted_amount numeric(14,2),
  currency text,
  status text NOT NULL DEFAULT 'signed_up' CHECK (status IN ('signed_up', 'service_ordered', 'reward_credited')),
  created_at timestamptz NOT NULL DEFAULT now(),
  ordered_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_reward_conversions_code ON public.reward_conversions (code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reward_conversions_referrer ON public.reward_conversions (lower(referrer_email), created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reward_conversions_unique_pair ON public.reward_conversions (code, lower(referred_email));

-- 6. Discounted Service Orders
CREATE TABLE IF NOT EXISTS public.service_orders (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  email text NOT NULL,
  name text NOT NULL DEFAULT 'Member',
  service_slug text NOT NULL,
  service_title text NOT NULL,
  original_amount numeric(14,2) NOT NULL DEFAULT 0,
  discount_pct integer NOT NULL DEFAULT 0 CHECK (discount_pct >= 0 AND discount_pct <= 80),
  discount_amount numeric(14,2) NOT NULL DEFAULT 0,
  final_amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  referral_code_used text,
  coupon_code_used text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_service_orders_user ON public.service_orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_orders_email ON public.service_orders (lower(email), created_at DESC);

-- 7. Distributed Rate Limit Buckets (server-only via service role)
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  bucket_key text PRIMARY KEY,
  hits integer NOT NULL DEFAULT 1,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limit_expires ON public.rate_limit_buckets (expires_at);

-- Atomic race-free rate limiter RPC (returns current hit count within window)
CREATE OR REPLACE FUNCTION public.increment_rate_limit(
  p_key text,
  p_window_sec integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hits integer;
  v_now timestamptz := now();
  v_expires timestamptz := now() + make_interval(secs => GREATEST(1, p_window_sec));
BEGIN
  INSERT INTO public.rate_limit_buckets (bucket_key, hits, window_started_at, expires_at)
  VALUES (p_key, 1, v_now, v_expires)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    hits = CASE
      WHEN public.rate_limit_buckets.expires_at <= v_now THEN 1
      ELSE public.rate_limit_buckets.hits + 1
    END,
    window_started_at = CASE
      WHEN public.rate_limit_buckets.expires_at <= v_now THEN v_now
      ELSE public.rate_limit_buckets.window_started_at
    END,
    expires_at = CASE
      WHEN public.rate_limit_buckets.expires_at <= v_now THEN v_expires
      ELSE public.rate_limit_buckets.expires_at
    END
  RETURNING hits INTO v_hits;

  RETURN v_hits;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_rate_limit(text, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.increment_rate_limit(text, integer) FROM anon, authenticated;

-- Row Level Security: all mutations run strictly through server service role.
-- Authenticated users may only read their own records.
ALTER TABLE public.reward_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_spins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_scratches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_gift_boxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS reward_members_read_own ON public.reward_members;
CREATE POLICY reward_members_read_own ON public.reward_members
  FOR SELECT TO authenticated
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS reward_spins_read_own ON public.reward_spins;
CREATE POLICY reward_spins_read_own ON public.reward_spins
  FOR SELECT TO authenticated
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS reward_scratches_read_own ON public.reward_scratches;
CREATE POLICY reward_scratches_read_own ON public.reward_scratches
  FOR SELECT TO authenticated
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS reward_gift_boxes_read_own ON public.reward_gift_boxes;
CREATE POLICY reward_gift_boxes_read_own ON public.reward_gift_boxes
  FOR SELECT TO authenticated
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS reward_conversions_read_own ON public.reward_conversions;
CREATE POLICY reward_conversions_read_own ON public.reward_conversions
  FOR SELECT TO authenticated
  USING (
    auth.uid()::text = referrer_user_id
    OR auth.uid()::text = referred_user_id
  );

DROP POLICY IF EXISTS service_orders_read_own ON public.service_orders;
CREATE POLICY service_orders_read_own ON public.service_orders
  FOR SELECT TO authenticated
  USING (auth.uid()::text = user_id);
