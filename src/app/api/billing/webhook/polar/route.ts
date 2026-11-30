import { createHmac } from 'node:crypto';
import { NextResponse } from 'next/server';
import { fulfillBillingOrder, safeCompareSecret } from '@/lib/billing/api-keys';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

function verifyStandardWebhookSignature(params: {
  rawBody: string;
  webhookId: string;
  webhookTimestamp: string;
  webhookSignature: string;
  secret: string;
}): boolean {
  const ts = Number(params.webhookTimestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 300) {
    return false;
  }

  const cleanSecret = params.secret.startsWith('whsec_')
    ? Buffer.from(params.secret.slice(6), 'base64')
    : Buffer.from(params.secret, 'utf8');

  const signedContent = `${params.webhookId}.${params.webhookTimestamp}.${params.rawBody}`;
  const expectedBase64 = createHmac('sha256', cleanSecret).update(signedContent).digest('base64');

  const candidates = params.webhookSignature
    .split(' ')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => (part.startsWith('v1,') ? part.slice(3) : part));

  return candidates.some((sig) => safeCompareSecret(expectedBase64, sig));
}

export async function POST(request: Request) {
  const secret = (process.env.POLAR_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    return NextResponse.json(
      { error: 'POLAR_WEBHOOK_SECRET is not configured on server.' },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const webhookId = request.headers.get('webhook-id') || '';
  const webhookTimestamp = request.headers.get('webhook-timestamp') || '';
  const webhookSignature = request.headers.get('webhook-signature') || '';

  if (
    !webhookId ||
    !webhookTimestamp ||
    !webhookSignature ||
    !verifyStandardWebhookSignature({
      rawBody,
      webhookId,
      webhookTimestamp,
      webhookSignature,
      secret,
    })
  ) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }

  let event: {
    type?: string;
    data?: Record<string, unknown>;
  };
  try {
    event = JSON.parse(rawBody) as { type?: string; data?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ error: 'Malformed JSON.' }, { status: 400 });
  }

  const eventType = String(event.type || '');
  const data = (event.data || {}) as Record<string, unknown>;
  const metadata = ((data.metadata as Record<string, unknown>) || {}) as Record<string, unknown>;
  const orderCode = typeof metadata.order_code === 'string' ? metadata.order_code : null;
  const userIdFromMeta = typeof metadata.user_id === 'string' ? metadata.user_id : null;
  const polarId = String(data.id || webhookId);
  const customerId = typeof data.customer_id === 'string' ? data.customer_id : null;
  const subscriptionId =
    typeof data.subscription_id === 'string'
      ? data.subscription_id
      : eventType.startsWith('subscription.') && typeof data.id === 'string'
      ? data.id
      : null;

  if (
    (eventType === 'order.paid' ||
      (eventType === 'checkout.updated' && data.status === 'succeeded')) &&
    orderCode
  ) {
    const res = await fulfillBillingOrder({
      orderCode,
      providerTxId: `polar_${polarId}`,
      polarCustomerId: customerId,
      polarSubscriptionId: subscriptionId,
      rawMetadata: { polar_event: eventType },
    });
    return NextResponse.json({ received: true, ...res });
  }

  const admin = createAdminSupabaseClient();
  if (admin && eventType === 'subscription.active' && userIdFromMeta) {
    const periodEnd =
      typeof data.current_period_end === 'string'
        ? data.current_period_end
        : new Date(Date.now() + 31 * 24 * 60 * 60 * 1000).toISOString();

    await admin.from('user_entitlements').upsert(
      {
        user_id: userIdFromMeta,
        plan: 'pro_monthly',
        status: 'active',
        current_period_end: periodEnd,
        polar_customer_id: customerId,
        polar_subscription_id: subscriptionId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  }

  if (admin && (eventType === 'subscription.revoked' || eventType === 'subscription.canceled')) {
    const subId = typeof data.id === 'string' ? data.id : null;
    if (subId) {
      await admin
        .from('user_entitlements')
        .update({
          status: eventType === 'subscription.revoked' ? 'expired' : 'canceled',
          updated_at: new Date().toISOString(),
        })
        .eq('polar_subscription_id', subId)
        .neq('plan', 'lifetime');
    }
  }

  return NextResponse.json({ received: true });
}
