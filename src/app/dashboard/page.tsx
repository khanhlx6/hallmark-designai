import Link from 'next/link';
import { headers } from 'next/headers';
import { ApiKeysPanel, type ApiKeyItem, type BillingOrderItem } from '@/components/ApiKeysPanel';
import { DeleteItemButton } from '@/components/DeleteItemButton';
import { resolveEffectiveEntitlement } from '@/lib/billing/plans';
import { getServerDictionary } from '@/lib/i18n/server';
import { listLocalPages } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Saved: Game9K',
};

export default async function DashboardPage() {
  const [{ t }, supabase, hdrs] = await Promise.all([
    getServerDictionary(),
    createServerSupabaseClient(),
    headers(),
  ]);
  const d = t.dashboard;
  const host = hdrs.get('x-forwarded-host') || hdrs.get('host') || 'game9k-theme.vercel.app';
  const proto = hdrs.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  const origin = `${proto}://${host}`;

  let userEmail: string | null = null;
  let userId: string | null = null;
  let entitlement = resolveEffectiveEntitlement(null);
  let usageToday = 0;
  let apiKeys: ApiKeyItem[] = [];
  let billingOrders: BillingOrderItem[] = [];

  let myPages: Array<{
    id: string;
    title: string;
    theme_name: string;
    theme_slug: string;
    job: string;
    lint_summary: { score?: number } | null;
    created_at: string;
  }> = [];

  let myAudits: Array<{
    id: string;
    source_label: string;
    score: number;
    summary: { fails?: number; reflex?: number } | null;
    created_at: string;
  }> = [];

  let bookmarks: string[] = [];

  let publicPages: Array<{
    id: string;
    title: string;
    theme_name: string;
    job: string;
    lint_summary: { score?: number } | null;
    created_at: string;
  }> = [];

  if (supabase) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userEmail = user?.email ?? null;
      userId = user?.id ?? null;

      if (userId) {
        const today = new Date().toISOString().slice(0, 10);
        const [pRes, aRes, bRes, entRes, keysRes, usageRes, ordRes] = await Promise.all([
          supabase
            .from('generated_pages')
            .select('id, title, theme_name, theme_slug, job, lint_summary, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(20),
          supabase
            .from('slop_audits')
            .select('id, source_label, score, summary, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(20),
          supabase
            .from('theme_bookmarks')
            .select('theme_slug')
            .eq('user_id', userId),
          supabase.from('user_entitlements').select('*').eq('user_id', userId).maybeSingle(),
          supabase
            .from('api_keys')
            .select('id, name, key_prefix, total_requests, last_used_at, created_at')
            .eq('user_id', userId)
            .is('revoked_at', null)
            .order('created_at', { ascending: false }),
          supabase
            .from('api_usage_daily')
            .select('request_count')
            .eq('user_id', userId)
            .eq('usage_date', today)
            .maybeSingle(),
          supabase
            .from('billing_orders')
            .select('id, order_code, plan, provider, currency, amount, status, paid_at, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(8),
        ]);

        myPages = pRes.data || [];
        myAudits = aRes.data || [];
        bookmarks = (bRes.data || []).map((b) => b.theme_slug);
        entitlement = resolveEffectiveEntitlement(entRes.data);
        apiKeys = (keysRes.data as ApiKeyItem[] | null) || [];
        usageToday = Number(usageRes.data?.request_count || 0);
        billingOrders = (ordRes.data as BillingOrderItem[] | null) || [];
      }

      const { data: pubData } = await supabase
        .from('generated_pages')
        .select('id, title, theme_name, job, lint_summary, created_at')
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(8);

      publicPages = pubData || [];
    } catch {
      // Fallback below
    }
  }

  if (publicPages.length === 0) {
    publicPages = listLocalPages(8);
  }

  return (
    <main>
      <section className="page-head">
        <div className="guides guides--l" aria-hidden="true" />
        <div className="guides guides--r" aria-hidden="true" />
        <div
          className="wrap"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 'var(--s-4)',
          }}
        >
          <div>
            <h1>{userEmail ? d.titleAuthed : d.titleGuest}</h1>
            <p className="lead">
              {userEmail
                ? `${d.leadAuthedPrefix} ${userEmail}. ${d.leadAuthedSuffix}`
                : d.leadGuest}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap' }}>
            <Link href="/pricing" className="btn btn--line">
              {t.nav.pricing}
            </Link>
            {!userEmail && (
              <Link href="/login?next=/dashboard" className="btn btn--line">
                {d.signIn}
              </Link>
            )}
            <Link href="/studio?tab=generate" className="btn">
              {d.composePage}
            </Link>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ display: 'grid', gap: 'var(--s-7)', paddingBottom: 'var(--s-7)' }}>
        {userId && (
          <>
            <ApiKeysPanel
              initialEntitlement={entitlement}
              initialUsageToday={usageToday}
              initialKeys={apiKeys}
              initialOrders={billingOrders}
              origin={origin}
            />

            <section style={{ display: 'grid', gap: 'var(--s-3)' }}>
              <h2>
                {d.savedThemes} ({bookmarks.length})
              </h2>
              {bookmarks.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: 'var(--text-small)' }}>
                  {d.noSavedThemesPrefix}{' '}
                  <Link href="/gallery" style={{ textDecoration: 'underline' }}>
                    {d.allFiftyLink}
                  </Link>
                  .
                </p>
              ) : (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {bookmarks.map((slug) => (
                    <Link key={slug} href={`/gallery/${slug}`} className="btn btn--line btn--sm">
                      {slug}
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section style={{ display: 'grid', gap: 'var(--s-3)' }}>
              <h2>
                {d.yourPages} ({myPages.length})
              </h2>
              {myPages.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: 'var(--text-small)' }}>
                  {d.noPagesPrefix}{' '}
                  <Link href="/studio?tab=generate" style={{ textDecoration: 'underline' }}>
                    Studio
                  </Link>
                  .
                </p>
              ) : (
                <div className="grid-3">
                  {myPages.map((pg) => (
                    <article key={pg.id} className="surface" style={{ padding: 'var(--s-4)', display: 'grid', gap: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span className="meta-tag">{pg.theme_name}</span>
                        {typeof pg.lint_summary?.score === 'number' && (
                          <span className="meta-tag num">{pg.lint_summary.score}/100</span>
                        )}
                      </div>
                      <h3>{pg.title}</h3>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                        <Link href={`/share/page/${pg.id}`} className="btn btn--line btn--sm">
                          {d.openPage}
                        </Link>
                        <DeleteItemButton kind="page" id={pg.id} />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section style={{ display: 'grid', gap: 'var(--s-3)' }}>
              <h2>
                {d.lintReports} ({myAudits.length})
              </h2>
              {myAudits.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: 'var(--text-small)' }}>
                  {d.noReportsPrefix}{' '}
                  <Link href="/studio?tab=audit" style={{ textDecoration: 'underline' }}>
                    {t.nav.lint}
                  </Link>
                  .
                </p>
              ) : (
                <div className="grid-3">
                  {myAudits.map((au) => (
                    <article key={au.id} className="surface" style={{ padding: 'var(--s-4)', display: 'grid', gap: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span className="meta-tag">sloplint</span>
                        <span className={`meta-tag num ${au.score >= 85 ? 'meta-tag--pass' : 'meta-tag--warn'}`}>
                          {au.score}/100
                        </span>
                      </div>
                      <h3 style={{ fontSize: '1.05rem', wordBreak: 'break-all' }}>{au.source_label}</h3>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Link href={`/share/audit/${au.id}`} className="btn btn--line btn--sm">
                          {d.viewReport}
                        </Link>
                        <DeleteItemButton kind="audit" id={au.id} />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <section style={{ display: 'grid', gap: 'var(--s-3)' }}>
          <h2>{d.recentlyComposed}</h2>
          {publicPages.length === 0 ? (
            <div className="surface" style={{ padding: 'var(--s-5)', color: 'var(--muted)', fontSize: 'var(--text-small)' }}>
              {d.noPublicPrefix}{' '}
              <Link href="/studio?tab=generate" style={{ color: 'var(--ink)', textDecoration: 'underline' }}>
                Studio
              </Link>
              .
            </div>
          ) : (
            <div className="grid-3">
              {publicPages.map((pg) => (
                <Link
                  key={pg.id}
                  href={`/share/page/${pg.id}`}
                  className="surface"
                  style={{ padding: 'var(--s-4)', display: 'grid', gap: 12 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="meta-tag">{pg.theme_name}</span>
                    {typeof pg.lint_summary?.score === 'number' && (
                      <span className="meta-tag num">{pg.lint_summary.score}/100</span>
                    )}
                  </div>
                  <h3>{pg.title}</h3>
                  <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                    job: {pg.job}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
