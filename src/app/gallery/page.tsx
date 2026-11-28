import { getAllThemes } from '@/lib/hallmark/catalog';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { GalleryClient } from '@/components/GalleryClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Fifty Themes — Hallmark',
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
    <main>
      <section className="page-head">
        <div className="guides guides--l" aria-hidden="true" />
        <div className="guides guides--r" aria-hidden="true" />
        <div className="wrap">
          <h1>Fifty themes. Zero templates.</h1>
          <p className="lead">
            Every theme is a set of decisions: palette, type, density, motion, and what to refuse. Never a fixed layout to pour content into.
          </p>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 'var(--s-7)' }}>
        <GalleryClient themes={themes} initialBookmarks={bookmarks} isLoggedIn={isLoggedIn} />
      </div>
    </main>
  );
}
