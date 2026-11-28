import Link from 'next/link';
import { getAllThemes, MADE_SHOWCASE } from '@/lib/hallmark/catalog';
import { listLocalAudits, listLocalPages } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { CopyCommand } from '@/components/CopyCommand';
import { QuickDealerHero } from '@/components/QuickDealerHero';
import { CompareShowcase } from '@/components/CompareShowcase';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const themes = getAllThemes();
  const featuredThemes = themes.slice(0, 8);

  let recentPages: Array<{
    id: string;
    title: string;
    theme_slug: string;
    theme_name: string;
    job: string;
    created_at: string;
    lint_summary: { score?: number } | null;
  }> = [];

  let recentAudits: Array<{
    id: string;
    source_label: string;
    score: number;
    summary: { fails?: number; reflex?: number; warns?: number } | null;
    created_at: string;
  }> = [];

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [pagesRes, auditsRes] = await Promise.all([
        supabase
          .from('generated_pages')
          .select('id, title, theme_slug, theme_name, job, created_at, lint_summary')
          .eq('is_public', true)
          .order('created_at', { ascending: false })
          .limit(4),
        supabase
          .from('slop_audits')
          .select('id, source_label, score, summary, created_at')
          .eq('is_public', true)
          .order('created_at', { ascending: false })
          .limit(4),
      ]);
      recentPages = pagesRes.data || [];
      recentAudits = auditsRes.data || [];
    }
  } catch {
    // Graceful fallback if DB unreachable in sandbox
  }

  if (recentPages.length === 0) {
    recentPages = listLocalPages(4);
  }
  if (recentAudits.length === 0) {
    recentAudits = listLocalAudits(4);
  }

  return (
    <main>
      {/* Hero */}
      <section style={{ paddingBlock: 'clamp(44px, 6vw, 84px)' }}>
        <div className="wrap">
          <div style={{ maxWidth: 920 }}>
            <h1 style={{ fontSize: 'clamp(2.5rem, 5.4vw, 4.6rem)' }}>
              Thiết kế giao diện có chất liệu thật, chấm dứt cảm giác AI-slop.
            </h1>
            <p
              style={{
                fontFamily: 'var(--font-editorial)',
                fontSize: 'clamp(1.15rem, 1.5vw, 1.4rem)',
                color: 'var(--ink-2)',
                marginTop: 18,
                maxWidth: '58ch',
                lineHeight: 1.5,
              }}
            >
              Hallmark nay hoạt động như một nền tảng Web động Full-stack: phân tích ý tưởng để rút 3 theme từ 50 chất liệu chuẩn OKLCH, chấm điểm chống AI-slop trực tiếp qua URL/code, và tạo trang lưu trữ trên Supabase.
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                alignItems: 'center',
                marginTop: 24,
              }}
            >
              <Link href="/studio" className="btn btn--accent">
                Mở AI Studio (Deal · Audit · Generate)
              </Link>
              <Link href="/gallery" className="btn btn--ghost">
                Khám phá 50 Themes
              </Link>
              <CopyCommand command="npx skills add nutlope/hallmark -g" />
            </div>

            <QuickDealerHero />
          </div>
        </div>
      </section>

      {/* 3 Dynamic Capabilities */}
      <section className="section">
        <div className="wrap">
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
              Ba công cụ động chạy trực tiếp trên Server
            </h2>
          </div>

          <div className="grid-3">
            <article className="sheet" style={{ padding: 24, display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge">POST /api/deal</span>
                <span className="num" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>01</span>
              </div>
              <h3 style={{ fontSize: '1.4rem' }}>Interactive Theme Dealer</h3>
              <p style={{ color: 'var(--ink-2)', fontSize: '0.94rem' }}>
                Nhập ý tưởng bằng tiếng Việt hoặc tiếng Anh — server thực thi <code>theme.mjs</code> để chấm độ khớp trên 50 chất liệu, dàn bố cục <code>draw</code> và chọn ảnh bản quyền mở từ 755 bức ảnh thật.
              </p>
              <div>
                <Link href="/studio?tab=deal" className="btn btn--ghost btn--sm">
                  Thử Theme Dealer
                </Link>
              </div>
            </article>

            <article className="sheet" style={{ padding: 24, display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge">POST /api/audit</span>
                <span className="num" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>02</span>
              </div>
              <h3 style={{ fontSize: '1.4rem' }}>Web Anti-Slop Checker</h3>
              <p style={{ color: 'var(--ink-2)', fontSize: '0.94rem' }}>
                Dán bất kỳ URL trang web hoặc đoạn mã HTML / CSS / Tailwind — server chạy <code>sloplint.mjs</code> kiểm tra các cổng Floor & Reflex và xuất báo cáo có link chia sẻ.
              </p>
              <div>
                <Link href="/studio?tab=audit" className="btn btn--ghost btn--sm">
                  Chấm điểm trang web
                </Link>
              </div>
            </article>

            <article className="sheet" style={{ padding: 24, display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge">POST /api/generate</span>
                <span className="num" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>03</span>
              </div>
              <h3 style={{ fontSize: '1.4rem' }}>AI Page Playground + Supabase</h3>
              <p style={{ color: 'var(--ink-2)', fontSize: '0.94rem' }}>
                Kết hợp token chuẩn từ <code>theme.mjs scaffold</code> với AI LLM hoặc Hallmark Composer để tạo trang hoàn chỉnh, xem live trong <code>&lt;iframe&gt;</code> và lưu vào Supabase.
              </p>
              <div>
                <Link href="/studio?tab=generate" className="btn btn--ghost btn--sm">
                  Mở Playground
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Before / After Comparison */}
      <section className="section">
        <div className="wrap">
          <CompareShowcase />
        </div>
      </section>

      {/* Featured 50 Themes */}
      <section className="section">
        <div className="wrap">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'end',
              gap: 16,
              marginBottom: 24,
            }}
          >
            <div>
              <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
                50 chất liệu thiết kế (Material Catalog)
              </h2>
              <p style={{ color: 'var(--ink-2)', marginTop: 6 }}>
                Mỗi theme định nghĩa giấy, mực OKLCH, cặp font chữ và bề mặt riêng — không ép cứng một khuôn bố cục.
              </p>
            </div>
            <Link href="/gallery" className="btn btn--ghost btn--sm">
              Xem toàn bộ {themes.length} themes
            </Link>
          </div>

          <div className="grid-4">
            {featuredThemes.map((t) => (
              <article key={t.slug} className="sheet" style={{ overflow: 'hidden', display: 'grid' }}>
                <Link href={`/gallery/${t.slug}`} style={{ display: 'block', aspectRatio: '16 / 10', overflow: 'hidden', background: 'var(--paper-2)' }}>
                  <img
                    src={`/assets/desk/${t.slug}.webp`}
                    alt={`${t.name} theme preview`}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                  />
                </Link>
                <div style={{ padding: 16, display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Link href={`/gallery/${t.slug}`} style={{ textDecoration: 'none' }}>
                      <h3 style={{ fontSize: '1.15rem' }}>{t.name}</h3>
                    </Link>
                    <span className="badge">{t.genre}</span>
                  </div>
                  <p
                    style={{
                      fontSize: '0.84rem',
                      color: 'var(--ink-2)',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {t.material}
                  </p>
                  <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                    <Link href={`/gallery/${t.slug}`} className="btn btn--ghost btn--sm" style={{ flex: 1 }}>
                      Chi tiết
                    </Link>
                    <Link href={`/studio?tab=generate&theme=${t.slug}`} className="btn btn--sm" style={{ flex: 1 }}>
                      Dùng theme
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Live Community Activity from Supabase */}
      {(recentPages.length > 0 || recentAudits.length > 0) && (
        <section className="section">
          <div className="wrap">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', marginBottom: 22, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.3rem)' }}>
                  Hoạt động mới nhất từ Supabase
                </h2>
                <p style={{ color: 'var(--ink-2)', marginTop: 4 }}>
                  Các trang vừa được khởi tạo và báo cáo chấm điểm Anti-Slop trực tuyến.
                </p>
              </div>
              <Link href="/dashboard" className="btn btn--ghost btn--sm">
                Quản lý trong Dashboard
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
              {recentPages.map((pg) => (
                <Link
                  key={pg.id}
                  href={`/share/page/${pg.id}`}
                  className="sheet"
                  style={{ padding: 18, textDecoration: 'none', display: 'grid', gap: 8 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="badge badge--pass">Page · {pg.theme_name}</span>
                    {typeof pg.lint_summary?.score === 'number' && (
                      <span className="badge num">Score {pg.lint_summary.score}/100</span>
                    )}
                  </div>
                  <h3 style={{ fontSize: '1.15rem' }}>{pg.title}</h3>
                  <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    Job: {pg.job} · Xem bản dựng live
                  </span>
                </Link>
              ))}

              {recentAudits.map((au) => (
                <Link
                  key={au.id}
                  href={`/share/audit/${au.id}`}
                  className="sheet"
                  style={{ padding: 18, textDecoration: 'none', display: 'grid', gap: 8 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="badge">Slop Audit</span>
                    <span className={`badge num ${au.score >= 80 ? 'badge--pass' : au.score >= 50 ? 'badge--warn' : 'badge--fail'}`}>
                      {au.score}/100
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.08rem', wordBreak: 'break-all' }}>{au.source_label}</h3>
                  <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    {au.summary?.fails ?? 0} FAIL · {au.summary?.reflex ?? 0} REFLEX · {au.summary?.warns ?? 0} WARN
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Made with Hallmark Showcase */}
      <section className="section">
        <div className="wrap">
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
              Các trang mẫu hoàn chỉnh (Made with Hallmark)
            </h2>
            <p style={{ color: 'var(--ink-2)', marginTop: 6 }}>
              Mở trực tiếp từng trang tĩnh nguyên bản từ bộ sưu tập mẫu để kiểm nghiệm chất lượng bố cục và nhiếp ảnh.
            </p>
          </div>

          <div className="grid-4">
            {MADE_SHOWCASE.map((item) => (
              <a
                key={item.slug}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="sheet"
                style={{ overflow: 'hidden', textDecoration: 'none', display: 'grid' }}
              >
                <div style={{ aspectRatio: '16 / 10', background: 'var(--paper-2)', overflow: 'hidden' }}>
                  <img
                    src={item.previewImage}
                    alt={item.title}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                  />
                </div>
                <div style={{ padding: 14, display: 'grid', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="badge">{item.themeLabel}</span>
                    <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{item.category}</span>
                  </div>
                  <h3 style={{ fontSize: '1.02rem', marginTop: 4 }}>{item.title}</h3>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
