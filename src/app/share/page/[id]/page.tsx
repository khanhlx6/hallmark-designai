import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getServerDictionary } from '@/lib/i18n/server';
import { getLocalPageById } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function SharedGeneratedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ t }, supabase] = await Promise.all([
    getServerDictionary(),
    createServerSupabaseClient(),
  ]);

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
  };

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
              <span className="meta-tag">{page.theme_name}</span>
              <span className="meta-tag">job: {page.job}</span>
              {typeof lintSummary.score === 'number' && (
                <span className="meta-tag meta-tag--pass num">sloplint {lintSummary.score}/100</span>
              )}
            </div>
            <h1>{page.title}</h1>
            <p className="lead">“{page.prompt}”</p>
          </div>

          <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap' }}>
            <a
              href={`/api/preview/${page.id}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn--line"
            >
              {t.share.openFull}
            </a>
            <Link
              href={`/studio?tab=generate&theme=${encodeURIComponent(page.theme_slug)}&prompt=${encodeURIComponent(page.prompt)}`}
              className="btn"
            >
              {t.share.remixStudio}
            </Link>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ display: 'grid', gap: 'var(--s-5)', paddingBottom: 'var(--s-7)' }}>
        <div className="frame">
          <div className="frame__bar">
            <span className="frame__url">/api/preview/{page.id}</span>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
              {page.html_code.length.toLocaleString()} {t.share.chars}
            </span>
          </div>
          <iframe
            title={page.title}
            src={`/api/preview/${page.id}`}
            className="frame__iframe"
          />
        </div>

        <details className="surface" style={{ padding: 'var(--s-4)' }}>
          <summary style={{ cursor: 'pointer', fontSize: 'var(--text-small)', fontWeight: 500 }}>
            {t.share.viewSource}
          </summary>
          <pre
            style={{
              marginTop: 16,
              padding: 16,
              background: 'var(--paper)',
              border: '1px solid var(--line)',
              borderRadius: 'var(--r-in)',
              overflowX: 'auto',
              fontSize: '0.78rem',
              maxHeight: 420,
            }}
          >
            {page.html_code}
          </pre>
        </details>
      </div>
    </main>
  );
}
