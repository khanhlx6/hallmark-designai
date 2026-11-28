import Link from 'next/link';
import { listLocalPages } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { DeleteItemButton } from '@/components/DeleteItemButton';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dashboard — Hallmark DesignAI',
};

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();

  let userEmail: string | null = null;
  let userId: string | null = null;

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
        const [pRes, aRes, bRes] = await Promise.all([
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
        ]);

        myPages = pRes.data || [];
        myAudits = aRes.data || [];
        bookmarks = (bRes.data || []).map((b) => b.theme_slug);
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
    <main className="wrap" style={{ paddingBlock: 'clamp(28px, 4vw, 52px)', display: 'grid', gap: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span className="badge badge--pass">Supabase Postgres + RLS</span>
          <h1 style={{ fontSize: 'clamp(2rem, 3.8vw, 2.8rem)', marginTop: 8 }}>
            {userEmail ? `Không gian của ${userEmail}` : 'Không gian lưu trữ Hallmark'}
          </h1>
          <p style={{ color: 'var(--ink-2)', marginTop: 6 }}>
            Quản lý các trang đã tạo, báo cáo kiểm định Anti-Slop và danh sách chất liệu đã đánh dấu.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {!userEmail && (
            <Link href="/login?next=/dashboard" className="btn btn--ghost">
              Đăng nhập / Đăng ký
            </Link>
          )}
          <Link href="/studio?tab=generate" className="btn btn--accent">
            Tạo trang mới
          </Link>
        </div>
      </div>

      {userId ? (
        <>
          {/* Bookmarked Themes */}
          <section className="sheet" style={{ padding: 22, display: 'grid', gap: 12 }}>
            <h2 style={{ fontSize: '1.35rem' }}>Themes đã lưu ({bookmarks.length})</h2>
            {bookmarks.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                Bạn chưa đánh dấu theme nào. Khám phá tại <Link href="/gallery">50 Themes</Link>.
              </p>
            ) : (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {bookmarks.map((slug) => (
                  <Link key={slug} href={`/gallery/${slug}`} className="btn btn--ghost btn--sm">
                    {slug}
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* My Generated Pages */}
          <section style={{ display: 'grid', gap: 14 }}>
            <h2 style={{ fontSize: '1.45rem' }}>Trang đã dựng của tôi ({myPages.length})</h2>
            {myPages.length === 0 ? (
              <div className="sheet" style={{ padding: 20, color: 'var(--muted)' }}>
                Chưa có trang nào gắn với tài khoản của bạn. Hãy tạo thử trong{' '}
                <Link href="/studio?tab=generate">AI Page Playground</Link>.
              </div>
            ) : (
              <div className="grid-3">
                {myPages.map((pg) => (
                  <article key={pg.id} className="sheet" style={{ padding: 18, display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span className="badge badge--pass">{pg.theme_name}</span>
                      {typeof pg.lint_summary?.score === 'number' && (
                        <span className="badge num">{pg.lint_summary.score}/100</span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.15rem' }}>{pg.title}</h3>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <Link href={`/share/page/${pg.id}`} className="btn btn--ghost btn--sm" style={{ flex: 1 }}>
                        Mở trang
                      </Link>
                      <DeleteItemButton kind="page" id={pg.id} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* My Audits */}
          <section style={{ display: 'grid', gap: 14 }}>
            <h2 style={{ fontSize: '1.45rem' }}>Lịch sử chấm điểm Anti-Slop ({myAudits.length})</h2>
            {myAudits.length === 0 ? (
              <div className="sheet" style={{ padding: 20, color: 'var(--muted)' }}>
                Chưa có báo cáo kiểm định nào. Thử ngay tại{' '}
                <Link href="/studio?tab=audit">Anti-Slop Audit</Link>.
              </div>
            ) : (
              <div className="grid-3">
                {myAudits.map((au) => (
                  <article key={au.id} className="sheet" style={{ padding: 18, display: 'grid', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span className="badge">Audit</span>
                      <span className={`badge num ${au.score >= 80 ? 'badge--pass' : 'badge--warn'}`}>
                        {au.score}/100
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.05rem', wordBreak: 'break-all' }}>{au.source_label}</h3>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Link href={`/share/audit/${au.id}`} className="btn btn--ghost btn--sm" style={{ flex: 1 }}>
                        Xem báo cáo
                      </Link>
                      <DeleteItemButton kind="audit" id={au.id} />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="sheet" style={{ padding: 24, display: 'grid', gap: 10 }}>
          <h2 style={{ fontSize: '1.35rem' }}>Bạn đang xem ở chế độ Khách (Guest)</h2>
          <p style={{ color: 'var(--ink-2)', maxWidth: '64ch' }}>
            Bạn vẫn có thể dùng toàn bộ công cụ Deal, Audit và Generate miễn phí. Khi{' '}
            <Link href="/login?next=/dashboard">đăng nhập bằng Supabase Auth</Link>, các trang bạn tạo sẽ được gắn riêng vào hồ sơ cá nhân để quản lý và xóa/sửa bất kỳ lúc nào.
          </p>
        </div>
      )}

      {/* Public Community Feed */}
      <section style={{ display: 'grid', gap: 14 }}>
        <h2 style={{ fontSize: '1.45rem' }}>Các bản dựng công khai gần đây trên hệ thống</h2>
        {publicPages.length === 0 ? (
          <div className="sheet" style={{ padding: 20, color: 'var(--muted)' }}>
            Hệ thống sẵn sàng lưu bản dựng đầu tiên của bạn.
          </div>
        ) : (
          <div className="grid-4">
            {publicPages.map((pg) => (
              <Link
                key={pg.id}
                href={`/share/page/${pg.id}`}
                className="sheet"
                style={{ padding: 16, textDecoration: 'none', display: 'grid', gap: 8 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span className="badge">{pg.theme_name}</span>
                  {typeof pg.lint_summary?.score === 'number' && (
                    <span className="badge badge--pass num">{pg.lint_summary.score}/100</span>
                  )}
                </div>
                <h3 style={{ fontSize: '1.08rem' }}>{pg.title}</h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Job: {pg.job}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
