'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ThemeIndexItem } from '@/lib/hallmark/catalog';

interface DealtTheme extends ThemeIndexItem {
  fit: number;
  hits: string[];
}

interface PhotoPick {
  id: string;
  file: string;
  page: string;
  subject: string;
  author: string;
  license: string;
}

interface SlopFinding {
  gate: string;
  grade: string;
  tier: string;
  file: string;
  line: number;
  evidence: string;
  fix: string;
}

const JOBS = [
  { value: 'visit', label: 'visit — Ghé thăm địa điểm / quán / cửa hàng' },
  { value: 'book', label: 'book — Đặt lịch hẹn / đặt bàn / lớp học' },
  { value: 'buy', label: 'buy — Mua sản phẩm / phiên bản giới hạn' },
  { value: 'subscribe', label: 'subscribe — Đăng ký bản tin / gói định kỳ' },
  { value: 'try', label: 'try — Dùng thử công cụ / CLI / developer tool' },
  { value: 'sign up', label: 'sign up — Tạo tài khoản SaaS' },
  { value: 'hire', label: 'hire — Thuê studio / dịch vụ / tư vấn' },
  { value: 'attend', label: 'attend — Đăng ký sự kiện / đêm nhạc' },
  { value: 'join', label: 'join — Tham gia cộng đồng / thành viên' },
  { value: 'listen', label: 'listen — Nghe nhạc / podcast / bản thu' },
];

