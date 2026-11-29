'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { FreeAiProvider, FreeModelOption } from '@/lib/ai/providers';
import { DICTIONARY } from '@/lib/i18n/dictionary';
import type { ThemeIndexItem } from '@/lib/hallmark/catalog';
import { ApplyThemeButton } from './ApplyThemeButton';
import { DownloadAuditJsonButton } from './DownloadAuditJsonButton';
import { useI18n } from './I18nProvider';
import { useSiteTheme } from './SiteThemeProvider';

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

export function StudioClient({
  themes,
  initialModels = [],
  initialProviderLabels = [],
  initialTab,
  initialTheme,
  initialFont,
  initialPrompt,
}: {
  themes: ThemeIndexItem[];
  initialModels?: FreeModelOption[];
  initialProviderLabels?: string[];
  initialTab?: string;
  initialTheme?: string;
  initialFont?: string;
  initialPrompt?: string;
}) {
  const { lang, t } = useI18n();
  const { fontzzFonts, siteFontSlug } = useSiteTheme();
  const router = useRouter();
  const searchParams = useSearchParams();
  const s = t.studio;

  const tabDealRef = useRef<HTMLButtonElement>(null);
  const tabAuditRef = useRef<HTMLButtonElement>(null);
  const tabGenRef = useRef<HTMLButtonElement>(null);

  const rawTabParam = searchParams.get('tab') ?? initialTab;
  const validTab: 'deal' | 'audit' | 'generate' =
    rawTabParam === 'audit' || rawTabParam === 'generate' || rawTabParam === 'deal'
      ? rawTabParam
      : 'deal';

  const [tab, setTab] = useState<'deal' | 'audit' | 'generate'>(validTab);

  // --- DEAL STATE ---
  const [dealPrompt, setDealPrompt] = useState(initialPrompt || s.defaultDealPrompt);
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
  const [auditUrl, setAuditUrl] = useState('https://9k-highlights.vercel.app/');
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
  const [availableModels, setAvailableModels] = useState<FreeModelOption[]>(initialModels);
  const [providerLabels, setProviderLabels] = useState<string[]>(initialProviderLabels);
  const [genModelKey, setGenModelKey] = useState<string>(
    initialModels.length > 0 ? 'auto' : 'composer'
  );
  const [genBrand, setGenBrand] = useState('');
  const [genPrompt, setGenPrompt] = useState(initialPrompt || s.defaultGenPrompt);
  const [genTheme, setGenTheme] = useState(initialTheme || 'atelier');
  const [genFont, setGenFont] = useState(initialFont || siteFontSlug || '');
  const [genJob, setGenJob] = useState('visit');
  const [genProvider, setGenProvider] = useState<FreeAiProvider>('mistral');
  const [genApiKey, setGenApiKey] = useState('');
  const [genCfAccountId, setGenCfAccountId] = useState('');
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

  // Refresh server-configured free models dynamically from /api/models
  useEffect(() => {
    let active = true;
    fetch('/api/models', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { models?: FreeModelOption[] } | null) => {
        if (!active || !data?.models) return;
        setAvailableModels(data.models);
        const labels = Array.from(new Set(data.models.map((m) => m.providerLabel)));
        setProviderLabels(labels);
        setGenModelKey((prev) => {
          if (data.models!.length > 0 && prev === 'composer' && initialModels.length === 0) {
            return 'auto';
          }
          if (data.models!.length === 0 && prev === 'auto') {
            return 'composer';
          }
          return prev;
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groupedModels = useMemo(() => {
    const groups = new Map<string, FreeModelOption[]>();
    for (const model of availableModels) {
      const list = groups.get(model.providerLabel) ?? [];
      list.push(model);
      groups.set(model.providerLabel, list);
    }
    return Array.from(groups.entries());
  }, [availableModels]);

  // Swap untouched default prompts when toggling language
  useEffect(() => {
    const enDeal = DICTIONARY.en.studio.defaultDealPrompt;
    const viDeal = DICTIONARY.vi.studio.defaultDealPrompt;
    if (dealPrompt === enDeal || dealPrompt === viDeal) {
      setDealPrompt(DICTIONARY[lang].studio.defaultDealPrompt);
    }
    const enGen = DICTIONARY.en.studio.defaultGenPrompt;
    const viGen = DICTIONARY.vi.studio.defaultGenPrompt;
    if (genPrompt === enGen || genPrompt === viGen) {
      setGenPrompt(DICTIONARY[lang].studio.defaultGenPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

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

  const urlTheme = searchParams.get('theme');
  const urlFont = searchParams.get('font');
  const urlPrompt = searchParams.get('prompt');

  useEffect(() => {
    setTab(validTab);
  }, [validTab]);

  useEffect(() => {
    if (urlTheme) setGenTheme(urlTheme);
  }, [urlTheme]);

  useEffect(() => {
    if (urlFont !== null) setGenFont(urlFont);
  }, [urlFont]);

  useEffect(() => {
    if (urlPrompt) {
      setDealPrompt(urlPrompt);
      setGenPrompt(urlPrompt);
    }
  }, [urlPrompt]);

  useEffect(() => {
    function onStudioNav(ev: Event) {
      const custom = ev as CustomEvent<{ tab?: 'deal' | 'audit' | 'generate' }>;
      const next = custom.detail?.tab || 'deal';
      setTab(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      requestAnimationFrame(() => {
        const targetRef =
          next === 'audit'
            ? tabAuditRef
            : next === 'generate'
              ? tabGenRef
              : tabDealRef;
        targetRef.current?.focus({ preventScroll: true });
      });
    }
    window.addEventListener('g9k:studio-nav', onStudioNav);
    return () => window.removeEventListener('g9k:studio-nav', onStudioNav);
  }, []);

  useEffect(() => {
    if (tab === 'deal' && !dealData && !dealing) {
      void runDeal(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  function selectStudioTab(
    nextTab: 'deal' | 'audit' | 'generate',
    extra?: { theme?: string }
  ) {
    setTab(nextTab);
    const nextParams = new URLSearchParams(searchParams.toString());
    if (nextTab === 'deal') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', nextTab);
    }
    if (extra?.theme) {
      nextParams.set('theme', extra.theme);
    }
    const qs = nextParams.toString();
    router.replace(qs ? `/studio?${qs}` : '/studio', { scroll: false });
  }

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
          fontSlug: genFont || undefined,
          job: genJob,
          modelKey: genModelKey,
          provider: genApiKey.trim() ? genProvider : undefined,
          apiKey: genApiKey.trim() || undefined,
          cloudflareAccountId:
            genApiKey.trim() && genProvider === 'cloudflare'
              ? genCfAccountId.trim() || undefined
              : undefined,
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

  const activeThemeMeta = themes.find((th) => th.slug === genTheme) || themes[0];

  return (
    <div>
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
              {tab === 'deal' && s.dealTitle}
              {tab === 'audit' && s.auditTitle}
              {tab === 'generate' && s.genTitle}
            </h1>
            <p className="lead">
              {tab === 'deal' && s.dealLead}
              {tab === 'audit' && s.auditLead}
              {tab === 'generate' && s.genLead}
            </p>
          </div>

          <div className="seg" role="tablist" aria-label="Studio mode">
            <button
              ref={tabDealRef}
              type="button"
              role="tab"
              aria-selected={tab === 'deal'}
              onClick={() => selectStudioTab('deal')}
              className="pill"
            >
              {s.tabDeal}
            </button>
            <button
              ref={tabAuditRef}
              type="button"
              role="tab"
              aria-selected={tab === 'audit'}
              onClick={() => selectStudioTab('audit')}
              className="pill"
            >
              {s.tabAudit}
            </button>
            <button
              ref={tabGenRef}
              type="button"
              role="tab"
              aria-selected={tab === 'generate'}
              onClick={() => selectStudioTab('generate')}
              className="pill"
            >
              {s.tabGenerate}
            </button>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ paddingBottom: 'var(--s-7)' }}>
        {/* TAB 1: DEAL A HAND */}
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
                <span className="field__label">{s.whatMaking}</span>
                <textarea
                  className="textarea"
                  rows={2}
                  value={dealPrompt}
                  onChange={(e) => setDealPrompt(e.target.value)}
                  placeholder={s.dealPlaceholder}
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
                  <span className="field__label">{s.genreLabel}</span>
                  <select className="select" value={dealGenre} onChange={(e) => setDealGenre(e.target.value)}>
                    <option value="auto">{s.genreAuto}</option>
                    <option value="editorial">{s.genreEditorial}</option>
                    <option value="modern-minimal">{s.genreMinimal}</option>
                    <option value="atmospheric">{s.genreAtmospheric}</option>
                    <option value="playful">{s.genrePlayful}</option>
                  </select>
                </label>

                <label className="field">
                  <span className="field__label">{s.jobLabel}</span>
                  <select className="select" value={dealJob} onChange={(e) => setDealJob(e.target.value)}>
                    {t.jobs.map((j) => (
                      <option key={j.value} value={j.value}>
                        {j.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="submit" disabled={dealing} className="btn">
                  {dealing ? s.dealingBtn : s.dealBtn}
                </button>
                {dealData && (
                  <button
                    type="button"
                    disabled={dealing}
                    onClick={() => void runDeal(reroll + 1)}
                    className="btn btn--line"
                  >
                    {s.dealAgainBtn}
                  </button>
                )}
                {dealData && (
                  <span className="mono num" style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)', marginLeft: 'auto' }}>
                    {dealData.genre} · #{dealData.seed}
                  </span>
                )}
                {dealError && <span style={{ color: 'var(--fail)', fontSize: 'var(--text-small)' }}>{dealError}</span>}
              </div>
            </form>

            {dealData && (
              <div style={{ display: 'grid', gap: 'var(--s-6)' }}>
                <div className="grid-3">
                  {dealData.deal.map((th, idx) => (
                    <article
                      key={th.slug}
                      className="surface"
                      style={{ overflow: 'hidden', display: 'grid', gridTemplateRows: 'auto 1fr' }}
                    >
                      <a
                        href={`/themes/${th.slug}/`}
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
                          src={`/assets/desk/${th.slug}.webp`}
                          alt={th.name}
                          loading={idx < 3 ? 'eager' : 'lazy'}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
                        />
                      </a>

                      <div style={{ padding: 'var(--s-4)', display: 'grid', gap: 'var(--s-3)', alignContent: 'space-between' }}>
                        <div style={{ display: 'grid', gap: 'var(--s-2)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                            <h3>{th.name}</h3>
                            <span style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                              {th.genre} · {th.paper.band}
                            </span>
                          </div>
                          <p style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>{th.material}</p>
                        </div>

                        <div style={{ display: 'flex', gap: 'var(--s-2)', paddingTop: 'var(--s-1)', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn--sm"
                            style={{ flex: 1 }}
                            onClick={() => {
                              setGenPrompt(dealPrompt);
                              setGenTheme(th.slug);
                              setGenJob(dealJob);
                              selectStudioTab('generate', { theme: th.slug });
                            }}
                          >
                            {s.useTheme} {th.name}
                          </button>
                          <ApplyThemeButton slug={th.slug} compact />
                          <Link href={`/gallery/${th.slug}`} className="btn btn--line btn--sm">
                            {s.tokensBtn}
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
                      <h3>{s.sectionPlan}</h3>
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
                      <h3>{s.verifiedPhotos}</h3>
                      <span style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                        {s.openLicensed}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
                      {dealData.photos.slice(0, 6).map((p) => (
                        <a
                          key={p.id}
                          href={p.page}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: 'grid', gap: 4 }}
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

        {/* TAB 2: SLOP LINT */}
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
                    {s.pasteMarkup}
                  </button>
                  <button
                    type="button"
                    aria-selected={auditMode === 'url'}
                    onClick={() => setAuditMode('url')}
                    className="pill"
                  >
                    {s.auditUrl}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => void loadSampleFixture('slopped')}
                    className="btn btn--line btn--sm"
                  >
                    {s.loadSlopped}
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadSampleFixture('clean')}
                    className="btn btn--line btn--sm"
                  >
                    {s.loadClean}
                  </button>
                </div>
              </div>

              {auditMode === 'url' ? (
                <label className="field">
                  <span className="field__label">{s.targetUrl}</span>
                  <input
                    type="url"
                    className="input mono"
                    value={auditUrl}
                    onChange={(e) => {
                      setAuditUrl(e.target.value);
                      if (auditError) setAuditError(null);
                    }}
                    placeholder="https://9k-highlights.vercel.app/"
                    required
                  />
                </label>
              ) : (
                <label className="field">
                  <span className="field__label">{s.sourceLabel}</span>
                  <textarea
                    className="textarea mono"
                    rows={10}
                    style={{ fontSize: '0.8rem' }}
                    value={auditCode}
                    onChange={(e) => setAuditCode(e.target.value)}
                    placeholder={s.sourcePlaceholder}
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
                  <option value="page">{s.scopePage}</option>
                  <option value="component">{s.scopeComponent}</option>
                  <option value="app">{s.scopeApp}</option>
                </select>

                <button type="submit" disabled={auditing} className="btn">
                  {auditing ? s.runningLint : s.runLint}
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
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`meta-tag num ${auditResult.summary.fails === 0 ? 'meta-tag--pass' : 'meta-tag--fail'}`}>
                        {s.floorFail}: {auditResult.summary.fails}
                      </span>
                      <span className={`meta-tag num ${auditResult.summary.reflex === 0 ? 'meta-tag--pass' : 'meta-tag--warn'}`}>
                        {s.reflexTells}: {auditResult.summary.reflex}
                      </span>
                      <span className="meta-tag num">
                        {s.warnings}: {auditResult.summary.warns}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--s-2)' }}>
                    <div style={{ textAlign: 'right', marginRight: 'var(--s-2)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{s.score}</div>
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
                    <DownloadAuditJsonButton
                      size="sm"
                      audit={{
                        id: auditResult.id,
                        sourceLabel: auditResult.sourceLabel,
                        sourceType: auditMode,
                        scope: auditScope,
                        score: auditResult.score,
                        summary: auditResult.summary,
                        findings: auditResult.findings,
                      }}
                      label={s.downloadJson}
                    />
                    {auditResult.shareUrl && (
                      <Link href={auditResult.shareUrl} className="btn btn--line btn--sm">
                        {s.permalink}
                      </Link>
                    )}
                  </div>
                </div>

                {auditResult.findings.length === 0 ? (
                  <p style={{ color: 'var(--pass)', fontSize: 'var(--text-small)' }}>{s.zeroFindings}</p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-small)' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--line-2)', textAlign: 'left', color: 'var(--muted)' }}>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>{s.colGate}</th>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>{s.colGrade}</th>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>{s.colLine}</th>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>{s.colEvidence}</th>
                          <th style={{ padding: '8px 8px', fontWeight: 500 }}>{s.colFix}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditResult.findings.map((f, idx) => (
                          <tr key={`${f.gate}-${f.line}-${idx}`} style={{ borderBottom: '1px solid var(--line)' }}>
                            <td className="mono num" style={{ padding: '12px 8px', fontSize: '0.78rem' }}>
                              #{f.gate}
                            </td>
                            <td style={{ padding: '12px 8px' }}>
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
                            <td className="mono num" style={{ padding: '12px 8px', fontSize: '0.78rem', color: 'var(--muted)' }}>
                              L{f.line}
                            </td>
                            <td style={{ padding: '12px 8px' }}>{f.evidence}</td>
                            <td style={{ padding: '12px 8px', color: 'var(--ink-2)' }}>{f.fix}</td>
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

        {/* TAB 3: BUILD A PAGE */}
        {tab === 'generate' && (
          <div className="studio-split">
            <form
              onSubmit={runGenerate}
              className="surface"
              style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}
            >
              <label className="field">
                <span className="field__label">
                  {s.themeSelectLabel} ({themes.length} {s.materialsUnit})
                </span>
                <select className="select" value={genTheme} onChange={(e) => setGenTheme(e.target.value)}>
                  {themes.map((th) => (
                    <option key={th.slug} value={th.slug}>
                      {th.name} ({th.genre} · {th.paper.band})
                    </option>
                  ))}
                </select>
              </label>

              {activeThemeMeta && (
                <p style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)', marginTop: -8 }}>
                  {activeThemeMeta.material}
                </p>
              )}

              <label className="field">
                <span className="field__label">{s.fontSelectLabel}</span>
                <select
                  className="select"
                  value={genFont}
                  onChange={(e) => setGenFont(e.target.value)}
                >
                  <option value="">{s.fontThemeDefault}</option>
                  {(
                    [
                      ['sans', t.mcp.fontzzGroupSans],
                      ['serif', t.mcp.fontzzGroupSerif],
                      ['display', t.mcp.fontzzGroupDisplay],
                      ['mono', t.mcp.fontzzGroupMono],
                    ] as const
                  ).map(([group, groupLabel]) => (
                    <optgroup key={group} label={`${groupLabel} · Fontzz MCP`}>
                      {fontzzFonts
                        .filter((f) => f.group === group)
                        .map((f) => (
                          <option key={f.slug} value={f.slug}>
                            {f.name} ({lang === 'vi' ? f.vi.style : f.style})
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="field__label">{s.brandLabel}</span>
                <input
                  className="input"
                  value={genBrand}
                  onChange={(e) => setGenBrand(e.target.value)}
                  placeholder={s.brandPlaceholder}
                />
              </label>

              <label className="field">
                <span className="field__label">{s.primaryAction}</span>
                <select className="select" value={genJob} onChange={(e) => setGenJob(e.target.value)}>
                  {t.jobs.map((j) => (
                    <option key={j.value} value={j.value}>
                      {j.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="field__label">{s.modelSelectLabel}</span>
                <select
                  className="select"
                  value={genModelKey}
                  onChange={(e) => setGenModelKey(e.target.value)}
                >
                  {availableModels.length > 0 && (
                    <option value="auto">{s.modelAuto}</option>
                  )}
                  {groupedModels.map(([providerLabel, models]) => (
                    <optgroup key={providerLabel} label={providerLabel}>
                      {models.map((m) => (
                        <option key={m.key} value={m.key}>
                          {providerLabel} · {m.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <option value="composer">{s.modelComposer}</option>
                </select>
              </label>

              <p style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)', marginTop: -8 }}>
                {providerLabels.length > 0
                  ? `${s.activeProvidersHint} ${providerLabels.join(' · ')}`
                  : s.noServerKeysHint}
              </p>

              <label className="field">
                <span className="field__label">{s.promptLabel}</span>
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
                  {showKeyBox ? s.hideKey : s.showKey}
                </button>

                {showKeyBox && (
                  <div
                    style={{
                      marginTop: 12,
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
                      onChange={(e) => setGenProvider(e.target.value as FreeAiProvider)}
                    >
                      <option value="mistral">Mistral AI (Codestral / Mistral Large)</option>
                      <option value="openrouter">OpenRouter (Nemotron 3 Ultra / Gemma 4 :free)</option>
                      <option value="cloudflare">Cloudflare Workers AI (GPT-OSS 120B / Llama 3.3)</option>
                      <option value="groq">Groq (GPT-OSS 120B / Qwen3 32B)</option>
                      <option value="gemini">Google Gemini (Gemini 3.5 Flash)</option>
                    </select>
                    <input
                      type="password"
                      className="input"
                      value={genApiKey}
                      onChange={(e) => setGenApiKey(e.target.value)}
                      placeholder={s.keyPlaceholder}
                    />
                    {genProvider === 'cloudflare' && (
                      <input
                        className="input"
                        value={genCfAccountId}
                        onChange={(e) => setGenCfAccountId(e.target.value)}
                        placeholder={s.cfAccountPlaceholder}
                      />
                    )}
                  </div>
                )}
              </div>

              <button type="submit" disabled={generating} className="btn">
                {generating ? s.composingBtn : s.composeBtn}
              </button>

              {genError && <p style={{ color: 'var(--fail)', fontSize: 'var(--text-small)' }}>{genError}</p>}
            </form>

            <div className="frame">
              <div className="frame__bar">
                <div className="seg">
                  <button
                    type="button"
                    aria-selected={viewport === 'desktop'}
                    onClick={() => setViewport('desktop')}
                    className="pill"
                  >
                    {s.desktop}
                  </button>
                  <button
                    type="button"
                    aria-selected={viewport === 'mobile'}
                    onClick={() => setViewport('mobile')}
                    className="pill"
                  >
                    {s.phone}
                  </button>
                  {genResult && (
                    <button
                      type="button"
                      aria-selected={viewport === 'code'}
                      onClick={() => setViewport('code')}
                      className="pill"
                    >
                      {s.htmlTab}
                    </button>
                  )}
                </div>

                <span className="frame__url">
                  {genResult
                    ? `${genResult.theme.name} · ${genResult.engine} · sloplint ${genResult.lint.score}/100`
                    : `${s.refSpecimen} · /themes/${genTheme}/`}
                </span>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {genResult ? (
                    <>
                      <button type="button" onClick={downloadHtml} className="btn btn--line btn--sm">
                        {s.downloadHtml}
                      </button>
                      {genResult.shareUrl && (
                        <Link href={genResult.shareUrl} className="btn btn--sm">
                          {s.shareBtn}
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
                      {s.openSpecimen}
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
