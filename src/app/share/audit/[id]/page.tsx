import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DownloadAuditJsonButton } from '@/components/DownloadAuditJsonButton';
import { getServerDictionary } from '@/lib/i18n/server';
import { getLocalAuditById } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { SlopFinding } from '@/lib/hallmark/engine';

export const dynamic = 'force-dynamic';

export default async function SharedAuditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ t }, supabase] = await Promise.all([
    getServerDictionary(),
    createServerSupabaseClient(),
  ]);

  let audit: {
    id: string;
    source_type?: string | null;
    source_label: string;
    genre?: string | null;
    scope: string;
    score: number;
    summary: unknown;
    findings: unknown;
    created_at?: string | null;
  } | null = null;

  try {
    if (supabase) {
      const { data } = await supabase
        .from('slop_audits')
        .select('*')
        .eq('id', id)
        .single();
      audit = data ?? null;
    }
  } catch {
    // Fallback below
  }

  if (!audit) {
    audit = getLocalAuditById(id);
  }
  if (!audit) notFound();

  const summary = (audit.summary || {}) as {
    fails?: number;
    reflex?: number;
    warns?: number;
  };
  const findings = (audit.findings || []) as SlopFinding[];

  return (
    <main>
      <section className="page-head">
        <div className="guides guides--l" aria-hidden="true" />
        <div className="guides guides--r" aria-hidden="true" />
        <div
          className="wrap"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 'var(--s-4)',
          }}
        >
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              <span className="meta-tag">
                {t.share.scope}: {audit.scope}
              </span>
              <span className={`meta-tag num ${(summary.fails ?? 0) === 0 ? 'meta-tag--pass' : 'meta-tag--fail'}`}>
                {t.studio.floorFail}: {summary.fails ?? 0}
              </span>
              <span className="meta-tag num">
                {t.studio.reflexTells}: {summary.reflex ?? 0}
              </span>
              <span className="meta-tag num">
                {t.studio.warnings}: {summary.warns ?? 0}
              </span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.8rem)', wordBreak: 'break-all' }}>
              {audit.source_label}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--s-3)' }}>
            <div style={{ textAlign: 'right', marginRight: 'var(--s-1)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{t.studio.score}</div>
              <div
                className="num"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '2.6rem',
                  lineHeight: 0.95,
                  letterSpacing: '-0.03em',
                }}
              >
                {audit.score}
                <span style={{ fontSize: '1.1rem', color: 'var(--muted)' }}>/100</span>
              </div>
            </div>
            <DownloadAuditJsonButton
              audit={{
                id: audit.id,
                sourceLabel: audit.source_label,
                sourceType: audit.source_type ?? null,
                scope: audit.scope,
                genre: audit.genre ?? null,
                score: audit.score,
                summary,
                findings,
                createdAt: audit.created_at ?? null,
              }}
              label={t.share.downloadJson}
            />
            <Link href="/studio?tab=audit" className="btn">
              {t.share.runAnother}
            </Link>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 'var(--s-7)' }}>
        <section className="surface" style={{ padding: 'var(--s-5)' }}>
          {findings.length === 0 ? (
            <p style={{ color: 'var(--pass)', fontSize: 'var(--text-small)' }}>{t.studio.zeroFindings}</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-small)' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--line-2)', textAlign: 'left', color: 'var(--muted)' }}>
                    <th style={{ padding: '8px 8px', fontWeight: 500 }}>{t.studio.colGate}</th>
                    <th style={{ padding: '8px 8px', fontWeight: 500 }}>{t.studio.colGrade}</th>
                    <th style={{ padding: '8px 8px', fontWeight: 500 }}>{t.studio.colLine}</th>
                    <th style={{ padding: '8px 8px', fontWeight: 500 }}>{t.studio.colEvidence}</th>
                    <th style={{ padding: '8px 8px', fontWeight: 500 }}>{t.studio.colFix}</th>
                  </tr>
                </thead>
                <tbody>
                  {findings.map((f, idx) => (
                    <tr key={`${f.gate}-${f.line}-${idx}`} style={{ borderBottom: '1px solid var(--line)' }}>
                      <td className="mono num" style={{ padding: '12px 8px', fontSize: '0.78rem' }}>
                        #{f.gate}
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <span
                          className={`meta-tag ${
                            f.grade === 'FAIL'
                              ? 'meta-tag--fail'
                              : f.grade === 'REFLEX'
                              ? 'meta-tag--warn'
                              : ''
                          }`}
                        >
                          {f.grade}
                        </span>
                      </td>
                      <td className="mono num" style={{ padding: '12px 8px', fontSize: '0.78rem', color: 'var(--muted)' }}>
                        L{f.line}
                      </td>
                      <td style={{ padding: '12px 8px' }}>{f.evidence}</td>
                      <td style={{ padding: '12px 8px', color: 'var(--ink-2)' }}>{f.fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
