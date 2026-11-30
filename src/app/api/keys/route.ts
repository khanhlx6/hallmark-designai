import { NextResponse } from 'next/server';
import { generateRawApiKey } from '@/lib/billing/api-keys';
import { resolveEffectiveEntitlement } from '@/lib/billing/plans';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Authentication service is not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  }

  const today = new Date().toISOString().slice(0, 10);

  const [entRes, keysRes, usageRes, ordersRes] = await Promise.all([
    supabase.from('user_entitlements').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('api_keys')
      .select('id, name, key_prefix, total_requests, last_used_at, revoked_at, created_at')
      .eq('user_id', user.id)
      .is('revoked_at', null)
      .order('created_at', { ascending: false }),
    supabase
      .from('api_usage_daily')
      .select('request_count, mcp_calls, studio_calls')
      .eq('user_id', user.id)
      .eq('usage_date', today)
      .maybeSingle(),
    supabase
      .from('billing_orders')
      .select('id, order_code, plan, provider, currency, amount, status, paid_at, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  const entitlement = resolveEffectiveEntitlement(entRes.data);

  return NextResponse.json({
    entitlement,
    usageToday: {
      used: Number(usageRes.data?.request_count || 0),
      mcpCalls: Number(usageRes.data?.mcp_calls || 0),
      studioCalls: Number(usageRes.data?.studio_calls || 0),
      limit: entitlement.dailyLimit,
    },
    keys: keysRes.data || [],
    orders: ordersRes.data || [],
  });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();
  if (!supabase || !admin) {
    return NextResponse.json({ error: 'Database service is not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Please sign in to create an API key.' }, { status: 401 });
  }

  let body: { name?: string } = {};
  try {
    body = (await request.json()) as { name?: string };
  } catch {
    body = {};
  }

  const cleanName = (body.name || 'Default MCP Key').trim().slice(0, 64) || 'Default MCP Key';

  const [entRes, activeCountRes] = await Promise.all([
    admin.from('user_entitlements').select('*').eq('user_id', user.id).maybeSingle(),
    admin
      .from('api_keys')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .is('revoked_at', null),
  ]);

  const entitlement = resolveEffectiveEntitlement(entRes.data);
  const activeCount = activeCountRes.count ?? 0;

  if (activeCount >= entitlement.maxActiveKeys) {
    return NextResponse.json(
      {
        error: `Your ${entitlement.plan} plan allows up to ${entitlement.maxActiveKeys} active API keys. Revoke an unused key or upgrade your plan.`,
      },
      { status: 403 }
    );
  }

  // Ensure user_entitlements row exists so dashboard always has a canonical record
  if (!entRes.data) {
    await admin
      .from('user_entitlements')
      .upsert({ user_id: user.id, plan: 'free', status: 'active' }, { onConflict: 'user_id' });
  }

  const { rawKey, keyPrefix, keyHash } = generateRawApiKey();

  const { data: inserted, error: insertErr } = await admin
    .from('api_keys')
    .insert({
      user_id: user.id,
      name: cleanName,
      key_prefix: keyPrefix,
      key_hash: keyHash,
    })
    .select('id, name, key_prefix, total_requests, last_used_at, created_at')
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json(
      { error: insertErr?.message || 'Could not create API key.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    key: inserted,
    rawKey,
  });
}
