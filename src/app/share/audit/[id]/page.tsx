import Link from 'next/link';
import { notFound } from 'next/navigation';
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
  let audit: {
    id: string;
    source_label: string;
    scope: string;
    score: number;
    summary: unknown;
    findings: unknown;
  } | null = null;

  try {
    const supabase = await createServerSupabaseClient();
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
    <main className="wrap" style={{ paddingBlock: 'clamp(28px, 4vw, 48px)', display: 'grid', gap: 22 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'end',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
            <span className="badge">Anti-Slop Report</span>
            <span className="badge">Scope: {audit.scope}</span>
            <span className={`badge num ${(summary.fails ?? 0) === 0 ? 'badge--pass' : 'badge--fail'}`}>
              Floor FAIL: {summary.fails ?? 0}
            </span>
            <span className="badge num">Reflex: {summary.reflex ?? 0}</span>
            <span className="badge num">Warn: {summary.warns ?? 0}</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.7rem, 3.2vw, 2.4rem)', wordBreak: 'break-all' }}>
            {audit.source_label}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>Hallmark Craft Score</div>
            <div className="num" style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', lineHeight: 1 }}>
              {audit.score}/100
            </div>
          </div>
          <Link href="/studio?tab=audit" className="btn btn--accent btn--sm">
            Kiểm tra trang khác
          </Link>
        </div>
      </div>

      <section className="sheet" style={{ padding: 22 }}>
        {findings.length === 0 ? (
          <div style={{ color: 'var(--pass)', fontWeight: 500 }}>
            Không có vi phạm nào — trang đạt chuẩn thiết kế của Hallmark.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--ink)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 8px' }}>Gate</th>
                  <th style={{ padding: '10px 8px' }}>Mức độ</th>
                  <th style={{ padding: '10px 8px' }}>Dòng</th>
                  <th style={{ padding: '10px 8px' }}>Chi tiết phát hiện</th>
                  <th style={{ padding: '10px 8px' }}>Hướng khắc phục</th>
                </tr>
              </thead>
              <tbody>
                {findings.map((f, idx) => (
                  <tr key={`${f.gate}-${f.line}-${idx}`} style={{ borderBottom: '1px solid var(--rule)' }}>
                    <td className="num" style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)' }}>
                      #{f.gate}
                    </td>
                    <td style={{ padding: '10px 8px' }}>
                      <span
                        className={`badge ${
                          f.grade === 'FAIL' ? 'badge--fail' : f.grade === 'REFLEX' ? 'badge--warn' : ''
                        }`}
                      >
                        {f.grade}
                      </span>
                    </td>
                    <td className="num" style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)' }}>
                      L{f.line}
                    </td>
                    <td style={{ padding: '10px 8px' }}>{f.evidence}</td>
                    <td style={{ padding: '10px 8px', color: 'var(--ink-2)' }}>{f.fix}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
