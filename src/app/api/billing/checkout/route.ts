import { NextResponse } from 'next/server';
import { generateOrderCode } from '@/lib/billing/api-keys';
import { buildCheckoutChannels, getOwnerBankDisplay } from '@/lib/billing/checkout-channels';
import {
  getPolarConfig,
  getVietQrConfig,
  OWNER_PAYMENT,
  PLANS,
  type BillingProvider,
  type PaidPlanId,
} from '@/lib/billing/plans';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();

  if (!supabase || !admin) {
    return NextResponse.json({ error: 'Billing database is not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in before starting checkout.', code: 'AUTH_REQUIRED' },
      { status: 401 }
    );
  }

  let body: { plan?: string; provider?: string } = {};
  try {
    body = (await request.json()) as { plan?: string; provider?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const plan: PaidPlanId = body.plan === 'lifetime' ? 'lifetime' : 'pro_monthly';
  const provider: BillingProvider = body.provider === 'polar' ? 'polar' : 'vietqr_sepay';
  const origin = new URL(request.url).origin;
  const orderCode = generateOrderCode();
  const expiresAt = new Date(Date.now() + 45 * 60 * 1000).toISOString();

  if (provider === 'vietqr_sepay') {
    const vq = getVietQrConfig();
    const amount = PLANS[plan].priceVnd;

    const { data: order, error: insertErr } = await admin
      .from('billing_orders')
      .insert({
        order_code: orderCode,
        user_id: user.id,
        user_email: user.email ?? null,
        plan,
        provider: 'vietqr_sepay',
        currency: 'VND',
        amount,
        status: 'pending',
        expires_at: expiresAt,
        metadata: {
          bank_code: vq.bankCode,
          account_number: vq.accountNumber,
          bank_branch: vq.branch,
          momo_phone: OWNER_PAYMENT.walletPhone,
          zalopay_phone: OWNER_PAYMENT.walletPhone,
        },
      })
      .select('order_code, plan, provider, currency, amount, status, expires_at')
      .single();

    if (insertErr || !order) {
      return NextResponse.json(
        { error: insertErr?.message || 'Could not create VietQR order.' },
        { status: 500 }
      );
    }

    const channels = await buildCheckoutChannels({ amount, orderCode, vq });

    return NextResponse.json({
      provider: 'vietqr_sepay',
      configured: vq.configured,
      webhookConfigured: vq.webhookConfigured,
      orderCode: order.order_code,
      plan: order.plan,
      currency: order.currency,
      amount: order.amount,
      expiresAt: order.expires_at,
      bank: getOwnerBankDisplay(vq),
      channels,
      qrUrl: channels[0]?.qrUrl ?? null,
    });
  }

  // Polar.sh Merchant-of-Record Checkout (Individual friendly, no company required)
  const polar = getPolarConfig();
  const productId =
    plan === 'lifetime'
      ? (process.env.POLAR_LIFETIME_PRODUCT_ID || '').trim()
      : (process.env.POLAR_PRO_MONTHLY_PRODUCT_ID || '').trim();
  const polarToken = (process.env.POLAR_ACCESS_TOKEN || '').trim();
  const usdCents = PLANS[plan].priceUsdCents;

  if (!polarToken || !productId) {
    return NextResponse.json(
      {
        provider: 'polar',
        configured: false,
        error:
          'Polar.sh product IDs are not configured yet. Add POLAR_ACCESS_TOKEN, POLAR_PRO_MONTHLY_PRODUCT_ID, and POLAR_LIFETIME_PRODUCT_ID in Vercel environment variables, or pay via VietQR.',
      },
      { status: 200 }
    );
  }

  const apiBase =
    polar.server === 'sandbox' ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh';

  const polarRes = await fetch(`${apiBase}/v1/checkouts/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${polarToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      products: [productId],
      customer_email: user.email || undefined,
      success_url: `${origin}/pricing?order=${encodeURIComponent(orderCode)}&status=success`,
      metadata: {
        order_code: orderCode,
        user_id: user.id,
        plan,
      },
    }),
  });

  const polarJson = (await polarRes.json().catch(() => ({}))) as {
    id?: string;
    url?: string;
    detail?: unknown;
  };

  if (!polarRes.ok || !polarJson.url) {
    return NextResponse.json(
      {
        error: 'Polar checkout creation failed. Check POLAR_ACCESS_TOKEN and product IDs.',
        detail: polarJson.detail ?? null,
      },
      { status: 502 }
    );
  }

  await admin.from('billing_orders').insert({
    order_code: orderCode,
    user_id: user.id,
    user_email: user.email ?? null,
    plan,
    provider: 'polar',
    currency: 'USD',
    amount: usdCents,
    status: 'pending',
    checkout_url: polarJson.url,
    expires_at: expiresAt,
    metadata: {
      polar_checkout_id: polarJson.id ?? null,
    },
  });

  return NextResponse.json({
    provider: 'polar',
    configured: true,
    orderCode,
    checkoutUrl: polarJson.url,
  });
}
