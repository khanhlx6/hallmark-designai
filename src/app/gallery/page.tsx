import { getAllThemes } from '@/lib/hallmark/catalog';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { GalleryClient } from '@/components/GalleryClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: '50 Material Themes — Hallmark DesignAI',
};

export default async function GalleryPage() {
  const themes = getAllThemes();
  let bookmarks: string[] = [];
  let isLoggedIn = false;

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        isLoggedIn = true;
        const { data } = await supabase
          .from('theme_bookmarks')
          .select('theme_slug')
          .eq('user_id', user.id);
        bookmarks = (data || []).map((r) => r.theme_slug);
      }
    }
  } catch {
    // ignore
  }

  return (
    <main className="wrap" style={{ paddingBlock: 'clamp(32px, 5vw, 56px)' }}>
      <div style={{ marginBottom: 24, maxWidth: 760 }}>
        <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3.1rem)' }}>Danh mục 50 chất liệu Hallmark</h1>
        <p style={{ color: 'var(--ink-2)', marginTop: 8 }}>
          Mỗi chất liệu quy định nền giấy OKLCH, độ tương phản mực, cặp font chữ và quy tắc chống AI-slop. Bạn có thể xem bản mẫu trực tiếp hoặc mở ngay trong AI Playground.
        </p>
      </div>

      <GalleryClient themes={themes} initialBookmarks={bookmarks} isLoggedIn={isLoggedIn} />
    </main>
  );
}
