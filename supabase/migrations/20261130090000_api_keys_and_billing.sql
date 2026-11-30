-- Game9K API Keys, Quota Usage, and Individual-Friendly Billing (VietQR SePay + Polar.sh)

-- 1. User Entitlements (Free, Pro Monthly, Lifetime)
CREATE TABLE IF NOT EXISTS public.user_entitlements (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro_monthly', 'lifetime')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'canceled', 'expired', 'past_due')),
  current_period_end timestamptz NULL,
  polar_customer_id text NULL,
  polar_subscription_id text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own entitlement" ON public.user_entitlements;
CREATE POLICY "Users can view own entitlement"
  ON public.user_entitlements
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2. API Keys (SHA-256 hashed, never stored in plaintext)
CREATE TABLE IF NOT EXISTS public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  key_prefix text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  total_requests bigint NOT NULL DEFAULT 0,
  last_used_at timestamptz NULL,
  revoked_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON public.api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_active_hash ON public.api_keys(key_hash) WHERE revoked_at IS NULL;

ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own api keys" ON public.api_keys;
CREATE POLICY "Users can view own api keys"
  ON public.api_keys
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. Daily API Quota Usage
CREATE TABLE IF NOT EXISTS public.api_usage_daily (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date date NOT NULL DEFAULT CURRENT_DATE,
  request_count integer NOT NULL DEFAULT 0,
  mcp_calls integer NOT NULL DEFAULT 0,
  studio_calls integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);

ALTER TABLE public.api_usage_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own daily usage" ON public.api_usage_daily;
CREATE POLICY "Users can view own daily usage"
  ON public.api_usage_daily
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 4. Billing Orders (VietQR SePay VND + Polar.sh USD)
CREATE TABLE IF NOT EXISTS public.billing_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text NULL,
  plan text NOT NULL CHECK (plan IN ('pro_monthly', 'lifetime')),
  provider text NOT NULL CHECK (provider IN ('vietqr_sepay', 'polar')),
  currency text NOT NULL CHECK (currency IN ('VND', 'USD')),
  amount integer NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'failed', 'refunded')),
  provider_tx_id text NULL UNIQUE,
  checkout_url text NULL,
  paid_at timestamptz NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '45 minutes'),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_billing_orders_user_id ON public.billing_orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_billing_orders_order_code ON public.billing_orders(order_code);

ALTER TABLE public.billing_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own billing orders" ON public.billing_orders;
CREATE POLICY "Users can view own billing orders"
  ON public.billing_orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 5. Atomic Quota Verification & Consumption Function (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.consume_api_quota(
  p_key_hash text,
  p_kind text DEFAULT 'mcp'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key record;
  v_ent record;
  v_effective_plan text := 'free';
  v_daily_limit integer := 30;
  v_current_used integer := 0;
  v_new_used integer := 0;
BEGIN
  SELECT id, user_id, key_prefix, revoked_at
    INTO v_key
    FROM public.api_keys
   WHERE key_hash = p_key_hash
   LIMIT 1;

  IF NOT FOUND OR v_key.revoked_at IS NOT NULL THEN
    RETURN jsonb_build_object(
      'valid', false,
      'allowed', false,
      'reason', 'invalid_or_revoked_key'
    );
  END IF;

  SELECT plan, status, current_period_end
    INTO v_ent
    FROM public.user_entitlements
   WHERE user_id = v_key.user_id;

  IF FOUND THEN
    IF v_ent.plan = 'lifetime' AND v_ent.status = 'active' THEN
      v_effective_plan := 'lifetime';
      v_daily_limit := 10000;
    ELSIF v_ent.plan = 'pro_monthly'
      AND v_ent.status IN ('active', 'canceled')
      AND (v_ent.current_period_end IS NULL OR v_ent.current_period_end > now()) THEN
      v_effective_plan := 'pro_monthly';
      v_daily_limit := 5000;
    END IF;
  END IF;

  SELECT request_count
    INTO v_current_used
    FROM public.api_usage_daily
   WHERE user_id = v_key.user_id
     AND usage_date = CURRENT_DATE;

  v_current_used := COALESCE(v_current_used, 0);

  IF v_current_used >= v_daily_limit THEN
    RETURN jsonb_build_object(
      'valid', true,
      'allowed', false,
      'reason', 'daily_quota_exceeded',
      'user_id', v_key.user_id,
      'key_prefix', v_key.key_prefix,
      'plan', v_effective_plan,
      'daily_used', v_current_used,
      'daily_limit', v_daily_limit
    );
  END IF;

  INSERT INTO public.api_usage_daily (
    user_id,
    usage_date,
    request_count,
    mcp_calls,
    studio_calls,
    updated_at
  )
  VALUES (
    v_key.user_id,
    CURRENT_DATE,
    1,
    CASE WHEN p_kind = 'mcp' THEN 1 ELSE 0 END,
    CASE WHEN p_kind = 'studio' THEN 1 ELSE 0 END,
    now()
  )
  ON CONFLICT (user_id, usage_date) DO UPDATE
    SET request_count = public.api_usage_daily.request_count + 1,
        mcp_calls = public.api_usage_daily.mcp_calls + CASE WHEN p_kind = 'mcp' THEN 1 ELSE 0 END,
        studio_calls = public.api_usage_daily.studio_calls + CASE WHEN p_kind = 'studio' THEN 1 ELSE 0 END,
        updated_at = now()
  RETURNING request_count INTO v_new_used;

  UPDATE public.api_keys
     SET total_requests = total_requests + 1,
         last_used_at = now()
   WHERE id = v_key.id;

  RETURN jsonb_build_object(
    'valid', true,
    'allowed', true,
    'reason', 'ok',
    'user_id', v_key.user_id,
    'key_prefix', v_key.key_prefix,
    'plan', v_effective_plan,
    'daily_used', v_new_used,
    'daily_limit', v_daily_limit
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_api_quota(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_api_quota(text, text) TO anon, authenticated, service_role;
