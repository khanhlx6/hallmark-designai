'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { SAVED_MCP_KEY_STORAGE } from './ApiKeysPanel';
import {
  buildFontzzAgentPrompt,
  buildHarmonizedStack,
  callFontzzMcpRpc,
  FONTZZ_ALL_ZIP_URL,
  FONTZZ_MCP_URL,
  type FontzzGroup,
} from '@/lib/fontzz/mcp-client';
import type { HighlightsThemePack } from '@/lib/mcp/highlights-adapter';
import { useI18n } from './I18nProvider';
import { useSiteTheme } from './SiteThemeProvider';

type ConnectTab = 'highlights-mcp' | 'claude' | 'cursor' | 'codex' | 'stdio';
type OutputTab = 'bridge' | 'css' | 'settings' | 'rpc';
type GroundFilter = 'all' | 'light' | 'dark';
type FontGroupFilter = 'all' | FontzzGroup;

const READER_CURATED_SLUGS = [
  'atelier',
  'furrow',
  'vellum',
  'newsprint',
  'broadside',
  'dusk',
  'kiln',
  'darkroom',
];

const PREVIEW_WEIGHTS = [100, 300, 400, 500, 700, 900] as const;

export function McpHubClient({
  packs,
  mcpUrl,
  bridgeCode,
}: {
  packs: HighlightsThemePack[];
  mcpUrl: string;
  bridgeCode: string;
}) {
  const { lang, t } = useI18n();
  const { fontzzFonts, fontzzLive, siteFontSlug, setSiteFont } = useSiteTheme();
  const m = t.mcp;

  const [connectTab, setConnectTab] = useState<ConnectTab>('highlights-mcp');
  const [outputTab, setOutputTab] = useState<OutputTab>('bridge');
  const [groundFilter, setGroundFilter] = useState<GroundFilter>('all');
  const [fontGroupFilter, setFontGroupFilter] = useState<FontGroupFilter>('all');
  const [fontWeight, setFontWeight] = useState<number>(400);
  const [fontItalic, setFontItalic] = useState<boolean>(false);
  const [customSample, setCustomSample] = useState<string>('');
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(READER_CURATED_SLUGS);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [rpcOutput, setRpcOutput] = useState<string>('');
  const [rpcLoading, setRpcLoading] = useState<boolean>(false);
  const [fontzzRpcOutput, setFontzzRpcOutput] = useState<string>('');
  const [fontzzRpcLoading, setFontzzRpcLoading] = useState<boolean>(false);
  const [mcpApiKey, setMcpApiKey] = useState<string>('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SAVED_MCP_KEY_STORAGE);
      if (saved) setMcpApiKey(saved);
    } catch {
      // Ignore storage errors
    }
  }, []);

  function updateMcpApiKey(next: string) {
    setMcpApiKey(next);
    try {
      if (next.trim()) {
        window.localStorage.setItem(SAVED_MCP_KEY_STORAGE, next.trim());
      } else {
        window.localStorage.removeItem(SAVED_MCP_KEY_STORAGE);
      }
    } catch {
      // Ignore storage errors
    }
  }

  const authedMcpUrl = useMemo(() => {
    const clean = mcpApiKey.trim();
    return clean ? `${mcpUrl}?api_key=${encodeURIComponent(clean)}` : `${mcpUrl}?api_key=YOUR_G9K_API_KEY`;
  }, [mcpApiKey, mcpUrl]);

  function copyText(key: string, value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? '' : prev));
    }, 1800);
  }

  function toggleSlug(slug: string) {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  const visiblePacks = useMemo(() => {
    return packs.filter((p) => {
      if (groundFilter === 'light') return !p.dark;
      if (groundFilter === 'dark') return p.dark;
      return true;
    });
  }, [packs, groundFilter]);

  const visibleFonts = useMemo(() => {
    if (fontGroupFilter === 'all') return fontzzFonts;
    return fontzzFonts.filter((f) => f.group === fontGroupFilter);
  }, [fontzzFonts, fontGroupFilter]);

  const allFontzzFaceCss = useMemo(
    () => fontzzFonts.map((f) => f.css).join('\n'),
    [fontzzFonts]
  );

  const activePacks = useMemo(() => {
    const chosen = packs.filter((p) => selectedSlugs.includes(p.slug));
    return chosen.length > 0 ? chosen : packs.slice(0, 8);
  }, [packs, selectedSlugs]);

  const connectSnippets: Record<ConnectTab, { label: string; code: string }> = {
    'highlights-mcp': {
      label: '.mcp.json (Themes + Fontzz)',
      code: JSON.stringify(
        {
          mcpServers: {
            'game9k-themes': {
              type: 'http',
              url: authedMcpUrl,
            },
            'fontzz-fonts': {
              type: 'http',
              url: FONTZZ_MCP_URL,
            },
          },
        },
        null,
        2
      ),
    },
    claude: {
      label: 'Claude Code',
      code: `claude mcp add --transport http game9k-themes "${authedMcpUrl}"\nclaude mcp add --transport http fontzz-fonts ${FONTZZ_MCP_URL}`,
    },
    cursor: {
      label: 'Cursor / Windsurf',
      code: JSON.stringify(
        {
          mcpServers: {
            'game9k-themes': {
              url: authedMcpUrl,
            },
            'fontzz-fonts': {
              url: FONTZZ_MCP_URL,
            },
          },
        },
        null,
        2
      ),
    },
    codex: {
      label: 'Codex / OpenCode',
      code: `# ~/.codex/config.toml\n[mcp_servers.game9k_themes]\nurl = "${authedMcpUrl}"\n\n[mcp_servers.fontzz_fonts]\nurl = "${FONTZZ_MCP_URL}"`,
    },
    stdio: {
      label: 'Local stdio',
      code: JSON.stringify(
        {
          mcpServers: {
            'game9k-themes': {
              command: 'node',
              args: ['mcp/game9k-mcp-stdio.mjs'],
              env: { GAME9K_MCP_URL: authedMcpUrl },
            },
          },
        },
        null,
        2
      ),
    },
  };

  const generatedCss = useMemo(
    () => activePacks.map((p) => p.cssBlock).join('\n\n'),
    [activePacks]
  );

  const generatedSettingsTs = useMemo(() => {
    const rows = activePacks
      .map(
        (p) =>
          `  { key: ${JSON.stringify(p.key)}, label: ${JSON.stringify(p.label)}, bg: ${JSON.stringify(p.bg)}, fg: ${JSON.stringify(p.fg)}, dark: ${JSON.stringify(p.dark)} },`
      )
      .join('\n');
    return `// Paste into 9K-Highlights/lib/settings.ts\nexport const GAME9K_MCP_THEMES = [\n${rows}\n] as const;`;
  }, [activePacks]);

  const rpcRequestSnippet = useMemo(
    () =>
      JSON.stringify(
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'export_9k_highlights_themes',
            arguments: {
              slugs:
                selectedSlugs.length === packs.length
                  ? ['all']
                  : activePacks.map((p) => p.slug),
              includeRuntimeBridge: false,
            },
          },
        },
        null,
        2
      ),
    [activePacks, packs.length, selectedSlugs.length]
  );

  async function runLiveMcpCall() {
    setRpcLoading(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (mcpApiKey.trim()) {
        headers.Authorization = `Bearer ${mcpApiKey.trim()}`;
      }
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers,
        body: rpcRequestSnippet,
      });
      const data = await res.json();
      setRpcOutput(JSON.stringify(data, null, 2));
    } catch (e) {
      setRpcOutput(String(e));
    } finally {
      setRpcLoading(false);
    }
  }

  async function runLiveFontzzMcpCall() {
    setFontzzRpcLoading(true);
    try {
      const targetSlugs = siteFontSlug
        ? [siteFontSlug]
        : visibleFonts.slice(0, 3).map((f) => f.slug);
      const data = await callFontzzMcpRpc(
        'tools/call',
        {
          name: 'generate_font_css',
          arguments: { slugs: targetSlugs },
        },
        FONTZZ_MCP_URL
      );
      setFontzzRpcOutput(JSON.stringify(data, null, 2));
    } catch {
      // Server-side proxy fallback when running in restricted network sandboxes
      try {
        const slugParam = siteFontSlug || 'vellum';
        const res = await fetch(`/api/fontzz?slug=${encodeURIComponent(slugParam)}`);
        const data = await res.json();
        setFontzzRpcOutput(JSON.stringify(data, null, 2));
      } catch (inner) {
        setFontzzRpcOutput(String(inner));
      }
    } finally {
      setFontzzRpcLoading(false);
    }
  }

  const currentCode =
    outputTab === 'bridge'
      ? bridgeCode
      : outputTab === 'css'
        ? generatedCss
        : outputTab === 'settings'
          ? generatedSettingsTs
          : rpcOutput || rpcRequestSnippet;

  const toolsSummary =
    lang === 'vi'
      ? [
          ['list_themes', 'Lọc & tìm kiếm 50 theme Game9K kèm mã hex bg / fg / accent cho 9K-Highlights.'],
          ['export_9k_highlights_themes', 'Xuất trọn bộ [data-theme] CSS, mảng THEMES cho lib/settings.ts và cầu nối runtime MCP.'],
          ['list_fontzz_fonts', 'Truy vấn trực tuyến Game9K-Fontzz MCP (36 bộ font biến thiên WOFF2 + mã @font-face).'],
          ['get_theme', 'Đọc chi tiết thông số OKLCH, font chữ, quy tắc thiết kế và CSS của 1 theme bất kỳ.'],
          ['deal_themes', 'Rút 3 chất liệu phù hợp nhất cho chủ đề bài đọc hoặc sản phẩm.'],
          ['audit_slop', 'Chấm điểm chống AI slop trên HTML / CSS / JSX / TSX.'],
          ['Fontzz: list_font_families', 'Duyệt & tìm kiếm 36 bộ font biến thiên WOFF2 trực tiếp trên game9k-fontzz.vercel.app/mcp.'],
          ['Fontzz: get_font_family', 'Lấy chi tiết bộ font, tệp WOFF2, ZIP tải về, bản quyền SIL OFL 1.1 và @font-face.'],
          ['Fontzz: generate_font_css', 'Xuất mã @font-face cho danh sách font đã chọn hoặc toàn bộ ["all"].'],
        ]
      : [
          ['list_themes', 'Search & filter all 50 Game9K themes with hex bg / fg / accent swatches for 9K-Highlights.'],
          ['export_9k_highlights_themes', 'Export [data-theme] CSS, lib/settings.ts THEMES entries, and a live runtime MCP bridge.'],
          ['list_fontzz_fonts', 'Query the online Game9K-Fontzz MCP server for 36 variable WOFF2 families & @font-face CSS.'],
          ['get_theme', 'Inspect full OKLCH & hex tokens, font stylesheets, voice, and do-nots for one theme.'],
          ['deal_themes', 'Deal 3 curated themes tailored to an article topic or product prompt.'],
          ['audit_slop', 'Run sloplint anti-slop checks on HTML, CSS, JSX, or TSX markup.'],
          ['Fontzz: list_font_families', 'Browse & filter all 36 variable WOFF2 font families on game9k-fontzz.vercel.app/mcp.'],
          ['Fontzz: get_font_family', 'Fetch full family metadata, WOFF2 asset URL, ZIP download, weights, and @font-face CSS.'],
          ['Fontzz: generate_font_css', 'Generate hosted @font-face CSS for selected slugs or ["all"].'],
        ];

  return (
    <div style={{ display: 'grid', gap: 'var(--s-6)' }}>
      {/* Preload @font-face declarations for live Fontzz specimen cards */}
      <style dangerouslySetInnerHTML={{ __html: allFontzzFaceCss }} />

      {/* Endpoint Bar + Quick Connect */}
      <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}>
        <div className="auto-grid-md">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--s-3)',
              padding: 'var(--s-3)',
              borderRadius: 'var(--r-in)',
              background: 'var(--paper-2)',
              boxShadow: 'inset 0 0 0 1px var(--line)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div className="eyebrow">{m.endpointLabel} (50 Themes)</div>
              <p className="mono" style={{ margin: 'var(--s-1) 0 0', fontSize: 'var(--text-small)', wordBreak: 'break-all' }}>
                {mcpUrl}
              </p>
            </div>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => copyText('endpoint', mcpUrl)}
            >
              {copiedKey === 'endpoint' ? m.copiedBtn : m.copyBtn}
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--s-3)',
              padding: 'var(--s-3)',
              borderRadius: 'var(--r-in)',
              background: 'var(--paper-2)',
              boxShadow: 'inset 0 0 0 1px var(--line)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div className="eyebrow">Game9K-Fontzz MCP (36 Fonts)</div>
              <p className="mono" style={{ margin: 'var(--s-1) 0 0', fontSize: 'var(--text-small)', wordBreak: 'break-all' }}>
                {FONTZZ_MCP_URL}
              </p>
            </div>
            <button
              type="button"
              className="btn btn--line btn--sm"
              onClick={() => copyText('fontzz-endpoint', FONTZZ_MCP_URL)}
            >
              {copiedKey === 'fontzz-endpoint' ? m.copiedBtn : m.copyBtn}
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--s-2)',
            padding: 'var(--s-3)',
            borderRadius: 'var(--r-in)',
            background: 'var(--paper)',
            border: '1px solid var(--line)',
          }}
        >
          <input
            className="input mono"
            style={{ flex: '1 1 220px', height: 36, fontSize: 'var(--text-micro)' }}
            value={mcpApiKey}
            onChange={(e) => updateMcpApiKey(e.target.value)}
            placeholder={
              lang === 'vi'
                ? 'Dán API Key của bạn (g9k_live_...) để chèn tự động vào lệnh kết nối'
                : 'Paste your API Key (g9k_live_...) to auto-fill connection commands'
            }
          />
          <Link href="/dashboard" className="btn btn--line btn--sm">
            {lang === 'vi' ? 'Lấy API Key miễn phí' : 'Get free API key'}
          </Link>
          <Link href="/pricing" className="btn btn--sm">
            {t.nav.pricing}
          </Link>
        </div>

        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 'var(--s-4)', display: 'grid', gap: 'var(--s-3)' }}>
          <h2 style={{ fontSize: 'var(--text-h3)', margin: 0 }}>{m.connectTitle}</h2>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 'var(--s-2)',
            }}
          >
            <div className="seg" role="tablist" aria-label={m.connectTitle}>
              {(Object.keys(connectSnippets) as ConnectTab[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={connectTab === key}
                  className="pill"
                  onClick={() => setConnectTab(key)}
                >
                  {connectSnippets[key].label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn--line btn--sm"
              onClick={() => copyText('connect', connectSnippets[connectTab].code)}
            >
              {copiedKey === 'connect' ? m.copiedBtn : m.copyBtn}
            </button>
          </div>

          <pre className="mcp-pre">{connectSnippets[connectTab].code}</pre>
        </div>
      </section>

      {/* Interactive 50-Theme Picker for 9K-Highlights */}
      <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 'var(--s-3)',
          }}
        >
          <div>
            <h2 style={{ fontSize: 'var(--text-h3)', margin: 0 }}>{m.pickerTitle}</h2>
            <p style={{ margin: 'var(--s-1) 0 0', color: 'var(--muted)', fontSize: 'var(--text-small)' }}>
              {m.pickerSub}
            </p>
          </div>
          <span className="meta-tag">
            {activePacks.length} / {packs.length} {m.selectedCount}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--s-2)',
          }}
        >
          <div className="seg" role="tablist" aria-label="Filter grounds">
            {(
              [
                ['all', m.filterAll],
                ['light', m.filterLight],
                ['dark', m.filterDark],
              ] as Array<[GroundFilter, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                role="tab"
                aria-selected={groundFilter === val}
                className="pill"
                onClick={() => setGroundFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 'var(--s-2)', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn--line btn--sm"
              onClick={() => setSelectedSlugs(READER_CURATED_SLUGS)}
            >
              {m.selectCurated}
            </button>
            <button
              type="button"
              className="btn btn--line btn--sm"
              onClick={() => setSelectedSlugs(packs.map((p) => p.slug))}
            >
              {m.selectAll}
            </button>
          </div>
        </div>

        <div className="mcp-swatch-grid">
          {visiblePacks.map((p) => {
            const isSelected = selectedSlugs.includes(p.slug);
            const swatchVars = {
              '--sw-bg': p.bg,
              '--sw-fg': p.fg,
              '--sw-pen': p.accent,
            } as CSSProperties;

            return (
              <button
                key={p.slug}
                type="button"
                className="mcp-swatch-btn"
                aria-pressed={isSelected}
                onClick={() => toggleSlug(p.slug)}
              >
                <span className="mcp-swatch-preview" style={swatchVars}>
                  <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span>Aa</span>
                    <span className="mcp-swatch-pen" />
                  </span>
                </span>
                <span style={{ fontSize: 'var(--text-micro)', fontWeight: 500, color: 'var(--ink)' }}>
                  {p.label}
                </span>
                <span className="mono" style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>
                  {p.bg} · {p.dark ? 'dark' : 'light'}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 'var(--s-4)', display: 'grid', gap: 'var(--s-3)' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 'var(--s-2)',
            }}
          >
            <div className="seg" role="tablist" aria-label="Export format">
              {(
                [
                  ['bridge', m.outBridge],
                  ['css', m.outCss],
                  ['settings', m.outSettings],
                  ['rpc', m.outRpc],
                ] as Array<[OutputTab, string]>
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  role="tab"
                  aria-selected={outputTab === val}
                  className="pill"
                  onClick={() => setOutputTab(val)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 'var(--s-2)' }}>
              {outputTab === 'rpc' && (
                <button
                  type="button"
                  className="btn btn--sm"
                  disabled={rpcLoading}
                  onClick={runLiveMcpCall}
                >
                  {rpcLoading ? m.testingRpcBtn : m.testRpcBtn}
                </button>
              )}
              <button
                type="button"
                className="btn btn--line btn--sm"
                onClick={() => copyText('export', currentCode)}
              >
                {copiedKey === 'export' ? m.copiedBtn : m.copyBtn}
              </button>
            </div>
          </div>

          <pre className="mcp-pre">{currentCode}</pre>
        </div>
      </section>

      {/* Section 3: Live Game9K-Fontzz MCP Font Explorer */}
      <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 'var(--s-3)',
          }}
        >
          <div style={{ display: 'grid', gap: 'var(--s-1)' }}>
            <h2 style={{ fontSize: 'var(--text-h3)', margin: 0 }}>{m.fontzzTitle}</h2>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: 'var(--text-small)' }}>
              {m.fontzzSub}
            </p>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: 'var(--text-micro)' }}>
              {m.fontzzCoverageNote}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--s-2)', alignItems: 'center' }}>
            <span className="meta-tag">
              {fontzzLive ? m.fontzzLiveBadge : m.fontzzSeedBadge}
            </span>
            <a
              href={FONTZZ_ALL_ZIP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--line btn--sm"
            >
              {m.fontzzDownloadAll}
            </a>
            <button
              type="button"
              className="btn btn--sm"
              disabled={fontzzRpcLoading}
              onClick={runLiveFontzzMcpCall}
            >
              {fontzzRpcLoading ? m.fontzzTestingRpcBtn : m.fontzzTestRpcBtn}
            </button>
          </div>
        </div>

        {/* Filter Groups + Variable Weight Selector */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--s-3)',
          }}
        >
          <div className="seg" role="tablist" aria-label="Fontzz groups">
            {(
              [
                ['all', m.fontzzAllGroups],
                ['sans', `${m.fontzzGroupSans} (12)`],
                ['serif', `${m.fontzzGroupSerif} (12)`],
                ['display', `${m.fontzzGroupDisplay} (9)`],
                ['mono', `${m.fontzzGroupMono} (3)`],
              ] as Array<[FontGroupFilter, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                role="tab"
                aria-selected={fontGroupFilter === val}
                className="pill"
                onClick={() => setFontGroupFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--s-2)' }}>
            <span style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
              {m.fontzzWeightLabel}:
            </span>
            <div className="seg" role="group" aria-label={m.fontzzWeightLabel}>
              {PREVIEW_WEIGHTS.map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-selected={fontWeight === w}
                  className="pill"
                  onClick={() => setFontWeight(w)}
                >
                  {w}
                </button>
              ))}
            </div>

            <div className="seg" role="group" aria-label="Font style">
              <button
                type="button"
                aria-selected={!fontItalic}
                className="pill"
                onClick={() => setFontItalic(false)}
              >
                {m.fontzzStyleRoman}
              </button>
              <button
                type="button"
                aria-selected={fontItalic}
                className="pill"
                onClick={() => setFontItalic(true)}
              >
                {m.fontzzStyleItalic}
              </button>
            </div>

            <button
              type="button"
              className="btn btn--line btn--sm"
              onClick={() =>
                setCustomSample(
                  'Chữ Việt đủ 74 chữ: ă â đ ê ô ơ ư, ắ ằ ẳ ẵ ặ, ấ ầ ẩ ẫ ậ, ớ ờ ở ỡ ợ, ứ ừ ử ữ ự.'
                )
              }
            >
              {m.fontzzViSampleBtn}
            </button>

            {siteFontSlug && (
              <button
                type="button"
                className="btn btn--line btn--sm"
                onClick={() => setSiteFont('')}
              >
                {m.fontzzResetSite}
              </button>
            )}
          </div>
        </div>

        {/* Live Editable Specimen Input */}
        <input
          type="text"
          className="input"
          value={customSample}
          onChange={(e) => setCustomSample(e.target.value)}
          placeholder={m.fontzzPreviewPlaceholder}
          aria-label={m.fontzzPreviewPlaceholder}
        />

        {fontzzRpcOutput && (
          <pre className="mcp-pre">{fontzzRpcOutput}</pre>
        )}

        <div className="mcp-font-grid">
          {visibleFonts.map((f) => {
            const isActive = siteFontSlug === f.slug;
            const styleLabel = lang === 'vi' ? f.vi.style : f.style;
            const descLabel = lang === 'vi' ? f.vi.description : f.description;
            const specimenText =
              customSample.trim() ||
              (lang === 'vi' ? f.vi.headline : f.sample);
            const groupLabel =
              f.group === 'sans'
                ? m.fontzzGroupSans
                : f.group === 'serif'
                  ? m.fontzzGroupSerif
                  : f.group === 'display'
                    ? m.fontzzGroupDisplay
                    : m.fontzzGroupMono;

            return (
              <article
                key={f.slug}
                className="mcp-font-card"
                data-active={isActive ? 'true' : 'false'}
              >
                <div style={{ display: 'grid', gap: 'var(--s-2)' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      gap: 'var(--s-2)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span
                        aria-hidden="true"
                        style={{
                          width: 8,
                          height: 8,
                          background: f.accent,
                          display: 'inline-block',
                        }}
                      />
                      <strong style={{ fontSize: 'var(--text-small)', color: 'var(--ink)' }}>
                        {f.name}
                      </strong>
                    </span>
                    <span className="mono" style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>
                      {groupLabel} · {styleLabel}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontFamily: buildHarmonizedStack(f),
                      fontWeight,
                      fontStyle: fontItalic ? 'italic' : 'normal',
                      fontOpticalSizing: 'auto',
                      fontVariationSettings: `"wght" ${fontWeight}, "ital" ${fontItalic ? 1 : 0}`,
                      fontSize: '1.25rem',
                      lineHeight: 1.3,
                      color: 'var(--ink)',
                    }}
                  >
                    {specimenText}
                  </p>

                  <p style={{ margin: 0, fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                    {descLabel}
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--s-2)' }}>
                  <button
                    type="button"
                    className={isActive ? 'btn btn--sm' : 'btn btn--line btn--sm'}
                    onClick={() => setSiteFont(isActive ? '' : f.slug)}
                  >
                    {isActive ? m.fontzzAppliedSite : m.fontzzApplySite}
                  </button>
                  <Link
                    href={`/studio?tab=generate&font=${f.slug}`}
                    className="btn btn--line btn--sm"
                  >
                    {m.fontzzUseStudio}
                  </Link>
                  <button
                    type="button"
                    className="btn btn--line btn--sm"
                    onClick={() => copyText(`font-${f.slug}`, f.css)}
                  >
                    {copiedKey === `font-${f.slug}` ? m.copiedBtn : m.fontzzCopyCss}
                  </button>
                  <button
                    type="button"
                    className="btn btn--line btn--sm"
                    onClick={() => copyText(`agent-${f.slug}`, buildFontzzAgentPrompt(f))}
                  >
                    {copiedKey === `agent-${f.slug}` ? m.copiedBtn : m.fontzzGiveAgent}
                  </button>
                  <a
                    href={f.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--line btn--sm"
                  >
                    .zip
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* MCP Tool Catalog */}
      <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-3)' }}>
        <h2 style={{ fontSize: 'var(--text-h3)', margin: 0 }}>{m.toolsHeading}</h2>
        <div style={{ display: 'grid', gap: 'var(--s-2)' }}>
          {toolsSummary.map(([toolName, desc]) => (
            <div
              key={toolName}
              className="mcp-tool-row"
              style={{
                paddingBlock: 'var(--s-2)',
                borderBottom: '1px solid var(--line)',
              }}
            >
              <code className="mono" style={{ fontSize: 'var(--text-small)', color: 'var(--ink)', wordBreak: 'break-word' }}>
                {toolName}
              </code>
              <span style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>{desc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
