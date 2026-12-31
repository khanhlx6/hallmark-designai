'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useI18n } from './I18nProvider';
import type { CheckoutChannel } from '@/lib/billing/checkout-channels';
import {
  formatUsd,
  formatVnd,
  type BillingProvider,
  type EffectiveEntitlement,
  type PaidPlanId,
  type VndChannelId,
} from '@/lib/billing/plans';

interface PricingClientProps {
  isSignedIn: boolean;
  entitlement: EffectiveEntitlement;
  proMonthlyVnd: number;
  proMonthlyUsdCents: number;
  lifetimeVnd: number;
  lifetimeUsdCents: number;
  vietQrConfigured: boolean;
  polarConfigured: boolean;
  origin: string;
}

interface OwnerBankDisplay {
  bankCode: string;
  bankName: string;
  branch: string;
  accountNumber: string;
  accountName: string;
  holder: string;
  momoPhone: string;
  zalopayPhone: string;
}

interface VietQrCheckoutState {
  orderCode: string;
  plan: PaidPlanId;
  amount: number;
  configured: boolean;
  webhookConfigured: boolean;
  channels: CheckoutChannel[];
  bank: OwnerBankDisplay;
  status: 'pending' | 'paid';
}

export function PricingClient({
  isSignedIn,
  entitlement,
  proMonthlyVnd,
  proMonthlyUsdCents,
  lifetimeVnd,
  lifetimeUsdCents,
  vietQrConfigured,
  polarConfigured,
  origin,
}: PricingClientProps) {
  const { t } = useI18n();
  const p = t.pricing;
  const router = useRouter();
  const searchParams = useSearchParams();

  const [provider, setProvider] = useState<BillingProvider>('vietqr_sepay');
  const [loadingPlan, setLoadingPlan] = useState<PaidPlanId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [qrCheckout, setQrCheckout] = useState<VietQrCheckoutState | null>(null);
  const [activeChannel, setActiveChannel] = useState<VndChannelId>('techcombank');
  const [polarSetupNotice, setPolarSetupNotice] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const returnedOrder = searchParams.get('order');

  useEffect(() => {
    if (!returnedOrder || !isSignedIn) return;
    let cancelled = false;
    async function checkReturned() {
      try {
        const res = await fetch(`/api/billing/orders/${encodeURIComponent(returnedOrder!)}`);
        if (!res.ok) return;
        const json = (await res.json()) as {
          order?: { order_code: string; plan: PaidPlanId; amount: number; status: string };
          payment?: {
            bank: OwnerBankDisplay;
            channels: CheckoutChannel[];
            webhookConfigured: boolean;
          } | null;
        };
        if (!cancelled && json.order && json.payment) {
          setQrCheckout({
            orderCode: json.order.order_code,
            plan: json.order.plan,
            amount: json.order.amount,
            configured: true,
            webhookConfigured: json.payment.webhookConfigured,
            channels: json.payment.channels,
            bank: json.payment.bank,
            status: json.order.status === 'paid' ? 'paid' : 'pending',
          });
        }
      } catch {
        // Ignore
      }
    }
    void checkReturned();
    return () => {
      cancelled = true;
    };
  }, [returnedOrder, isSignedIn]);

  useEffect(() => {
    if (!qrCheckout || qrCheckout.status === 'paid') return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/billing/orders/${encodeURIComponent(qrCheckout.orderCode)}`);
        if (!res.ok) return;
        const json = (await res.json()) as { order?: { status?: string } };
        if (json.order?.status === 'paid') {
          setQrCheckout((prev) => (prev ? { ...prev, status: 'paid' } : null));
          router.refresh();
        }
      } catch {
        // Ignore transient network hiccups
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [qrCheckout, router]);

  function copyText(tag: string, text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedField(tag);
    setTimeout(() => setCopiedField((prev) => (prev === tag ? null : prev)), 1800);
  }

  async function startCheckout(plan: PaidPlanId) {
    if (!isSignedIn) {
      router.push('/login?next=/pricing');
      return;
    }

    setLoadingPlan(plan);
    setError(null);
    setPolarSetupNotice(false);

    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, provider }),
      });

      const json = (await res.json()) as {
        provider?: BillingProvider;
        configured?: boolean;
        webhookConfigured?: boolean;
        orderCode?: string;
        amount?: number;
        channels?: CheckoutChannel[];
        checkoutUrl?: string;
        bank?: OwnerBankDisplay;
        error?: string;
      };

      if (res.status === 401) {
        router.push('/login?next=/pricing');
        return;
      }

      if (provider === 'polar') {
        if (json.configured === false) {
          setPolarSetupNotice(true);
          return;
        }
        if (!res.ok || !json.checkoutUrl) {
          throw new Error(json.error || 'Could not start Polar checkout.');
        }
        window.location.href = json.checkoutUrl;
        return;
      }

      if (!res.ok || !json.orderCode) {
        throw new Error(json.error || 'Could not create VietQR order.');
      }

      const fallbackBank: OwnerBankDisplay = {
        bankCode: 'TCB',
        bankName: 'Techcombank',
        branch: 'Chi nhánh Hồ Chí Minh',
        accountNumber: '9907514020',
        accountName: 'LE XUAN KHANH',
        holder: 'Lê Xuân Khánh',
        momoPhone: '0907514020',
        zalopayPhone: '0907514020',
      };
      setActiveChannel('techcombank');
      setQrCheckout({
        orderCode: json.orderCode,
        plan,
        amount: json.amount || (plan === 'lifetime' ? lifetimeVnd : proMonthlyVnd),
        configured: Boolean(json.configured),
        webhookConfigured: Boolean(json.webhookConfigured),
        channels: json.channels || [],
        bank: json.bank || fallbackBank,
        status: 'pending',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setLoadingPlan(null);
    }
  }

  const isVnd = provider === 'vietqr_sepay';
  const focusedPlan: PaidPlanId = qrCheckout ? qrCheckout.plan : 'lifetime';
  const selectedChannel =
    qrCheckout?.channels.find((ch) => ch.id === activeChannel) ?? qrCheckout?.channels[0] ?? null;

  function channelLabel(id: VndChannelId): string {
    if (id === 'momo') return p.channelMomo;
    if (id === 'zalopay') return p.channelZalopay;
    return p.channelBank;
  }

  return (
    <div style={{ display: 'grid', gap: 'var(--s-6)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--s-3)' }}>
        <div className="seg" role="tablist" aria-label="Payment method">
          <button
            type="button"
            role="tab"
            aria-selected={isVnd}
            onClick={() => {
              setProvider('vietqr_sepay');
              setPolarSetupNotice(false);
            }}
            className="pill"
          >
            {p.payMethodVnd}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isVnd}
            onClick={() => setProvider('polar')}
            className="pill"
          >
            {p.payMethodUsd}
          </button>
        </div>

        <span className="meta-tag">
          {isVnd ? 'TCB VietQR · MoMo · ZaloPay' : 'Polar.sh · Merchant of Record'}
        </span>
      </div>

      {error && (
        <div className="surface" style={{ padding: 'var(--s-4)', color: 'var(--fail)', fontSize: 'var(--text-small)' }}>
          {error}
        </div>
      )}

      {qrCheckout && (
        <section
          className="surface"
          style={{
            padding: 'var(--s-5)',
            display: 'grid',
            gap: 'var(--s-4)',
            boxShadow: 'inset 0 0 0 2px var(--ink), var(--shadow-2)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 'var(--text-h3)' }}>
              {qrCheckout.status === 'paid' ? p.qrPaidTitle : p.qrModalTitle}
            </h2>
            <button
              type="button"
              onClick={() => setQrCheckout(null)}
              className="btn btn--line btn--sm"
            >
              {p.closeBtn}
            </button>
          </div>

          {qrCheckout.status === 'paid' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <span className="meta-tag meta-tag--pass">#{qrCheckout.orderCode}</span>
              <Link href="/dashboard" className="btn">
                {p.qrGoDashboard}
              </Link>
            </div>
          ) : qrCheckout.configured && selectedChannel?.qrUrl ? (
            <div style={{ display: 'grid', gap: 'var(--s-4)' }}>
              <div className="seg" role="tablist" aria-label="VND payment channel">
                {qrCheckout.channels.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedChannel.id === ch.id}
                    onClick={() => setActiveChannel(ch.id)}
                    className="pill"
                  >
                    {channelLabel(ch.id)}
                  </button>
                ))}
              </div>

              <div className="auto-grid-md" style={{ alignItems: 'center' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: 'var(--s-4)',
                    background: 'var(--paper)',
                    borderRadius: 'var(--r-in)',
                    border: '1px solid var(--line)',
                  }}
                >
                  <img
                    src={selectedChannel.qrUrl}
                    alt={`${channelLabel(selectedChannel.id)} ${qrCheckout.orderCode}`}
                    style={{ width: '100%', maxWidth: 260, height: 'auto', borderRadius: 8 }}
                  />
                </div>

                <div style={{ display: 'grid', gap: 'var(--s-3)' }}>
                  <div style={{ display: 'grid', gap: 8, fontSize: 'var(--text-small)' }}>
                    {selectedChannel.id === 'techcombank' ? (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                          <span style={{ color: 'var(--muted)' }}>{p.bankLabel}</span>
                          <strong className="mono">{qrCheckout.bank.bankName} ({qrCheckout.bank.bankCode})</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                          <span style={{ color: 'var(--muted)' }}>{p.branchLabel}</span>
                          <strong>{qrCheckout.bank.branch}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                          <span style={{ color: 'var(--muted)' }}>{p.accountNoLabel}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong className="mono">{qrCheckout.bank.accountNumber}</strong>
                            <button
                              type="button"
                              className="btn btn--line btn--sm"
                              onClick={() => copyText('acc', qrCheckout.bank.accountNumber)}
                            >
                              {copiedField === 'acc' ? t.apiKeys.copiedBtn : t.apiKeys.copyBtn}
                            </button>
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                          <span style={{ color: 'var(--muted)' }}>{p.accountNameLabel}</span>
                          <strong>{qrCheckout.bank.holder}</strong>
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                          <span style={{ color: 'var(--muted)' }}>{p.bankLabel}</span>
                          <strong>{channelLabel(selectedChannel.id)}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                          <span style={{ color: 'var(--muted)' }}>{p.phoneLabel}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong className="mono">{selectedChannel.phone}</strong>
                            <button
                              type="button"
                              className="btn btn--line btn--sm"
                              onClick={() => copyText('phone', selectedChannel.phone || '')}
                            >
                              {copiedField === 'phone' ? t.apiKeys.copiedBtn : t.apiKeys.copyBtn}
                            </button>
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                          <span style={{ color: 'var(--muted)' }}>{p.accountNameLabel}</span>
                          <strong>{selectedChannel.holder}</strong>
                        </div>
                      </>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                      <span style={{ color: 'var(--muted)' }}>{p.amountLabel}</span>
                      <strong className="mono num">{formatVnd(qrCheckout.amount)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: 'var(--muted)' }}>{p.memoLabel}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <code
                          className="mono"
                          style={{
                            padding: '4px 8px',
                            borderRadius: 'var(--r-in)',
                            background: 'var(--paper-2)',
                            fontWeight: 500,
                          }}
                        >
                          {qrCheckout.orderCode}
                        </code>
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={() => copyText('memo', qrCheckout.orderCode)}
                        >
                          {copiedField === 'memo' ? t.apiKeys.copiedBtn : t.apiKeys.copyBtn}
                        </button>
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: 'var(--text-micro)', color: 'var(--ink-2)' }}>
                    {selectedChannel.id === 'techcombank'
                      ? p.memoHint
                      : selectedChannel.nativeWalletQr
                      ? p.walletNativeQrHint
                      : p.walletQrHint}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <span className="meta-tag">
                      {selectedChannel.autoActivate ? p.autoActivateTag : p.manualConfirmTag}
                    </span>
                    {selectedChannel.autoActivate && <span className="meta-tag">{p.qrWaiting}</span>}
                  </div>
                  {selectedChannel.autoActivate && !qrCheckout.webhookConfigured && (
                    <p style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                      {p.webhookPendingHint}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 'var(--s-3)' }}>
              <p style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>
                <strong>{p.setupHintTitle}</strong>
              </p>
              <pre className="mcp-pre">{`# Personal accounts of Lê Xuân Khánh (no company registration needed)
TECHCOMBANK (TCB) · Chi nhánh Hồ Chí Minh · 9907514020 · LE XUAN KHANH
MOMO · 0907514020 · LE XUAN KHANH
ZALOPAY · 0907514020 · LE XUAN KHANH

# Personal VietQR + SePay (sepay.vn)
SEPAY_BANK_CODE=TCB
SEPAY_ACCOUNT_NUMBER=9907514020
SEPAY_ACCOUNT_NAME=LE XUAN KHANH
SEPAY_WEBHOOK_SECRET=your_random_secret

# Optional: paste official "Nhận tiền" QR payload from MoMo / ZaloPay apps
MOMO_QR_PAYLOAD=
ZALOPAY_QR_PAYLOAD=

# SePay Webhook URL (set Auth Type = API Key):
${origin}/api/billing/webhook/sepay`}</pre>
            </div>
          )}
        </section>
      )}

      {polarSetupNotice && (
        <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h3 style={{ fontSize: 'var(--text-h3)' }}>{p.setupHintTitle}</h3>
            <button type="button" onClick={() => setPolarSetupNotice(false)} className="btn btn--line btn--sm">
              {p.closeBtn}
            </button>
          </div>
          <pre className="mcp-pre">{`# Polar.sh Merchant of Record (polar.sh - individual passport/ID, no company required)
POLAR_ACCESS_TOKEN=polar_oat_...
POLAR_PRO_MONTHLY_PRODUCT_ID=prod_...
POLAR_LIFETIME_PRODUCT_ID=prod_...
POLAR_WEBHOOK_SECRET=whsec_...

# Polar Webhook URL (events: order.paid, checkout.updated, subscription.active, subscription.revoked):
${origin}/api/billing/webhook/polar`}</pre>
        </section>
      )}

      <div className="grid-3">
        {/* 1. Free Starter */}
        <article className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)', alignContent: 'space-between' }}>
          <div style={{ display: 'grid', gap: 'var(--s-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h2>{p.freeTitle}</h2>
              {entitlement.plan === 'free' && isSignedIn && (
                <span className="meta-tag">{p.activeBadge}</span>
              )}
            </div>
            <div>
              <div
                className="num"
                style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', lineHeight: 1 }}
              >
                {isVnd ? p.freePriceVnd : p.freePriceUsd}
              </div>
              <p style={{ marginTop: 8, fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                {p.freeSub}
              </p>
            </div>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>
              <li>{p.freeFeat1}</li>
              <li>{p.freeFeat2}</li>
              <li>{p.freeFeat3}</li>
              <li>{p.freeFeat4}</li>
            </ul>
          </div>

          <Link href={isSignedIn ? '/dashboard' : '/login?next=/dashboard'} className="btn btn--line">
            {p.freeCta}
          </Link>
        </article>

        {/* 2. Pro Monthly */}
        <article
          className="surface"
          style={{
            padding: 'var(--s-5)',
            display: 'grid',
            gap: 'var(--s-4)',
            alignContent: 'space-between',
            ...(focusedPlan === 'pro_monthly'
              ? { boxShadow: 'inset 0 0 0 2px var(--ink), var(--shadow-2)' }
              : {}),
          }}
        >
          <div style={{ display: 'grid', gap: 'var(--s-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2>{p.proTitle}</h2>
              {entitlement.plan === 'pro_monthly' ? (
                <span className="meta-tag meta-tag--pass">{p.activeBadge}</span>
              ) : focusedPlan === 'pro_monthly' ? (
                <span className="meta-tag meta-tag--pass">{p.selectedBadge}</span>
              ) : null}
            </div>
            <div>
              <div
                className="num"
                style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', lineHeight: 1 }}
              >
                {isVnd ? formatVnd(proMonthlyVnd) : formatUsd(proMonthlyUsdCents)}
              </div>
              <p style={{ marginTop: 8, fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                {isVnd ? p.proSubVnd : p.proSubUsd}
              </p>
            </div>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>
              <li>{p.proFeat1}</li>
              <li>{p.proFeat2}</li>
              <li>{p.proFeat3}</li>
              <li>{p.proFeat4}</li>
            </ul>
          </div>

          <button
            type="button"
            disabled={loadingPlan !== null || entitlement.plan === 'lifetime'}
            onClick={() => void startCheckout('pro_monthly')}
            className={focusedPlan === 'pro_monthly' ? 'btn' : 'btn btn--line'}
          >
            {loadingPlan === 'pro_monthly'
              ? '...'
              : isVnd
              ? p.proCtaVnd
              : p.proCtaUsd}
          </button>
        </article>

        {/* 3. Lifetime All-Access */}
        <article
          className="surface"
          style={{
            padding: 'var(--s-5)',
            display: 'grid',
            gap: 'var(--s-4)',
            alignContent: 'space-between',
            ...(focusedPlan === 'lifetime'
              ? { boxShadow: 'inset 0 0 0 2px var(--ink), var(--shadow-2)' }
              : {}),
          }}
        >
          <div style={{ display: 'grid', gap: 'var(--s-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2>{p.lifeTitle}</h2>
              <span className={focusedPlan === 'lifetime' ? 'meta-tag meta-tag--pass' : 'meta-tag'}>
                {entitlement.plan === 'lifetime' ? p.activeBadge : p.lifeBadge}
              </span>
            </div>
            <div>
              <div
                className="num"
                style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', lineHeight: 1 }}
              >
                {isVnd ? formatVnd(lifetimeVnd) : formatUsd(lifetimeUsdCents)}
              </div>
              <p style={{ marginTop: 8, fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                {isVnd ? p.lifeSubVnd : p.lifeSubUsd}
              </p>
            </div>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>
              <li>{p.lifeFeat1}</li>
              <li>{p.lifeFeat2}</li>
              <li>{p.lifeFeat3}</li>
              <li>{p.lifeFeat4}</li>
            </ul>
          </div>

          <button
            type="button"
            disabled={loadingPlan !== null || entitlement.plan === 'lifetime'}
            onClick={() => void startCheckout('lifetime')}
            className={focusedPlan === 'lifetime' ? 'btn' : 'btn btn--line'}
          >
            {entitlement.plan === 'lifetime'
              ? p.activeBadge
              : loadingPlan === 'lifetime'
              ? '...'
              : isVnd
              ? p.lifeCtaVnd
              : p.lifeCtaUsd}
          </button>
        </article>
      </div>

      {(!vietQrConfigured || !polarConfigured) && (
        <p style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
          {vietQrConfigured ? 'VietQR: Ready' : 'VietQR: Pending bank env'} ·{' '}
          {polarConfigured ? 'Polar.sh: Ready' : 'Polar.sh: Pending product env'}
        </p>
      )}
    </div>
  );
}
