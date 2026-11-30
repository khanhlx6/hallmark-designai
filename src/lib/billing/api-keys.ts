import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createAdminSupabaseClient, createRpcSupabaseClient } from '@/lib/supabase/admin';
import { PLANS, type PaidPlanId, type PlanId } from './plans';

const KEY_PREFIX_TAG = 'g9k_live_';

export function hashApiKey(rawKey: string): string {
  return createHash('sha256').update(rawKey.trim()).digest('hex');
}

export function generateRawApiKey(): {
  rawKey: string;
  keyPrefix: string;
  keyHash: string;
} {
  const token = randomBytes(20).toString('hex');
  const rawKey = `${KEY_PREFIX_TAG}${token}`;
  const keyPrefix = `${KEY_PREFIX_TAG}${token.slice(0, 6)}...${token.slice(-4)}`;
  const keyHash = hashApiKey(rawKey);
  return { rawKey, keyPrefix, keyHash };
}

export function generateOrderCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(7);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `G9K${suffix}`;
}

export function extractApiKeyFromRequest(req: Request): string | null {
  const auth = req.headers.get('authorization') || req.headers.get('Authorization');
  if (auth) {
    const m = /^Bearer\s+(.+)$/i.exec(auth.trim());
    if (m && m[1]) return m[1].trim();
  }

  const headerKey = req.headers.get('x-api-key') || req.headers.get('X-API-Key');
  if (headerKey && headerKey.trim()) {
    return headerKey.trim();
  }

  try {
    const url = new URL(req.url);
    const qp = url.searchParams.get('api_key') || url.searchParams.get('apiKey');
    if (qp && qp.trim()) return qp.trim();
  } catch {
    // Ignore malformed URL
  }

  return null;
}

export interface QuotaCheckResult {
  valid: boolean;
  allowed: boolean;
  reason: 'missing_key' | 'invalid_or_revoked_key' | 'daily_quota_exceeded' | 'service_unavailable' | 'ok';
  plan: PlanId;
  isPro: boolean;
  dailyUsed: number;
  dailyLimit: number;
  keyPrefix?: string;
  userId?: string;
}

export async function verifyAndConsumeApiKey(
  rawKey: string | null | undefined,
  kind: 'mcp' | 'studio' = 'mcp'
): Promise<QuotaCheckResult> {
  if (!rawKey || !rawKey.trim()) {
    return {
      valid: false,
      allowed: false,
      reason: 'missing_key',
      plan: 'free',
      isPro: false,
      dailyUsed: 0,
      dailyLimit: PLANS.free.dailyLimit,
    };
  }

  const trimmed = rawKey.trim();
  if (!trimmed.startsWith('g9k_')) {
    return {
      valid: false,
      allowed: false,
      reason: 'invalid_or_revoked_key',
      plan: 'free',
      isPro: false,
      dailyUsed: 0,
      dailyLimit: PLANS.free.dailyLimit,
    };
  }

  const supabase = createRpcSupabaseClient();
  if (!supabase) {
    return {
      valid: false,
      allowed: false,
      reason: 'service_unavailable',
      plan: 'free',
      isPro: false,
      dailyUsed: 0,
      dailyLimit: PLANS.free.dailyLimit,
    };
  }

  const keyHash = hashApiKey(trimmed);
  const { data, error } = await supabase.rpc('consume_api_quota', {
    p_key_hash: keyHash,
    p_kind: kind,
  });

  if (error || !data || typeof data !== 'object') {
    return {
      valid: false,
      allowed: false,
      reason: 'service_unavailable',
      plan: 'free',
      isPro: false,
      dailyUsed: 0,
      dailyLimit: PLANS.free.dailyLimit,
    };
  }

  const payload = data as Record<string, unknown>;
  const valid = Boolean(payload.valid);
  const allowed = Boolean(payload.allowed);
  const rawPlan = String(payload.plan || 'free');
  const plan: PlanId =
    rawPlan === 'lifetime' ? 'lifetime' : rawPlan === 'pro_monthly' ? 'pro_monthly' : 'free';

  return {
    valid,
    allowed,
    reason: (payload.reason as QuotaCheckResult['reason']) || (allowed ? 'ok' : 'invalid_or_revoked_key'),
    plan,
    isPro: plan === 'pro_monthly' || plan === 'lifetime',
    dailyUsed: Number(payload.daily_used || 0),
    dailyLimit: Number(payload.daily_limit || PLANS[plan].dailyLimit),
    keyPrefix: typeof payload.key_prefix === 'string' ? payload.key_prefix : undefined,
    userId: typeof payload.user_id === 'string' ? payload.user_id : undefined,
  };
}

