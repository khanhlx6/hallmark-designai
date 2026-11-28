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
  { value: 'visit', label: 'Visit — café, shop, gallery, studio' },
  { value: 'book', label: 'Book — table, class, appointment' },
  { value: 'buy', label: 'Buy — object, roast, small-batch release' },
  { value: 'try', label: 'Try — CLI, developer tool, library' },
  { value: 'sign up', label: 'Sign up — software product, workspace' },
  { value: 'subscribe', label: 'Subscribe — dispatch, journal, membership' },
  { value: 'hire', label: 'Hire — practice, atelier, consultancy' },
  { value: 'attend', label: 'Attend — screening, concert, residency' },
  { value: 'listen', label: 'Listen — record, radio, podcast' },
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
    initialPrompt ||
      'Small-batch coffee roaster and tasting bar in District 1, Ho Chi Minh City — open 7:30am, weekly single-origin pours'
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
  const [auditUrl, setAuditUrl] = useState('https://www.usehallmark.com');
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
    initialPrompt ||
      'Small-batch coffee roaster and quiet tasting room in Saigon with weekly roast notes, pour-over menu, and Saturday cupping sessions'
  );
  const [genTheme, setGenTheme] = useState(initialTheme || 'atelier');
  const [genJob, setGenJob] = useState('visit');
  const [genProvider, setGenProvider] = useState<'together' | 'openai'>('together');
  const [genApiKey, setGenApiKey] = useState('');
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [viewport, setViewport] = useState<'desktop' | 'mobile' | 'code'>('desktop');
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
      if (!res.ok) throw new Error(json.error || 'Could not deal themes.');
      setDealData(json);
      setReroll(nextReroll);
    } catch (err) {
      setDealError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setDealing(false);
    }
  }

  // Deal an initial hand automatically when opening the Deal tab
  useEffect(() => {
    if (validTab === 'deal') {
      void runDeal(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadSampleFixture(kind: 'slopped' | 'clean') {
    setAuditError(null);
    try {
      const res = await fetch(`/api/audit/sample?kind=${kind}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not load fixture.');
      setAuditMode('code');
      setAuditCode(json.code);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Could not load fixture.');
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
      if (!res.ok) throw new Error(json.error || 'Audit failed.');
      setAuditResult(json);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Audit failed.');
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
      if (!res.ok) throw new Error(json.error || 'Generation failed.');
      setGenResult(json);
      setViewport('desktop');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Generation failed.');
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

  const activeThemeMeta = themes.find((t) => t.slug === genTheme) || themes[0];

  return (
    <div>
      {/* Architectural Header matching usehallmark.com */}
      <section className="page-head">
        <div className="guides guides--l" aria-hidden="true" />
        <div className="guides guides--r" aria-hidden="true" />

        <div
          className="wrap"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 'var(--s-5)',
          }}
        >
          <div>
            <h1>
              {tab === 'deal' && 'Deal a hand.'}
              {tab === 'audit' && 'Check the floor.'}
              {tab === 'generate' && 'Prompt in. Page out.'}
            </h1>
            <p className="lead">
              {tab === 'deal' &&
                'Describe what you are building. Hallmark deals three fitting themes, a layout plan, and real open-licensed photography.'}
              {tab === 'audit' &&
                'Run sloplint against any URL or markup to catch stock AI tells, weak contrast, and spacing drift.'}
              {tab === 'generate' &&
                'Compose a complete, self-contained HTML page on real OKLCH paper and ink tokens, verified by sloplint.'}
            </p>
          </div>

          <div className="seg" role="tablist" aria-label="Studio mode">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'deal'}
              onClick={() => setTab('deal')}
              className="pill"
            >
              Deal themes
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'audit'}
              onClick={() => setTab('audit')}
              className="pill"
            >
              Slop lint
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'generate'}
              onClick={() => setTab('generate')}
              className="pill"
            >
              Build a page
            </button>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 'var(--s-7)' }}>
        {/* ─── TAB 1: DEAL A HAND ──────────────────────────────────────────── */}
        {tab === 'deal' && (
          <div style={{ display: 'grid', gap: 'var(--s-6)' }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runDeal(0);
              }}
              className="surface"
              style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}
            >
              <label className="field">
                <span className="field__label">What are you making? (English or Vietnamese)</span>
                <textarea
                  className="textarea"
                  rows={2}
                  value={dealPrompt}
                  onChange={(e) => setDealPrompt(e.target.value)}
                  placeholder="e.g. Pottery studio in Tay Ho offering wheel-throwing evening classes..."
                />
              </label>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 'var(--s-3)',
                }}
              >
                <label className="field">
                  <span className="field__label">Genre</span>
                  <select className="select" value={dealGenre} onChange={(e) => setDealGenre(e.target.value)}>
                    <option value="auto">Infer from prompt</option>
                    <option value="editorial">Editorial</option>
                    <option value="modern-minimal">Modern minimal</option>
                    <option value="atmospheric">Atmospheric</option>
                    <option value="playful">Playful</option>
                  </select>
                </label>

                <label className="field">
                  <span className="field__label">Page job</span>
                  <select className="select" value={dealJob} onChange={(e) => setDealJob(e.target.value)}>
                    {JOBS.map((j) => (
                      <option key={j.value} value={j.value}>
                        {j.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="submit" disabled={dealing} className="btn">
                  {dealing ? 'Dealing…' : 'Deal three themes'}
                </button>
                {dealData && (
                  <button
                    type="button"
                    disabled={dealing}
                    onClick={() => void runDeal(reroll + 1)}
                    className="btn btn--line"
                  >
                    Deal again
                  </button>
                )}
                {dealData && (
                  <span className="mono num" style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)', marginLeft: 'auto' }}>
                    genre: {dealData.genre} · seed #{dealData.seed}
                  </span>
                )}
                {dealError && <span style={{ color: 'var(--fail)', fontSize: 'var(--text-small)' }}>{dealError}</span>}
              </div>
            </form>

            {dealData && (
              <div style={{ display: 'grid', gap: 'var(--s-6)' }}>
                <div className="grid-3">
                  {dealData.deal.map((t) => (
                    <article
                      key={t.slug}
                      className="surface"
                      style={{ overflow: 'hidden', display: 'grid', gridTemplateRows: 'auto 1fr' }}
                    >
                      <a
                        href={`/themes/${t.slug}/`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'block',
                          aspectRatio: '16 / 10',
                          background: 'var(--paper-2)',
                          borderBottom: '1px solid var(--line)',
                          overflow: 'hidden',
                        }}
                      >
                        <img
                          src={`/assets/desk/${t.slug}.webp`}
                          alt={t.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                        />
                      </a>

                      <div style={{ padding: 'var(--s-4)', display: 'grid', gap: 'var(--s-3)', alignContent: 'space-between' }}>
                        <div style={{ display: 'grid', gap: 'var(--s-2)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                            <h3>{t.name}</h3>
                            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                              {t.genre} · {t.paper.band}
                            </span>
                          </div>
                          <p style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>{t.material}</p>
                        </div>

                        <div style={{ display: 'flex', gap: 'var(--s-2)', paddingTop: 'var(--s-1)' }}>
                          <button
                            type="button"
                            className="btn btn--sm"
                            style={{ flex: 1 }}
                            onClick={() => {
                              setGenPrompt(dealPrompt);
                              setGenTheme(t.slug);
                              setGenJob(dealJob);
                              setTab('generate');
                            }}
                          >
                            Use {t.name}
                          </button>
                          <Link href={`/gallery/${t.slug}`} className="btn btn--line btn--sm">
                            Tokens
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                    gap: 'var(--s-4)',
                  }}
                >
                  <div className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-3)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <h3>Section plan</h3>
                      <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                        theme.mjs draw
                      </span>
                    </div>
                    <pre
                      style={{
                        margin: 0,
                        whiteSpace: 'pre-wrap',
                        fontSize: '0.78rem',
                        color: 'var(--ink-2)',
                        background: 'var(--paper)',
                        padding: 'var(--s-3)',
                        borderRadius: 'var(--r-in)',
                        border: '1px solid var(--line)',
                        lineHeight: 1.55,
                      }}
                    >
                      {dealData.drawPlan}
                    </pre>
                  </div>

                  <div className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-3)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <h3>Verified photography</h3>
                      <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                        755 open-licensed
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
                      {dealData.photos.slice(0, 6).map((p) => (
                        <a
                          key={p.id}
                          href={p.page}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: 'grid', gap: 5 }}
                        >
                          <div
                            style={{
                              aspectRatio: '4 / 3',
                              overflow: 'hidden',
                              borderRadius: 'var(--r-in)',
                              background: 'var(--paper-2)',
                              boxShadow: 'inset 0 0 0 1px var(--line)',
                            }}
                          >
                            <img
                              src={p.file}
                              alt={p.subject}
                              loading="lazy"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              color: 'var(--muted)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {p.author}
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

        {/* ─── TAB 2: SLOP LINT ────────────────────────────────────────────── */}
        {tab === 'audit' && (
          <div style={{ display: 'grid', gap: 'var(--s-5)' }}>
            <form
              onSubmit={runAudit}
              className="surface"
              style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 'var(--s-3)',
                }}
              >
                <div className="seg">
                  <button
                    type="button"
                    aria-selected={auditMode === 'code'}
                    onClick={() => setAuditMode('code')}
                    className="pill"
                  >
                    Paste markup
                  </button>
                  <button
                    type="button"
                    aria-selected={auditMode === 'url'}
                    onClick={() => setAuditMode('url')}
                    className="pill"
                  >
                    Audit URL
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => void loadSampleFixture('slopped')}
                    className="btn btn--line btn--sm"
                  >
                    Load slopped sample
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadSampleFixture('clean')}
                    className="btn btn--line btn--sm"
                  >
                    Load clean sample
                  </button>
                </div>
              </div>

              {auditMode === 'url' ? (
                <label className="field">
                  <span className="field__label">Target URL</span>
                  <input
                    type="url"
                    className="input mono"
                    value={auditUrl}
                    onChange={(e) => setAuditUrl(e.target.value)}
                    placeholder="https://example.com"
                    required
                  />
                </label>
              ) : (
                <label className="field">
                  <span className="field__label">HTML, CSS, or JSX source</span>
                  <textarea
                    className="textarea mono"
                    rows={10}
                    style={{ fontSize: '0.8rem' }}
                    value={auditCode}
                    onChange={(e) => setAuditCode(e.target.value)}
                    placeholder="<!doctype html>… or load a sample fixture above."
                    required
                  />
                </label>
              )}

              <div style={{ display: 'flex', gap: 'var(--s-3)', alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  value={auditScope}
                  onChange={(e) => setAuditScope(e.target.value as 'page' | 'component' | 'app')}
                >
                  <option value="page">Scope: Full page</option>
                  <option value="component">Scope: Component</option>
                  <option value="app">Scope: App view</option>
                </select>

                <button type="submit" disabled={auditing} className="btn">
                  {auditing ? 'Running sloplint…' : 'Run sloplint'}
                </button>

                {auditError && <span style={{ color: 'var(--fail)', fontSize: 'var(--text-small)' }}>{auditError}</span>}
              </div>
            </form>

            {auditResult && (
              <div className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    flexWrap: 'wrap',
                    gap: 'var(--s-4)',
                    paddingBottom: 'var(--s-4)',
                    borderBottom: '1px solid var(--line)',
                  }}
                >
                  <div style={{ display: 'grid', gap: 'var(--s-2)' }}>
                    <h2 style={{ fontSize: '1.65rem' }}>{auditResult.sourceLabel}</h2>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`meta-tag num ${auditResult.summary.fails === 0 ? 'meta-tag--pass' : 'meta-tag--fail'}`}>
                        floor fail: {auditResult.summary.fails}
                      </span>
                      <span className={`meta-tag num ${auditResult.summary.reflex === 0 ? 'meta-tag--pass' : 'meta-tag--warn'}`}>
                        reflex tells: {auditResult.summary.reflex}
                      </span>
                      <span className="meta-tag num">warnings: {auditResult.summary.warns}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--s-4)' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                        score
                      </div>
                      <div
                        className="num"
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '2.5rem',
                          lineHeight: 0.95,
                          letterSpacing: '-0.03em',
                        }}
                      >
                        {auditResult.score}
                        <span style={{ fontSize: '1.1rem', color: 'var(--muted)' }}>/100</span>
                      </div>
                    </div>
                    {auditResult.shareUrl && (
                      <Link href={auditResult.shareUrl} className="btn btn--line btn--sm">
                        Permalink
                      </Link>
                    )}
                  </div>
                </div>

                {auditResult.findings.length === 0 ? (
                  <p style={{ color: 'var(--pass)', fontSize: 'var(--text-small)' }}>
                    Zero findings. Every floor gate and anti-slop check passed.
                  </p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-small)' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--line-2)', textAlign: 'left', color: 'var(--muted)' }}>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>Gate</th>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>Grade</th>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>Line</th>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>Evidence</th>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>Fix</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditResult.findings.map((f, idx) => (
                          <tr key={`${f.gate}-${f.line}-${idx}`} style={{ borderBottom: '1px solid var(--line)' }}>
                            <td className="mono num" style={{ padding: '10px 8px', fontSize: '0.78rem' }}>
                              #{f.gate}
                            </td>
                            <td style={{ padding: '10px 8px' }}>
                              <span
                                className={`meta-tag ${
                                  f.grade === 'FAIL'
                                    ? 'meta-tag--fail'
                                    : f.grade === 'REFLEX'
                                    ? 'meta-tag--warn'
                                    : ''
                                }`}
                              >
                                {f.grade}
                              </span>
                            </td>
                            <td className="mono num" style={{ padding: '10px 8px', fontSize: '0.78rem', color: 'var(--muted)' }}>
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

        {/* ─── TAB 3: BUILD A PAGE ─────────────────────────────────────────── */}
        {tab === 'generate' && (
          <div className="studio-split">
            <form
              onSubmit={runGenerate}
              className="surface"
              style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}
            >
              <label className="field">
                <span className="field__label">Theme ({themes.length} materials)</span>
                <select className="select" value={genTheme} onChange={(e) => setGenTheme(e.target.value)}>
                  {themes.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name} — {t.genre} ({t.paper.band})
                    </option>
                  ))}
                </select>
              </label>

              {activeThemeMeta && (
                <p style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)', marginTop: -6 }}>
                  {activeThemeMeta.material}
                </p>
              )}

              <label className="field">
                <span className="field__label">Name or title (optional)</span>
                <input
                  className="input"
                  value={genBrand}
                  onChange={(e) => setGenBrand(e.target.value)}
                  placeholder="e.g. Atelier N° 09"
                />
              </label>

              <label className="field">
                <span className="field__label">Primary action</span>
                <select className="select" value={genJob} onChange={(e) => setGenJob(e.target.value)}>
                  {JOBS.map((j) => (
                    <option key={j.value} value={j.value}>
                      {j.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="field__label">Prompt</span>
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
                    fontSize: 'var(--text-micro)',
                    color: 'var(--muted)',
                    textDecoration: 'underline',
                    textUnderlineOffset: '0.2em',
                  }}
                >
                  {showKeyBox ? 'Hide custom model key' : 'Optional: bring your own OpenAI / Together key'}
                </button>

                {showKeyBox && (
                  <div
                    style={{
                      marginTop: 10,
                      padding: 12,
                      background: 'var(--paper)',
                      borderRadius: 'var(--r-in)',
                      border: '1px solid var(--line)',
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
                      placeholder="Leave blank for built-in Hallmark composer"
                    />
                  </div>
                )}
              </div>

              <button type="submit" disabled={generating} className="btn">
                {generating ? 'Composing & linting…' : 'Compose page'}
              </button>

              {genError && <p style={{ color: 'var(--fail)', fontSize: 'var(--text-small)' }}>{genError}</p>}
            </form>

            {/* Live Browser Frame — shows selected theme specimen until composed */}
            <div className="frame">
              <div className="frame__bar">
                <div className="seg">
                  <button
                    type="button"
                    aria-selected={viewport === 'desktop'}
                    onClick={() => setViewport('desktop')}
                    className="pill"
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    aria-selected={viewport === 'mobile'}
                    onClick={() => setViewport('mobile')}
                    className="pill"
                  >
                    Phone
                  </button>
                  {genResult && (
                    <button
                      type="button"
                      aria-selected={viewport === 'code'}
                      onClick={() => setViewport('code')}
                      className="pill"
                    >
                      HTML
                    </button>
                  )}
                </div>

                <span className="frame__url">
                  {genResult
                    ? `${genResult.theme.name} · sloplint ${genResult.lint.score}/100`
                    : `Reference specimen · /themes/${genTheme}/`}
                </span>

                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {genResult ? (
                    <>
                      <button type="button" onClick={downloadHtml} className="btn btn--line btn--sm">
                        Download .html
                      </button>
                      {genResult.shareUrl && (
                        <Link href={genResult.shareUrl} className="btn btn--sm">
                          Share
                        </Link>
                      )}
                    </>
                  ) : (
                    <a
                      href={`/themes/${genTheme}/`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn--line btn--sm"
                    >
                      Open specimen
                    </a>
                  )}
                </div>
              </div>

              <div
                style={{
                  background: 'var(--paper-2)',
                  display: 'flex',
                  justifyContent: 'center',
                  minHeight: 620,
                  padding: viewport === 'mobile' ? 'var(--s-4)' : 0,
                }}
              >
                {genResult && viewport === 'code' ? (
                  <textarea
                    readOnly
                    value={genResult.htmlCode}
                    className="textarea mono"
                    style={{
                      width: '100%',
                      height: 620,
                      border: 'none',
                      borderRadius: 0,
                      fontSize: '0.78rem',
                      background: 'var(--paper)',
                    }}
                  />
                ) : (
                  <iframe
                    title={genResult ? genResult.title : `${genTheme} specimen`}
                    srcDoc={genResult ? genResult.htmlCode : undefined}
                    src={genResult ? undefined : `/themes/${genTheme}/`}
                    style={{
                      width: viewport === 'mobile' ? 392 : '100%',
                      height: 620,
                      border: viewport === 'mobile' ? '1px solid var(--line-2)' : 'none',
                      borderRadius: viewport === 'mobile' ? 16 : 0,
                      background: 'var(--paper)',
                      boxShadow: viewport === 'mobile' ? 'var(--shadow-card)' : 'none',
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
