'use client';

import Link from 'next/link';
import { useMemo, useState, type CSSProperties } from 'react';
import { FONTZZ_MCP_URL, type FontzzGroup } from '@/lib/fontzz/mcp-client';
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
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(READER_CURATED_SLUGS);
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [rpcOutput, setRpcOutput] = useState<string>('');
  const [rpcLoading, setRpcLoading] = useState<boolean>(false);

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
              url: mcpUrl,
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
      code: `claude mcp add --transport http game9k-themes ${mcpUrl}\nclaude mcp add --transport http fontzz-fonts ${FONTZZ_MCP_URL}`,
    },
    cursor: {
      label: 'Cursor / Windsurf',
      code: JSON.stringify(
        {
          mcpServers: {
            'game9k-themes': {
              url: mcpUrl,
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
      code: `# ~/.codex/config.toml\n[mcp_servers.game9k_themes]\nurl = "${mcpUrl}"\n\n[mcp_servers.fontzz_fonts]\nurl = "${FONTZZ_MCP_URL}"`,
    },
    stdio: {
      label: 'Local stdio',
      code: JSON.stringify(
        {
          mcpServers: {
            'game9k-themes': {
              command: 'node',
              args: ['mcp/game9k-mcp-stdio.mjs'],
              env: { GAME9K_MCP_URL: mcpUrl },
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
          `  { key: ${JSON.stringify(p.key)}, label: ${JSON.stringify(p.label)}, bg: ${JSON.stringify(p.bg)}, fg: ${JSON.stringify(p.fg)}, dark: ${p.dark} },`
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
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
          ['list_fontzz_fonts', 'Truy vấn trực tuyến Game9K-Fontzz MCP (36 họ chữ biến thiên WOFF2 + mã @font-face).'],
          ['get_theme', 'Đọc chi tiết thông số OKLCH, font chữ, quy tắc thiết kế và CSS của 1 theme bất kỳ.'],
          ['deal_themes', 'Rút 3 chất liệu phù hợp nhất cho chủ đề bài đọc hoặc sản phẩm.'],
          ['audit_slop', 'Chấm điểm chống AI slop trên HTML / CSS / JSX / TSX.'],
        ]
      : [
          ['list_themes', 'Search & filter all 50 Game9K themes with hex bg / fg / accent swatches for 9K-Highlights.'],
          ['export_9k_highlights_themes', 'Export [data-theme] CSS, lib/settings.ts THEMES entries, and a live runtime MCP bridge.'],
          ['list_fontzz_fonts', 'Query the online Game9K-Fontzz MCP server for 36 variable WOFF2 families & @font-face CSS.'],
          ['get_theme', 'Inspect full OKLCH & hex tokens, font stylesheets, voice, and do-nots for one theme.'],
          ['deal_themes', 'Deal 3 curated themes tailored to an article topic or product prompt.'],
          ['audit_slop', 'Run sloplint anti-slop checks on HTML, CSS, JSX, or TSX markup.'],
        ];

  return (
    <div style={{ display: 'grid', gap: 'var(--s-6)' }}>
      {/* Preload @font-face declarations for live Fontzz specimen cards */}
      <style dangerouslySetInnerHTML={{ __html: allFontzzFaceCss }} />

      {/* Endpoint Bar + Quick Connect */}
      <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-4)' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 'var(--s-4)',
          }}
        >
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
            <div>
              <div className="eyebrow">{m.endpointLabel} (50 Themes)</div>
              <p className="mono" style={{ margin: 'var(--s-1) 0 0', fontSize: 'var(--text-small)' }}>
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
            <div>
              <div className="eyebrow">Game9K-Fontzz MCP (36 Fonts)</div>
              <p className="mono" style={{ margin: 'var(--s-1) 0 0', fontSize: 'var(--text-small)' }}>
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
          <div>
            <h2 style={{ fontSize: 'var(--text-h3)', margin: 0 }}>{m.fontzzTitle}</h2>
            <p style={{ margin: 'var(--s-1) 0 0', color: 'var(--muted)', fontSize: 'var(--text-small)' }}>
              {m.fontzzSub}
            </p>
          </div>
          <span className="meta-tag">
            {fontzzLive ? m.fontzzLiveBadge : m.fontzzSeedBadge}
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
          <div className="seg" role="tablist" aria-label="Fontzz groups">
            {(
              [
                ['all', m.fontzzAllGroups],
                ['sans', 'Sans (12)'],
                ['serif', 'Serif (12)'],
                ['display', 'Display (9)'],
                ['mono', 'Mono (3)'],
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

        <div className="mcp-font-grid">
          {visibleFonts.map((f) => {
            const isActive = siteFontSlug === f.slug;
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
                    <strong style={{ fontSize: 'var(--text-small)', color: 'var(--ink)' }}>
                      {f.name}
                    </strong>
                    <span className="mono" style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>
                      {f.group} · {f.style}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontFamily: `"${f.name}", ${f.fallback}`,
                      fontSize: '1.25rem',
                      lineHeight: 1.25,
                      color: 'var(--ink)',
                    }}
                  >
                    {f.sample}
                  </p>

                  <p style={{ margin: 0, fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                    {f.description}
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
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(200px, 260px) 1fr',
                gap: 'var(--s-3)',
                paddingBlock: 'var(--s-2)',
                borderBottom: '1px solid var(--line)',
                alignItems: 'baseline',
              }}
            >
              <code className="mono" style={{ fontSize: 'var(--text-small)', color: 'var(--ink)' }}>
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