export function safeCompareSecret(expected: string, provided: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Idempotently marks a billing order as paid and activates or extends
 * the user's entitlement in public.user_entitlements.
 */
export async function fulfillBillingOrder(params: {
  orderCode: string;
  providerTxId: string;
  paidAmount?: number;
  polarCustomerId?: string | null;
  polarSubscriptionId?: string | null;
  rawMetadata?: Record<string, unknown>;
}): Promise<{ ok: boolean; status: string; plan?: PaidPlanId; userId?: string }> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured.');
  }

  const normalizedCode = params.orderCode.trim().toUpperCase();
  const { data: order, error: orderErr } = await admin
    .from('billing_orders')
    .select('*')
    .eq('order_code', normalizedCode)
    .maybeSingle();

  if (orderErr || !order) {
    return { ok: false, status: 'order_not_found' };
  }

  if (order.status === 'paid') {
    return {
      ok: true,
      status: 'already_paid',
      plan: order.plan as PaidPlanId,
      userId: order.user_id as string,
    };
  }

  if (typeof params.paidAmount === 'number' && params.paidAmount < Number(order.amount)) {
    return { ok: false, status: 'insufficient_amount' };
  }

  const nowIso = new Date().toISOString();
  const mergedMeta = {
    ...((order.metadata as Record<string, unknown>) || {}),
    ...(params.rawMetadata || {}),
  };

  const { error: updateErr } = await admin
    .from('billing_orders')
    .update({
      status: 'paid',
      provider_tx_id: params.providerTxId,
      paid_at: nowIso,
      updated_at: nowIso,
      metadata: mergedMeta,
    })
    .eq('id', order.id)
    .neq('status', 'paid');

  if (updateErr) {
    throw new Error(updateErr.message);
  }

  const userId = order.user_id as string;
  const purchasedPlan = order.plan as PaidPlanId;

  const { data: existingEnt } = await admin
    .from('user_entitlements')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  // Never downgrade an active lifetime user
  if (existingEnt?.plan === 'lifetime' && existingEnt?.status === 'active') {
    return { ok: true, status: 'paid_already_lifetime', plan: 'lifetime', userId };
  }

  if (purchasedPlan === 'lifetime') {
    await admin.from('user_entitlements').upsert(
      {
        user_id: userId,
        plan: 'lifetime',
        status: 'active',
        current_period_end: null,
        polar_customer_id: params.polarCustomerId ?? existingEnt?.polar_customer_id ?? null,
        polar_subscription_id:
          params.polarSubscriptionId ?? existingEnt?.polar_subscription_id ?? null,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' }
    );
  } else {
    const baseMs =
      existingEnt?.current_period_end &&
      new Date(existingEnt.current_period_end).getTime() > Date.now()
        ? new Date(existingEnt.current_period_end).getTime()
        : Date.now();
    const nextEndIso = new Date(baseMs + 31 * 24 * 60 * 60 * 1000).toISOString();

    await admin.from('user_entitlements').upsert(
      {
        user_id: userId,
        plan: 'pro_monthly',
        status: 'active',
        current_period_end: nextEndIso,
        polar_customer_id: params.polarCustomerId ?? existingEnt?.polar_customer_id ?? null,
        polar_subscription_id:
          params.polarSubscriptionId ?? existingEnt?.polar_subscription_id ?? null,
        updated_at: nowIso,
      },
      { onConflict: 'user_id' }
    );
  }

  return { ok: true, status: 'paid', plan: purchasedPlan, userId };
}
