'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ThemeIndexItem } from '@/lib/hallmark/catalog';

const GENRES = [
  { value: 'all', label: 'All' },
  { value: 'editorial', label: 'Editorial' },
  { value: 'modern-minimal', label: 'Modern minimal' },
  { value: 'atmospheric', label: 'Atmospheric' },
  { value: 'playful', label: 'Playful' },
];

export function GalleryClient({
  themes,
  initialBookmarks,
  isLoggedIn,
}: {
  themes: ThemeIndexItem[];
  initialBookmarks: string[];
  isLoggedIn: boolean;
}) {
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

  const filtered = themes.filter((t) => {
    if (genre !== 'all' && t.genre !== genre) return false;
    if (paper !== 'all' && t.paper.band !== paper) return false;
    if (onlySaved && !bookmarks.includes(t.slug)) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const hay = `${t.name} ${t.slug} ${t.material} ${t.display.face} ${t.keywords.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div style={{ display: 'grid', gap: 'var(--s-6)' }}>
      {/* Filter Controls matching usehallmark.com #themes */}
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
          {GENRES.map((g) => (
            <button
              key={g.value}
              type="button"
              role="tab"
              aria-selected={genre === g.value}
              onClick={() => setGenre(g.value)}
              className="pill"
            >
              {g.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--s-2)', alignItems: 'center' }}>
          <input
            className="input"
            style={{ width: 220, height: 36, borderRadius: 'var(--r-pill)', paddingInline: 14 }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search themes, typefaces…"
          />

          <select
            className="select"
            style={{ width: 'auto', height: 36, borderRadius: 'var(--r-pill)', paddingInline: 14 }}
            value={paper}
            onChange={(e) => setPaper(e.target.value)}
          >
            <option value="all">Any paper</option>
            <option value="light">Light paper</option>
            <option value="mid">Mid stock</option>
            <option value="dark">Dark surface</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlySaved(!onlySaved)}
            className={onlySaved ? 'btn btn--sm' : 'btn btn--line btn--sm'}
            style={{ height: 36 }}
          >
            Saved ({bookmarks.length})
          </button>
        </div>
      </div>

      {/* 50-Theme Card Grid matching usehallmark.com .th-grid */}
      <div className="th-grid">
        {filtered.map((t, idx) => {
          const saved = bookmarks.includes(t.slug);
          return (
            <article key={t.slug} className="th-card">
              <Link href={`/gallery/${t.slug}`} className="th-card__shot">
                <img
                  src={`/assets/desk/${t.slug}.webp`}
                  alt={`${t.name}: ${t.material}`}
                  loading={idx < 4 ? 'eager' : 'lazy'}
                />
              </Link>

              <div className="th-card__meta">
                <Link href={`/gallery/${t.slug}`} className="th-card__name">
                  {t.name}
                </Link>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="th-card__genre">{t.paper.band}</span>
                  <button
                    type="button"
                    onClick={() => void toggleBookmark(t.slug)}
                    aria-label={saved ? `Remove ${t.name} from saved` : `Save ${t.name}`}
                    style={{
                      fontSize: '0.86rem',
                      lineHeight: 1,
                      color: saved ? 'var(--accent)' : 'var(--muted)',
                    }}
                    title={isLoggedIn ? 'Bookmark theme' : 'Sign in to bookmark'}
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
