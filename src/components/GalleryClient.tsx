'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ThemeIndexItem } from '@/lib/hallmark/catalog';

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
    <div style={{ display: 'grid', gap: 24 }}>
      <div className="sheet" style={{ padding: 18, display: 'grid', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <input
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên theme, font chữ, từ khóa (coffee, api, jazz...)"
          />
          <select className="select" value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="all">Tất cả Genre (50)</option>
            <option value="editorial">editorial</option>
            <option value="modern-minimal">modern-minimal</option>
            <option value="atmospheric">atmospheric</option>
            <option value="playful">playful</option>
          </select>
          <select className="select" value={paper} onChange={(e) => setPaper(e.target.value)}>
            <option value="all">Tất cả nền giấy (Light / Mid / Dark)</option>
            <option value="light">Light paper</option>
            <option value="mid">Mid-tone stock</option>
            <option value="dark">Dark surface</option>
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span className="num" style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
            Hiển thị {filtered.length} / {themes.length} chất liệu
          </span>
          <button
            type="button"
            onClick={() => setOnlySaved(!onlySaved)}
            className={onlySaved ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
          >
            Đã lưu ({bookmarks.length})
          </button>
        </div>
      </div>

      <div className="grid-4">
        {filtered.map((t) => {
          const saved = bookmarks.includes(t.slug);
          return (
            <article key={t.slug} className="sheet" style={{ overflow: 'hidden', display: 'grid' }}>
              <Link
                href={`/gallery/${t.slug}`}
                style={{ display: 'block', aspectRatio: '16 / 10', background: 'var(--paper-2)', overflow: 'hidden' }}
              >
                <img
                  src={`/assets/desk/${t.slug}.webp`}
                  alt={t.name}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                />
              </Link>

              <div style={{ padding: 16, display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Link href={`/gallery/${t.slug}`} style={{ textDecoration: 'none' }}>
                    <h2 style={{ fontSize: '1.2rem' }}>{t.name}</h2>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void toggleBookmark(t.slug)}
                    className="badge"
                    style={{
                      cursor: 'pointer',
                      background: saved ? 'var(--accent)' : undefined,
                      color: saved ? '#fff' : undefined,
                    }}
                    title={isLoggedIn ? 'Lưu vào tài khoản Supabase' : 'Đăng nhập để lưu theme'}
                  >
                    {saved ? '★ Đã lưu' : '☆ Lưu'}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="badge">{t.genre}</span>
                  <span className="badge">{t.paper.band}</span>
                  <span className="badge">{t.display.face}</span>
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
                    Dùng ngay
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