export function StudioClient({
  themes,
  initialTab,
  initialTheme,
  initialPrompt,
}: {
  themes: ThemeIndexItem[];
  initialTab?: string;
  initialTheme?: string;
  initialPrompt?: string;
}) {
  const validTab =
    initialTab === 'audit' || initialTab === 'generate' || initialTab === 'deal'
      ? initialTab
      : 'deal';

  const [tab, setTab] = useState<'deal' | 'audit' | 'generate'>(validTab);

  // --- DEAL STATE ---
  const [dealPrompt, setDealPrompt] = useState(
    initialPrompt || 'Quán cà phê specialty rang xay thủ công ở Sài Gòn, mở cửa từ 7h30 sáng'
  );
  const [dealGenre, setDealGenre] = useState('auto');
  const [dealJob, setDealJob] = useState('visit');
  const [reroll, setReroll] = useState(0);
  const [dealing, setDealing] = useState(false);
  const [dealError, setDealError] = useState<string | null>(null);
  const [dealData, setDealData] = useState<{
    id: string | null;
    seed: string;
    genre: string;
    job: string;
    deal: DealtTheme[];
    drawPlan: string;
    photos: PhotoPick[];
  } | null>(null);

  // --- AUDIT STATE ---
  const [auditMode, setAuditMode] = useState<'code' | 'url'>('code');
  const [auditUrl, setAuditUrl] = useState('https://example.com');
  const [auditCode, setAuditCode] = useState('');
  const [auditScope, setAuditScope] = useState<'page' | 'component' | 'app'>('page');
  const [auditing, setAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<{
    id: string | null;
    shareUrl: string | null;
    score: number;
    sourceLabel: string;
    summary: { fails: number; reflex: number; warns: number; files: number };
    findings: SlopFinding[];
  } | null>(null);

  // --- GENERATE STATE ---
  const [genBrand, setGenBrand] = useState('');
  const [genPrompt, setGenPrompt] = useState(
    initialPrompt || 'Quán cà phê specialty rang xay thủ công ở Sài Gòn, không gian yên tĩnh với mẻ rang mới mỗi tuần'
  );
  const [genTheme, setGenTheme] = useState(initialTheme || 'vellum');
  const [genJob, setGenJob] = useState('visit');
  const [genProvider, setGenProvider] = useState<'together' | 'openai'>('together');
  const [genApiKey, setGenApiKey] = useState('');
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile' | 'code'>('desktop');
  const [genResult, setGenResult] = useState<{
    id: string | null;
    shareUrl: string | null;
    previewUrl: string | null;
    title: string;
    engine: string;
    theme: { slug: string; name: string; genre: string; material: string };
    htmlCode: string;
    lint: {
      score: number;
      summary: { fails: number; reflex: number; warns: number };
    };
  } | null>(null);

  async function runDeal(nextReroll = 0) {
    setDealing(true);
    setDealError(null);
    try {
      const res = await fetch('/api/deal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: dealPrompt,
          genre: dealGenre === 'auto' ? undefined : dealGenre,
          job: dealJob,
          reroll: nextReroll,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không thể rút theme.');
      setDealData(json);
      setReroll(nextReroll);
    } catch (err) {
      setDealError(err instanceof Error ? err.message : 'Lỗi kết nối server.');
    } finally {
      setDealing(false);
    }
  }

  // Auto-run deal if user arrived from Hero QuickDealer with ?prompt=...
  useEffect(() => {
    if (validTab === 'deal' && initialPrompt) {
      void runDeal(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadSampleFixture(kind: 'slopped' | 'clean') {
    setAuditError(null);
    try {
      const res = await fetch(`/api/audit/sample?kind=${kind}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không tải được file mẫu.');
      setAuditMode('code');
      setAuditCode(json.code);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Không tải được mẫu.');
    }
  }

  async function runAudit(e: React.FormEvent) {
    e.preventDefault();
    setAuditing(true);
    setAuditError(null);
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: auditMode,
          url: auditMode === 'url' ? auditUrl : undefined,
          code: auditMode === 'code' ? auditCode : undefined,
          scope: auditScope,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không thể kiểm tra.');
      setAuditResult(json);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Lỗi khi chạy audit.');
    } finally {
      setAuditing(false);
    }
  }

  async function runGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: genBrand,
          prompt: genPrompt,
          themeSlug: genTheme,
          job: genJob,
          provider: genProvider,
          apiKey: genApiKey || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Tạo trang thất bại.');
      setGenResult(json);
      setViewport('desktop');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Lỗi khi tạo trang.');
    } finally {
      setGenerating(false);
    }
  }

  function downloadHtml() {
    if (!genResult) return;
    const blob = new Blob([genResult.htmlCode], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${genResult.theme.slug}-page.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="wrap" style={{ paddingBlock: 'clamp(28px, 4vw, 48px)' }}>
      {/* Studio Header & Mode Switcher */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'end',
          gap: 16,
          paddingBottom: 22,
          borderBottom: '1px solid var(--rule)',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(2rem, 3.6vw, 2.9rem)' }}>Hallmark Dynamic Studio</h1>
          <p style={{ color: 'var(--ink-2)', marginTop: 6 }}>
            Thực thi trực tiếp <code>theme.mjs</code>, <code>sloplint.mjs</code> và lưu trữ kết quả lên Supabase Postgres.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="tablist" aria-label="Studio tools">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'deal'}
            onClick={() => setTab('deal')}
            className={tab === 'deal' ? 'btn' : 'btn btn--ghost'}
          >
            1. Theme Dealer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'audit'}
            onClick={() => setTab('audit')}
            className={tab === 'audit' ? 'btn' : 'btn btn--ghost'}
          >
            2. Anti-Slop Audit
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'generate'}
            onClick={() => setTab('generate')}
            className={tab === 'generate' ? 'btn btn--accent' : 'btn btn--ghost'}
          >
            3. AI Page Playground
          </button>
        </div>
      </div>

      {/* TAB 1: INTERACTIVE THEME DEALER */}
      {tab === 'deal' && (
        <div style={{ marginTop: 28, display: 'grid', gap: 28 }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runDeal(0);
            }}
            className="sheet"
            style={{ padding: 24, display: 'grid', gap: 16 }}
          >
            <div style={{ display: 'grid', gap: 6 }}>
              <label htmlFor="deal-prompt" style={{ fontWeight: 500 }}>
                Mô tả dự án / sản phẩm của bạn (Tiếng Việt hoặc Tiếng Anh)
              </label>
              <textarea
                id="deal-prompt"
                className="textarea"
                rows={3}
                value={dealPrompt}
                onChange={(e) => setDealPrompt(e.target.value)}
                placeholder="Ví dụ: Quán cà phê specialty tối giản ở Sài Gòn, bán hạt rang tuần và nhận đặt workshop..."
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <label style={{ display: 'grid', gap: 6, fontSize: '0.9rem' }}>
                <span>Phong cách (Genre)</span>
                <select className="select" value={dealGenre} onChange={(e) => setDealGenre(e.target.value)}>
                  <option value="auto">Tự động nhận diện từ mô tả</option>
                  <option value="editorial">editorial — Biên tập, xuất bản, thủ công</option>
                  <option value="modern-minimal">modern-minimal — Công nghệ, SaaS, tối giản</option>
                  <option value="atmospheric">atmospheric — Chiều sâu, đêm, âm nhạc, điện ảnh</option>
                  <option value="playful">playful — Năng động, indie, sự kiện</option>
                </select>
              </label>

              <label style={{ display: 'grid', gap: 6, fontSize: '0.9rem' }}>
                <span>Mục tiêu chính của trang (Job)</span>
                <select className="select" value={dealJob} onChange={(e) => setDealJob(e.target.value)}>
                  {JOBS.map((j) => (
                    <option key={j.value} value={j.value}>
                      {j.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="submit" disabled={dealing} className="btn btn--accent">
                {dealing ? 'Đang phân tích 50 chất liệu...' : 'Rút 3 Theme phù hợp nhất'}
              </button>
              {dealData && (
                <button
                  type="button"
                  disabled={dealing}
                  onClick={() => void runDeal(reroll + 1)}
                  className="btn btn--ghost"
                >
                  Đổi bộ 3 khác (Reroll #{reroll + 1})
                </button>
              )}
              {dealError && <span style={{ color: 'var(--fail)', fontSize: '0.9rem' }}>{dealError}</span>}
            </div>
          </form>

          {dealData && (
            <div style={{ display: 'grid', gap: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <h2 style={{ fontSize: '1.6rem' }}>
                  3 Theme được rút cho genre <code style={{ fontSize: '1.1rem' }}>{dealData.genre}</code>
                </h2>
                <span className="badge num">Seed: {dealData.seed}</span>
              </div>

              <div className="grid-3">
                {dealData.deal.map((t, idx) => (
                  <article key={t.slug} className="sheet" style={{ overflow: 'hidden', display: 'grid' }}>
                    <div style={{ aspectRatio: '16 / 10', background: 'var(--paper-2)', position: 'relative' }}>
                      <img
                        src={`/assets/desk/${t.slug}.webp`}
                        alt={t.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                      />
                      <span
                        className="badge badge--pass num"
                        style={{ position: 'absolute', top: 10, left: 10 }}
                      >
                        Lựa chọn #{idx + 1} · Fit {t.fit}
                      </span>
                    </div>

                    <div style={{ padding: 18, display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ fontSize: '1.35rem' }}>{t.name}</h3>
                        <span className="badge">
                          {t.paper.band} · {t.display.face}
                        </span>
                      </div>

                      <p style={{ fontSize: '0.88rem', color: 'var(--ink-2)' }}>{t.material}</p>

                      {t.hits.length > 0 && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {t.hits.map((h) => (
                            <span key={h} className="badge">
                              #{h}
                            </span>
                          ))}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 8, paddingTop: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn--accent btn--sm"
                          style={{ flex: 1 }}
                          onClick={() => {
                            setGenPrompt(dealPrompt);
                            setGenTheme(t.slug);
                            setGenJob(dealJob);
                            setTab('generate');
                          }}
                        >
                          Dựng trang với {t.name}
                        </button>
                        <a
                          href={`/themes/${t.slug}/`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn--ghost btn--sm"
                        >
                          Xem mẫu gốc
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Draw Anatomy & Curated Photos */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                <div className="sheet" style={{ padding: 20, display: 'grid', gap: 10 }}>
                  <h3 style={{ fontSize: '1.2rem' }}>Phác đồ bố cục (Hallmark Draw)</h3>
                  <pre
                    style={{
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.8rem',
                      background: 'var(--paper)',
                      padding: 14,
                      borderRadius: 4,
                      border: '1px solid var(--rule)',
                      lineHeight: 1.55,
                    }}
                  >
                    {dealData.drawPlan}
                  </pre>
                </div>

                <div className="sheet" style={{ padding: 20, display: 'grid', gap: 12 }}>
                  <h3 style={{ fontSize: '1.2rem' }}>
                    Ảnh thật gợi ý từ kho 755 ảnh bản quyền mở
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
                    {dealData.photos.slice(0, 6).map((p) => (
                      <a
                        key={p.id}
                        href={p.page}
                        target="_blank"
                        rel="noreferrer"
                        style={{ textDecoration: 'none', display: 'grid', gap: 4 }}
                      >
                        <div style={{ aspectRatio: '4 / 3', overflow: 'hidden', borderRadius: 3, background: 'var(--paper-2)' }}>
                          <img
                            src={p.file}
                            alt={p.subject}
                            loading="lazy"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        </div>
                        <span style={{ fontSize: '0.73rem', color: 'var(--muted)', lineHeight: 1.3 }}>
                          {p.author} ({p.license})
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ANTI-SLOP AUDIT */}
      {tab === 'audit' && (
        <div style={{ marginTop: 28, display: 'grid', gap: 24 }}>
          <form onSubmit={runAudit} className="sheet" style={{ padding: 24, display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setAuditMode('code')}
                  className={auditMode === 'code' ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
                >
                  Dán mã HTML / CSS / JSX
                </button>
                <button
                  type="button"
                  onClick={() => setAuditMode('url')}
                  className={auditMode === 'url' ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
                >
                  Kiểm tra qua URL
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => void loadSampleFixture('slopped')}
                  className="btn btn--ghost btn--sm"
                >
                  Nạp mẫu lỗi AI-Slop
                </button>
                <button
                  type="button"
                  onClick={() => void loadSampleFixture('clean')}
                  className="btn btn--ghost btn--sm"
                >
                  Nạp mẫu chuẩn Hallmark
                </button>
              </div>
            </div>

            {auditMode === 'url' ? (
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontWeight: 500 }}>URL trang web cần kiểm tra</span>
                <input
                  type="url"
                  className="input"
                  value={auditUrl}
                  onChange={(e) => setAuditUrl(e.target.value)}
                  placeholder="https://your-site.vercel.app"
                  required
                />
              </label>
            ) : (
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontWeight: 500 }}>Mã nguồn HTML / CSS / React Tailwind</span>
                <textarea
                  className="textarea textarea--code"
                  rows={10}
                  value={auditCode}
                  onChange={(e) => setAuditCode(e.target.value)}
                  placeholder="<!doctype html>... hoặc bấm 'Nạp mẫu lỗi AI-Slop' ở góc phải để thử ngay"
                  required
                />
              </label>
            )}

            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
                <span>Scope:</span>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  value={auditScope}
                  onChange={(e) => setAuditScope(e.target.value as 'page' | 'component' | 'app')}
                >
                  <option value="page">Full Landing Page</option>
                  <option value="component">Component / Snippet</option>
                  <option value="app">App UI Screen</option>
                </select>
              </label>

              <button type="submit" disabled={auditing} className="btn btn--accent">
                {auditing ? 'Đang chạy sloplint.mjs...' : 'Chấm điểm Anti-Slop'}
              </button>

              {auditError && <span style={{ color: 'var(--fail)', fontSize: '0.9rem' }}>{auditError}</span>}
            </div>
          </form>

          {auditResult && (
            <div className="sheet" style={{ padding: 24, display: 'grid', gap: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                <div>
                  <h2 style={{ fontSize: '1.6rem' }}>Kết quả kiểm định: {auditResult.sourceLabel}</h2>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    <span className={`badge num ${auditResult.summary.fails === 0 ? 'badge--pass' : 'badge--fail'}`}>
                      Floor FAIL: {auditResult.summary.fails}
                    </span>
                    <span className={`badge num ${auditResult.summary.reflex === 0 ? 'badge--pass' : 'badge--warn'}`}>
                      Reflex Tells: {auditResult.summary.reflex}
                    </span>
                    <span className="badge num">Finish WARN: {auditResult.summary.warns}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Hallmark Score</div>
                    <div className="num" style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', lineHeight: 1 }}>
                      {auditResult.score}/100
                    </div>
                  </div>
                  {auditResult.shareUrl && (
                    <Link href={auditResult.shareUrl} className="btn btn--ghost btn--sm">
                      Mở link chia sẻ báo cáo
                    </Link>
                  )}
                </div>
              </div>

              {auditResult.findings.length === 0 ? (
                <div
                  style={{
                    padding: 20,
                    background: 'var(--pass-bg)',
                    color: 'var(--pass)',
                    borderRadius: 4,
                    fontWeight: 500,
                  }}
                >
                  Tuyệt vời! Không phát hiện bất kỳ lỗi AI-slop nào — vượt qua toàn bộ cổng kiểm định của Hallmark.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--ink)', textAlign: 'left' }}>
                        <th style={{ padding: '10px 8px' }}>Gate</th>
                        <th style={{ padding: '10px 8px' }}>Mức độ</th>
                        <th style={{ padding: '10px 8px' }}>Dòng</th>
                        <th style={{ padding: '10px 8px' }}>Dấu hiệu phát hiện</th>
                        <th style={{ padding: '10px 8px' }}>Cách khắc phục chuẩn Hallmark</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditResult.findings.map((f, idx) => (
                        <tr key={`${f.gate}-${f.line}-${idx}`} style={{ borderBottom: '1px solid var(--rule)' }}>
                          <td className="num" style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)' }}>
                            #{f.gate}
                          </td>
                          <td style={{ padding: '10px 8px' }}>
                            <span
                              className={`badge ${
                                f.grade === 'FAIL'
                                  ? 'badge--fail'
                                  : f.grade === 'REFLEX'
                                  ? 'badge--warn'
                                  : ''
                              }`}
                            >
                              {f.grade}
                            </span>
                          </td>
                          <td className="num" style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)' }}>
                            L{f.line}
                          </td>
                          <td style={{ padding: '10px 8px' }}>{f.evidence}</td>
                          <td style={{ padding: '10px 8px', color: 'var(--ink-2)' }}>{f.fix}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AI PAGE PLAYGROUND */}
      {tab === 'generate' && (
        <div className="studio-playground-grid">
          {/* Left Controls */}
          <form onSubmit={runGenerate} className="sheet" style={{ padding: 20, display: 'grid', gap: 14 }}>
            <h2 style={{ fontSize: '1.35rem' }}>Cấu hình trang cần dựng</h2>

            <label style={{ display: 'grid', gap: 5, fontSize: '0.88rem' }}>
              <span>Tên thương hiệu / sản phẩm (tùy chọn)</span>
              <input
                className="input"
                value={genBrand}
                onChange={(e) => setGenBrand(e.target.value)}
                placeholder="Ví dụ: Xưởng Rang N° 09"
              />
            </label>

            <label style={{ display: 'grid', gap: 5, fontSize: '0.88rem' }}>
              <span>Chọn Theme từ 50 chất liệu Hallmark</span>
              <select className="select" value={genTheme} onChange={(e) => setGenTheme(e.target.value)}>
                {themes.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name} ({t.genre} · {t.paper.band})
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'grid', gap: 5, fontSize: '0.88rem' }}>
              <span>Hành động trọng tâm (Job)</span>
              <select className="select" value={genJob} onChange={(e) => setGenJob(e.target.value)}>
                {JOBS.map((j) => (
                  <option key={j.value} value={j.value}>
                    {j.label}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'grid', gap: 5, fontSize: '0.88rem' }}>
              <span>Mô tả chi tiết nội dung trang</span>
              <textarea
                className="textarea"
                rows={4}
                value={genPrompt}
                onChange={(e) => setGenPrompt(e.target.value)}
                required
              />
            </label>

            <div>
              <button
                type="button"
                onClick={() => setShowKeyBox(!showKeyBox)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'var(--muted)',
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                {showKeyBox ? 'Ẩn cấu hình LLM API Key' : 'Tùy chọn: Nhập OpenAI / Together API Key riêng'}
              </button>

              {showKeyBox && (
                <div
                  style={{
                    marginTop: 10,
                    padding: 12,
                    background: 'var(--paper)',
                    borderRadius: 4,
                    border: '1px solid var(--rule)',
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  <select
                    className="select"
                    value={genProvider}
                    onChange={(e) => setGenProvider(e.target.value as 'together' | 'openai')}
                  >
                    <option value="together">Together AI (Qwen2.5-Coder-32B)</option>
                    <option value="openai">OpenAI (gpt-4o-mini)</option>
                  </select>
                  <input
                    type="password"
                    className="input"
                    value={genApiKey}
                    onChange={(e) => setGenApiKey(e.target.value)}
                    placeholder="Bỏ trống để dùng Hallmark Composer tích hợp sẵn"
                  />
                </div>
              )}
            </div>

            <button type="submit" disabled={generating} className="btn btn--accent">
              {generating ? 'Đang dựng trang & kiểm tra sloplint...' : 'Tạo trang & Lưu lên Supabase'}
            </button>

            {genError && <p style={{ color: 'var(--fail)', fontSize: '0.86rem' }}>{genError}</p>}
          </form>

          {/* Right Live Preview */}
          <div className="sheet" style={{ overflow: 'hidden', minHeight: 620, display: 'grid', gridTemplateRows: 'auto 1fr' }}>
            <div
              style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--rule)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                background: 'var(--paper)',
              }}
            >
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  className={viewport === 'desktop' ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  className={viewport === 'tablet' ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
                >
                  Tablet
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  className={viewport === 'mobile' ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
                >
                  Mobile
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('code')}
                  className={viewport === 'code' ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
                >
                  HTML Code
                </button>
              </div>

              {genResult && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="badge badge--pass num">
                    Sloplint {genResult.lint.score}/100 ({genResult.lint.summary.fails} FAIL)
                  </span>
                  <button type="button" onClick={downloadHtml} className="btn btn--ghost btn--sm">
                    Tải .html
                  </button>
                  {genResult.shareUrl && (
                    <Link href={genResult.shareUrl} className="btn btn--sm">
                      Link chia sẻ
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div
              style={{
                background: '#e5e2dc',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'stretch',
                minHeight: 560,
                padding: viewport === 'desktop' || viewport === 'code' ? 0 : 16,
              }}
            >
              {!genResult ? (
                <div
                  style={{
                    margin: 'auto',
                    textAlign: 'center',
                    padding: 32,
                    maxWidth: 440,
                    color: 'var(--ink-2)',
                  }}
                >
                  <h3 style={{ fontSize: '1.35rem', marginBottom: 8 }}>Khung xem trước trực tiếp</h3>
                  <p style={{ fontSize: '0.92rem' }}>
                    Chọn một trong 50 chất liệu ở cột bên trái và nhấn <strong>Tạo trang & Lưu lên Supabase</strong> để dựng giao diện hoàn chỉnh kèm kiểm định <code>sloplint</code>.
                  </p>
                </div>
              ) : viewport === 'code' ? (
                <textarea
                  readOnly
                  value={genResult.htmlCode}
                  className="textarea textarea--code"
                  style={{ width: '100%', height: 600, border: 'none', borderRadius: 0 }}
                />
              ) : (
                <iframe
                  title={`Generated page: ${genResult.title}`}
                  srcDoc={genResult.htmlCode}
                  style={{
                    width:
                      viewport === 'mobile'
                        ? 390
                        : viewport === 'tablet'
                        ? 768
                        : '100%',
                    height: 620,
                    border: viewport === 'desktop' ? 'none' : '1px solid var(--rule)',
                    background: '#fff',
                    borderRadius: viewport === 'desktop' ? 0 : 6,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
