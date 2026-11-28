import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocalPageById } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function SharedGeneratedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let page: {
    id: string;
    title: string;
    prompt: string;
    theme_slug: string;
    theme_name: string;
    job: string;
    engine: string;
    html_code: string;
    lint_summary: unknown;
  } | null = null;

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('generated_pages')
        .select('*')
        .eq('id', id)
        .single();
      page = data ?? null;
    }
  } catch {
    // Fallback below
  }

  if (!page) {
    page = getLocalPageById(id);
  }
  if (!page) notFound();

  const lintSummary = (page.lint_summary || {}) as {
    score?: number;
    fails?: number;
    reflex?: number;
    warns?: number;
  };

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
            <span className="badge badge--pass">Theme: {page.theme_name}</span>
            <span className="badge">Job: {page.job}</span>
            <span className="badge">Engine: {page.engine}</span>
            {typeof lintSummary.score === 'number' && (
              <span className="badge num">Sloplint: {lintSummary.score}/100</span>
            )}
          </div>
          <h1 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)' }}>{page.title}</h1>
          <p style={{ color: 'var(--ink-2)', marginTop: 6, maxWidth: '68ch' }}>Prompt: “{page.prompt}”</p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a
            href={`/api/preview/${page.id}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn--ghost btn--sm"
          >
            Xem toàn màn hình
          </a>
          <Link
            href={`/studio?tab=generate&theme=${encodeURIComponent(page.theme_slug)}&prompt=${encodeURIComponent(page.prompt)}`}
            className="btn btn--accent btn--sm"
          >
            Fork trong Studio
          </Link>
        </div>
      </div>

      <div className="sheet" style={{ overflow: 'hidden' }}>
        <iframe
          title={page.title}
          src={`/api/preview/${page.id}`}
          style={{ width: '100%', height: 680, border: 'none', background: '#fff' }}
        />
      </div>

      <details className="sheet" style={{ padding: 18 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 500 }}>
          Xem mã nguồn HTML độc lập ({page.html_code.length.toLocaleString()} ký tự)
        </summary>
        <pre
          style={{
            marginTop: 14,
            padding: 14,
            background: 'var(--paper)',
            border: '1px solid var(--rule)',
            borderRadius: 4,
            overflowX: 'auto',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.8rem',
            maxHeight: 420,
          }}
        >
          {page.html_code}
        </pre>
      </details>
    </main>
  );
}
