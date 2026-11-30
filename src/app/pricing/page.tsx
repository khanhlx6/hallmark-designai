import { Suspense } from 'react';
import { headers } from 'next/headers';
import { PricingClient } from '@/components/PricingClient';
import {
  getPolarConfig,
  getVietQrConfig,
  PLANS,
  resolveEffectiveEntitlement,
} from '@/lib/billing/plans';
import { getServerDictionary } from '@/lib/i18n/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Pricing: Game9K',
};

export default async function PricingPage() {
  const [{ t }, supabase, hdrs] = await Promise.all([
    getServerDictionary(),
    createServerSupabaseClient(),
    headers(),
  ]);

  const host = hdrs.get('x-forwarded-host') || hdrs.get('host') || 'game9k-theme.vercel.app';
  const proto = hdrs.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  const origin = `${proto}://${host}`;

  let isSignedIn = false;
  let entitlement = resolveEffectiveEntitlement(null);

  if (supabase) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        isSignedIn = true;
        const { data: entData } = await supabase
          .from('user_entitlements')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();
        entitlement = resolveEffectiveEntitlement(entData);
      }
    } catch {
      // Fallback to guest state
    }
  }

  const vq = getVietQrConfig();
  const polar = getPolarConfig();

  return (
    <main>
      <section className="page-head">
        <div className="guides guides--l" aria-hidden="true" />
        <div className="guides guides--r" aria-hidden="true" />
        <div className="wrap">
          <div className="eyebrow" style={{ marginBottom: 8 }}>
            {t.pricing.eyebrow}
          </div>
          <h1>{t.pricing.title}</h1>
          <p className="lead">{t.pricing.lead}</p>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 'var(--s-7)' }}>
        <Suspense fallback={<div className="surface" style={{ padding: 'var(--s-5)' }}>...</div>}>
          <PricingClient
            isSignedIn={isSignedIn}
            entitlement={entitlement}
            proMonthlyVnd={PLANS.pro_monthly.priceVnd}
            proMonthlyUsdCents={PLANS.pro_monthly.priceUsdCents}
            lifetimeVnd={PLANS.lifetime.priceVnd}
            lifetimeUsdCents={PLANS.lifetime.priceUsdCents}
            vietQrConfigured={vq.configured}
            polarConfigured={polar.configured}
            origin={origin}
          />
        </Suspense>
      </div>
    </main>
  );
}
