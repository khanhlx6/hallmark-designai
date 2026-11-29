'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ThemeIndexItem } from '@/lib/hallmark/catalog';
import { ApplyThemeButton } from './ApplyThemeButton';
import { useI18n } from './I18nProvider';

export function GalleryClient({
  themes,
  initialBookmarks,
  isLoggedIn,
}: {
  themes: ThemeIndexItem[];
  initialBookmarks: string[];
  isLoggedIn: boolean;
}) {
  const { t } = useI18n();
  const g = t.gallery;

  const genres = [
    { value: 'all', label: g.all },
    { value: 'editorial', label: g.editorial },
    { value: 'modern-minimal', label: g.minimal },
    { value: 'atmospheric', label: g.atmospheric },
    { value: 'playful', label: g.playful },
  ];

  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState<string>('all');
  const [paper, setPaper] = useState<string>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(initialBookmarks);

  async function toggleBookmark(slug: string) {
    if (!isLoggedIn) {
      window.location.href = '/login?next=/gallery';
      return;
    }
    const prev = bookmarks;
    const exists = prev.includes(slug);
    setBookmarks(exists ? prev.filter((s) => s !== slug) : [...prev, slug]);

    const res = await fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ themeSlug: slug }),
    });
    if (!res.ok) {
      setBookmarks(prev);
    }
  }

  const filtered = themes.filter((th) => {
    if (genre !== 'all' && th.genre !== genre) return false;
    if (paper !== 'all' && th.paper.band !== paper) return false;
    if (onlySaved && !bookmarks.includes(th.slug)) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const hay = `${th.name} ${th.slug} ${th.material} ${th.display.face} ${th.keywords.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div style={{ display: 'grid', gap: 'var(--s-6)' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--s-3)',
        }}
      >
        <div className="seg" role="tablist" aria-label="Filter by genre">
          {genres.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={genre === item.value}
              onClick={() => setGenre(item.value)}
              className="pill"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--s-2)', alignItems: 'center' }}>
          <input
            className="input"
            style={{ width: 220, height: 36, borderRadius: 'var(--r-pill)', paddingInline: 16 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={g.searchPlaceholder}
          />

          <select
            className="select"
            style={{ width: 'auto', height: 36, borderRadius: 'var(--r-pill)', paddingInline: 16 }}
            value={paper}
            onChange={(e) => setPaper(e.target.value)}
          >
            <option value="all">{g.anyPaper}</option>
            <option value="light">{g.lightPaper}</option>
            <option value="mid">{g.midStock}</option>
            <option value="dark">{g.darkSurface}</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlySaved(!onlySaved)}
            className={onlySaved ? 'btn btn--sm' : 'btn btn--line btn--sm'}
            style={{ height: 36 }}
          >
            {g.savedBtn} ({bookmarks.length})
          </button>
        </div>
      </div>

      <div className="th-grid">
        {filtered.map((th, idx) => {
          const saved = bookmarks.includes(th.slug);
          return (
            <article key={th.slug} className="th-card">
              <Link href={`/gallery/${th.slug}`} className="th-card__shot">
                <img
                  src={`/assets/desk/${th.slug}.webp`}
                  alt={`${th.name}: ${th.material}`}
                  loading={idx < 4 ? 'eager' : 'lazy'}
                />
              </Link>

              <div className="th-card__meta">
                <Link href={`/gallery/${th.slug}`} className="th-card__name">
                  {th.name}
                </Link>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="th-card__genre">{th.paper.band}</span>
                  <ApplyThemeButton slug={th.slug} compact />
                  <button
                    type="button"
                    onClick={() => void toggleBookmark(th.slug)}
                    aria-label={saved ? `Remove ${th.name}` : `Save ${th.name}`}
                    style={{
                      fontSize: '0.86rem',
                      lineHeight: 1,
                      color: saved ? 'var(--accent)' : 'var(--muted)',
                    }}
                  >
                    {saved ? '★' : '☆'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
