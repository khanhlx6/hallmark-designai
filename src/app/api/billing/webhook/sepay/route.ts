import { NextResponse } from 'next/server';
import { fulfillBillingOrder, safeCompareSecret } from '@/lib/billing/api-keys';

export const runtime = 'nodejs';

interface SePayWebhookPayload {
  id?: number | string;
  gateway?: string;
  transactionDate?: string;
  accountNumber?: string;
  code?: string | null;
  content?: string | null;
  transferType?: 'in' | 'out' | string;
  transferAmount?: number;
  accumulated?: number;
  subAccount?: string | null;
  referenceCode?: string | null;
  description?: string | null;
}

function extractOrderCodeFromText(...parts: Array<string | null | undefined>): string | null {
  for (const part of parts) {
    if (!part) continue;
    const match = /\b(G9K[A-Z0-9]{6,10})\b/i.exec(part);
    if (match && match[1]) {
      return match[1].toUpperCase();
    }
  }
  return null;
}

export async function POST(request: Request) {
  const expectedSecret = (process.env.SEPAY_WEBHOOK_SECRET || '').trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { success: false, message: 'SEPAY_WEBHOOK_SECRET is not configured on server.' },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization') || '';
  const apiKeyMatch = /^Apikey\s+(.+)$/i.exec(authHeader.trim()) || /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const providedSecret = apiKeyMatch ? apiKeyMatch[1].trim() : '';

  if (!providedSecret || !safeCompareSecret(expectedSecret, providedSecret)) {
    return NextResponse.json({ success: false, message: 'Invalid webhook secret.' }, { status: 401 });
  }

  let payload: SePayWebhookPayload;
  try {
    payload = (await request.json()) as SePayWebhookPayload;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (payload.transferType && payload.transferType !== 'in') {
    return NextResponse.json({ success: true, ignored: 'not_incoming_transfer' });
  }

  const orderCode = extractOrderCodeFromText(payload.code, payload.content, payload.description);
  if (!orderCode) {
    return NextResponse.json({ success: true, ignored: 'no_order_code_matched' });
  }

  const paidAmount = Number(payload.transferAmount || 0);
  const providerTxId = `sepay_${String(payload.id || payload.referenceCode || Date.now())}`;

  const result = await fulfillBillingOrder({
    orderCode,
    providerTxId,
    paidAmount,
    rawMetadata: {
      sepay_gateway: payload.gateway ?? null,
      sepay_reference: payload.referenceCode ?? null,
      sepay_date: payload.transactionDate ?? null,
    },
  });

  return NextResponse.json({
    success: true,
    orderCode,
    ...result,
  });
}
