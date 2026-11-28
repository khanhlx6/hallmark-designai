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
  if (!theme) return { title: 'Theme Not Found' };
  return {
    title: `${theme.name} Theme (${theme.genre}) — Hallmark DesignAI`,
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
    <main className="wrap" style={{ paddingBlock: 'clamp(28px, 4vw, 52px)', display: 'grid', gap: 28 }}>
      <div>
        <Link href="/gallery" style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
          Quay lại danh mục 50 Themes
        </Link>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'end',
            gap: 16,
            marginTop: 12,
          }}
        >
          <div style={{ maxWidth: 780 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
              <span className="badge">{theme.genre}</span>
              <span className="badge">Paper: {theme.paper.band} (L={theme.paper.L})</span>
              <span className="badge">Display: {theme.display.face}</span>
            </div>
            <h1 style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.4rem)' }}>{theme.name}</h1>
            <p style={{ color: 'var(--ink-2)', marginTop: 10, fontSize: '1.05rem' }}>{theme.summary}</p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a href={`/themes/${theme.slug}/`} target="_blank" rel="noreferrer" className="btn btn--ghost">
              Mở toàn màn hình
            </a>
            <Link href={`/studio?tab=generate&theme=${theme.slug}`} className="btn btn--accent">
              Dựng trang bằng {theme.name}
            </Link>
          </div>
        </div>
      </div>

      {/* Live Original Theme Specimen Iframe */}
      <div className="sheet" style={{ overflow: 'hidden' }}>
        <div
          style={{
            padding: '10px 16px',
            borderBottom: '1px solid var(--rule)',
            background: 'var(--paper)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.84rem',
            color: 'var(--muted)',
          }}
        >
          <span>Live Specimen: /themes/{theme.slug}/</span>
          <span>{theme.pictured}</span>
        </div>
        <iframe
          title={`${theme.name} specimen`}
          src={`/themes/${theme.slug}/`}
          style={{ width: '100%', height: 640, border: 'none', background: '#fff' }}
        />
      </div>

      {/* Swatches + Do-nots + Tokens */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        <section className="sheet" style={{ padding: 22, display: 'grid', gap: 14 }}>
          <h2 style={{ fontSize: '1.35rem' }}>Bảng màu OKLCH & Chất liệu</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-2)' }}>{theme.material}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            {theme.swatches.map((s) => (
              <div
                key={s.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 8,
                  border: '1px solid var(--rule)',
                  borderRadius: 4,
                }}
              >
                <span
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 3,
                    background: s.value,
                    border: '1px solid rgba(0,0,0,0.14)',
                    flexShrink: 0,
                  }}
                />
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>{s.name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {s.value}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="sheet" style={{ padding: 22, display: 'grid', gap: 14 }}>
          <h2 style={{ fontSize: '1.35rem' }}>Quy tắc nghiêm cấm (Do-nots)</h2>
          {theme.voice && (
            <p style={{ fontSize: '0.9rem', color: 'var(--ink-2)' }}>
              <strong>Voice:</strong> {theme.voice}
            </p>
          )}
          <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8, fontSize: '0.9rem', color: 'var(--ink-2)' }}>
            {theme.doNots.map((rule, i) => (
              <li key={i}>{rule}</li>
            ))}
          </ul>
        </section>
      </div>

      {communityPages.length > 0 && (
        <section className="sheet" style={{ padding: 22, display: 'grid', gap: 14 }}>
          <h2 style={{ fontSize: '1.35rem' }}>Các trang đã dựng bằng {theme.name} trên Supabase</h2>
          <div className="grid-3">
            {communityPages.map((pg) => (
              <Link
                key={pg.id}
                href={`/share/page/${pg.id}`}
                className="sheet"
                style={{ padding: 14, textDecoration: 'none', display: 'grid', gap: 6 }}
              >
                <strong>{pg.title}</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Job: {pg.job}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
