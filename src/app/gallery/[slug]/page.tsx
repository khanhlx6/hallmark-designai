import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getThemeBySlug } from '@/lib/hallmark/catalog';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const theme = getThemeBySlug(slug);
  if (!theme) return { title: 'Theme not found' };
  return {
    title: `${theme.name} — Hallmark`,
    description: theme.material,
  };
}

export default async function ThemeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const theme = getThemeBySlug(slug);
  if (!theme) notFound();

  let communityPages: Array<{
    id: string;
    title: string;
    job: string;
    created_at: string;
  }> = [];

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('generated_pages')
        .select('id, title, job, created_at')
        .eq('theme_slug', slug)
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(6);
      communityPages = data || [];
    }
  } catch {
    // ignore
  }

  return (
    <main>
      <section className="page-head">
        <div className="guides guides--l" aria-hidden="true" />
        <div className="guides guides--r" aria-hidden="true" />
        <div className="wrap">
          <Link
            href="/gallery"
            style={{ fontSize: 'var(--text-small)', color: 'var(--muted)', display: 'inline-block', marginBottom: 14 }}
          >
            ← All fifty themes
          </Link>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: 'var(--s-4)',
            }}
          >
            <div style={{ maxWidth: 720 }}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                <span className="meta-tag">{theme.genre}</span>
                <span className="meta-tag">
                  {theme.paper.band} paper · L={theme.paper.L}
                </span>
                <span className="meta-tag">{theme.display.face}</span>
              </div>
              <h1>{theme.name}</h1>
              <p className="lead">{theme.summary}</p>
            </div>

            <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap' }}>
              <a href={`/themes/${theme.slug}/`} target="_blank" rel="noreferrer" className="btn btn--line">
                Open the page
              </a>
              <Link href={`/studio?tab=generate&theme=${theme.slug}`} className="btn">
                Use in Studio
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ display: 'grid', gap: 'var(--s-6)', paddingBottom: 'var(--s-7)' }}>
        {/* Live Specimen Frame */}
        <div className="frame">
          <div className="frame__bar">
            <span className="frame__url">/themes/{theme.slug}/</span>
            <span style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>{theme.pictured}</span>
          </div>
          <iframe
            title={`${theme.name} specimen`}
            src={`/themes/${theme.slug}/`}
            className="frame__iframe"
          />
        </div>

        {/* Swatches & Refusals */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 'var(--s-4)',
          }}
        >
          <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-3)' }}>
            <h2>Material &amp; palette</h2>
            <p style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>{theme.material}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginTop: 4 }}>
              {theme.swatches.map((s) => (
                <div
                  key={s.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 8,
                    border: '1px solid var(--line)',
                    borderRadius: 'var(--r-in)',
                    background: 'var(--paper)',
                  }}
                >
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 6,
                      background: s.value,
                      boxShadow: 'inset 0 0 0 1px rgba(15,15,14,0.12)',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ overflow: 'hidden' }}>
                    <div className="mono" style={{ fontSize: '0.75rem' }}>
                      {s.name}
                    </div>
                    <div
                      className="mono"
                      style={{
                        fontSize: '0.68rem',
                        color: 'var(--muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {s.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-3)', alignContent: 'start' }}>
            <h2>What it refuses</h2>
            {theme.voice && (
              <p style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>
                <strong>Voice:</strong> {theme.voice}
              </p>
            )}
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                display: 'grid',
                gap: 8,
                fontSize: 'var(--text-small)',
                color: 'var(--ink-2)',
              }}
            >
              {theme.doNots.map((rule, i) => (
                <li key={i}>{rule}</li>
              ))}
            </ul>
          </section>
        </div>

        {communityPages.length > 0 && (
          <section style={{ display: 'grid', gap: 'var(--s-3)' }}>
            <h2>Composed with {theme.name}</h2>
            <div className="grid-3">
              {communityPages.map((pg) => (
                <Link
                  key={pg.id}
                  href={`/share/page/${pg.id}`}
                  className="surface"
                  style={{ padding: 'var(--s-4)', display: 'grid', gap: 6 }}
                >
                  <h3>{pg.title}</h3>
                  <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                    job: {pg.job}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
