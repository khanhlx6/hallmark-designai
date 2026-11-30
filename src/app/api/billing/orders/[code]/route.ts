import { NextResponse } from 'next/server';
import { resolveEffectiveEntitlement } from '@/lib/billing/plans';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json({ error: 'Database service unavailable.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const normalized = code.trim().toUpperCase();
  const [orderRes, entRes] = await Promise.all([
    supabase
      .from('billing_orders')
      .select('order_code, plan, provider, currency, amount, status, paid_at, expires_at, created_at')
      .eq('order_code', normalized)
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase.from('user_entitlements').select('*').eq('user_id', user.id).maybeSingle(),
  ]);

  if (!orderRes.data) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  return NextResponse.json({
    order: orderRes.data,
    entitlement: resolveEffectiveEntitlement(entRes.data),
  });
}
