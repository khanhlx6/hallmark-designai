import {
  extractApiKeyFromRequest,
  verifyAndConsumeApiKey,
  type QuotaCheckResult,
} from '@/lib/billing/api-keys';
import { isStarterTheme, STARTER_THEME_SLUGS } from '@/lib/billing/plans';
import {
  fetchFontzzCatalogViaMcp,
  FONTZZ_MCP_URL,
} from '@/lib/fontzz/mcp-client';
import { getAllThemes, getThemeBySlug } from '@/lib/hallmark/catalog';
import {
  auditTarget,
  dealThemes,
  type Game9KGenre,
  type Game9KJob,
} from '@/lib/hallmark/engine';
import { buildSiteAppearanceCss, getSiteThemePreset, SITE_THEME_PRESETS } from '@/lib/theme/site-theme';
import {
  buildHighlightsRuntimeBridgeCode,
  convertPresetToHighlightsPack,
  getAllHighlightsPacks,
  type PolarityMode,
} from './highlights-adapter';

const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

export const MCP_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Authorization, X-API-Key, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
};

interface JsonRpcMessage {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const SERVER_INSTRUCTIONS = `Game9K Theme & Design MCP Server (50 curated OKLCH themes + sloplint anti-slop engine).
Authentication: Pass your Game9K API key (g9k_live_...) via Authorization: Bearer <key>, X-API-Key header, or ?api_key=<key> query parameter. Create a free API key at /dashboard or upgrade to Pro/Lifetime at /pricing.
- Call \`list_themes\` to inspect the 50 themes with hex swatches (\`bg\`, \`fg\`, \`accent\`), genres, and light/dark flags.
- Call \`export_9k_highlights_themes\` to generate exact \`[data-theme="<slug>"]\` CSS custom properties (\`--bg\`, \`--bg-raised\`, \`--bg-sunk\`, \`--bg-pill\`, \`--ink\`, \`--ink-2..4\`, \`--rule\`, \`--hl\`, \`--lens-bg\`, \`--rubric\`, \`--rubric-text\`), \`THEMES\` swatch entries for \`9K-Highlights/lib/settings.ts\`, and a runtime MCP loader module.
- Call \`get_theme\` for a single theme's full markdown design specification, fonts, do-nots, and CSS tokens.
- Call \`deal_themes\` to deal 3 fitting themes for a reading topic, article, or product prompt.
- Call \`audit_slop\` to lint HTML/CSS/JSX/TSX against Game9K's anti-slop gates.`;

export const MCP_TOOLS = [
  {
    name: 'list_themes',
    title: 'List Game9K themes',
    description:
      'Browse and filter all 50 Game9K themes by genre, paper band, dark/light polarity, or keyword query. Includes hex swatches (bg, fg, accent) ready for 9K-Highlights.',
    inputSchema: {
      type: 'object',
      properties: {
        genre: {
          type: 'string',
          enum: ['editorial', 'modern-minimal', 'atmospheric', 'playful'],
          description: 'Filter by design genre.',
        },
        band: {
          type: 'string',
          enum: ['light', 'mid', 'dark'],
          description: 'Filter by native paper lightness band.',
        },
        dark: {
          type: 'boolean',
          description: 'Filter for dark (true) or light (false) ground themes.',
        },
        query: {
          type: 'string',
          description: 'Keyword search across theme name, slug, font face, and material.',
        },
        mode: {
          type: 'string',
          enum: ['native', 'light', 'dark'],
          description: 'Polarity conversion mode (default: native).',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
          default: 50,
          description: 'Maximum themes to return (1-50).',
        },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'get_theme',
    title: 'Get a single Game9K theme',
    description:
      'Retrieve the complete specification of one Game9K theme (slug), including OKLCH & hex tokens, font stylesheets, voice/do-nots, and ready-to-use CSS for 9K-Highlights or general web apps.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Theme slug (e.g. "atelier", "furrow", "dusk", "kiln", "vellum", "cobalt").',
        },
        mode: {
          type: 'string',
          enum: ['native', 'light', 'dark'],
          description: 'Force light or dark polarity, or keep native.',
        },
      },
      required: ['slug'],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'export_9k_highlights_themes',
    title: 'Export themes for 9K-Highlights',
    description:
      'Generate ready-to-use theme packs specifically formatted for khanhlegood2/9K-Highlights: [data-theme="<slug>"] CSS blocks matching app/globals.css, THEMES swatch array entries for lib/settings.ts, CSS variable maps, font URLs, and an optional runtime MCP bridge.',
    inputSchema: {
      type: 'object',
      properties: {
        slugs: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Theme slugs to export (e.g. ["atelier", "furrow", "dusk", "kiln"]), or ["all"] for all 50 themes.',
        },
        genre: {
          type: 'string',
          enum: ['editorial', 'modern-minimal', 'atmospheric', 'playful'],
          description: 'Optional genre filter when slugs is ["all"] or omitted.',
        },
        dark: {
          type: 'boolean',
          description: 'Optional dark/light filter.',
        },
        query: {
          type: 'string',
          description: 'Optional search filter.',
        },
        mode: {
          type: 'string',
          enum: ['native', 'light', 'dark'],
          description: 'Polarity mode: keep native, or convert all selected themes to light or dark.',
        },
        includeRuntimeBridge: {
          type: 'boolean',
          description: 'Include a drop-in lib/game9k-themes.ts TypeScript client for 9K-Highlights.',
        },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'deal_themes',
    title: 'Deal 3 fitting Game9K themes',
    description:
      'Given an article topic, reading mood, or product description, deal 3 curated Game9K themes with layout plan and 9K-Highlights CSS packs.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Topic, reading mood, or product description.',
        },
        genre: {
          type: 'string',
          enum: ['editorial', 'modern-minimal', 'atmospheric', 'playful'],
          description: 'Optional genre override.',
        },
        job: {
          type: 'string',
          enum: ['visit', 'buy', 'book', 'subscribe', 'try', 'sign up', 'hire', 'attend', 'listen'],
          description: 'Optional primary action.',
        },
      },
      required: ['prompt'],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'audit_slop',
    title: 'Run Game9K sloplint',
    description:
      'Lint HTML, CSS, JSX, or TSX code against Game9K anti-slop rules (contrast floor, token discipline, 4px spacing scale, AI tell detection).',
    inputSchema: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'HTML, CSS, JSX, or TSX source code to audit.',
        },
        scope: {
          type: 'string',
          enum: ['page', 'component', 'app'],
          default: 'component',
          description: 'Audit scope (page, component, or app).',
        },
      },
      required: ['code'],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'list_fontzz_fonts',
    title: 'List Game9K-Fontzz variable fonts (via Fontzz MCP)',
    description:
      'Query the online Game9K-Fontzz MCP server (https://game9k-fontzz.vercel.app/mcp) for variable WOFF2 font families (sans, serif, display, mono) and ready-to-paste @font-face CSS.',
    inputSchema: {
      type: 'object',
      properties: {
        group: {
          type: 'string',
          enum: ['sans', 'serif', 'display', 'mono'],
          description: 'Optional typeface category filter.',
        },
        query: {
          type: 'string',
          description: 'Optional search keyword across name, style, or description.',
        },
      },
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: true,
      openWorldHint: true,
    },
  },
];

function getBaseOrigin(originHint?: string): string {
  if (originHint && /^https?:\/\//i.test(originHint)) {
    return originHint.replace(/\/+$/, '');
  }
  return 'https://game9k-theme.vercel.app';
}

export function getMcpResources(originHint?: string) {
  const base = getBaseOrigin(originHint);
  return [
    {
      uri: 'game9k://themes/catalog.json',
      name: 'All 50 Game9K Themes Catalog (JSON)',
      description:
        'Complete metadata, OKLCH tokens, hex swatches, and fonts for all 50 Game9K themes.',
      mimeType: 'application/json',
    },
    {
      uri: 'game9k://9k-highlights/themes.css',
      name: '9K-Highlights 50-Theme Stylesheet (CSS)',
      description:
        'Drop-in [data-theme="<slug>"] CSS stylesheet mapped to 9K-Highlights custom properties (--bg, --ink, --rubric, --lens-bg, --hl).',
      mimeType: 'text/css',
    },
    {
      uri: 'game9k://9k-highlights/themes.json',
      name: '9K-Highlights Theme Swatches & Variables (JSON)',
      description:
        'All 50 themes structured for 9K-Highlights SettingsMenu.tsx & lib/settings.ts.',
      mimeType: 'application/json',
    },
    {
      uri: 'game9k://9k-highlights/bridge.ts',
      name: '9K-Highlights Runtime MCP Theme Bridge (TypeScript)',
      description: `Drop-in TypeScript helper for khanhlegood2/9K-Highlights to load & apply themes live from ${base}/mcp.`,
      mimeType: 'text/typescript',
    },
  ];
}

export const MCP_PROMPTS = [
  {
    name: 'add_themes_to_9k_highlights',
    title: 'Integrate Game9K MCP themes into 9K-Highlights',
    description:
      'Step-by-step instructions and ready-made code for adding a live Game9K MCP theme picker inside khanhlegood2/9K-Highlights (lib/settings.ts + components/ui/SettingsMenu.tsx + app/layout.tsx).',
    arguments: [
      {
        name: 'slugs',
        description:
          'Comma-separated theme slugs (e.g. "atelier,furrow,vellum,dusk,kiln,cobalt") or "all" (default: "all").',
        required: false,
      },
    ],
  },
  {
    name: 'apply_game9k_theme',
    title: 'Apply a Game9K theme to a web project',
    description:
      'Restyle a page or component using a chosen Game9K theme with strict OKLCH paper/ink tokens and zero AI slop.',
    arguments: [
      {
        name: 'slug',
        description: 'Theme slug (e.g. "atelier", "furrow", "dusk").',
        required: true,
      },
    ],
  },
];

function toolTextResult(text: string, structuredContent?: Record<string, unknown>) {
  return {
    content: [{ type: 'text', text }],
    ...(structuredContent ? { structuredContent } : {}),
  };
}

function toolErrorResult(text: string) {
  return {
    content: [{ type: 'text', text }],
    isError: true,
  };
}

function normalizePolarity(raw: unknown): PolarityMode {
  if (raw === 'light' || raw === 'dark' || raw === 'native') return raw;
  return 'native';
}

function handleListThemes(args: Record<string, unknown>, quota?: QuotaCheckResult) {
  const mode = normalizePolarity(args.mode);
  const genre = typeof args.genre === 'string' ? args.genre : undefined;
  const band = typeof args.band === 'string' ? args.band : undefined;
  const darkFilter = typeof args.dark === 'boolean' ? args.dark : undefined;
  const query = typeof args.query === 'string' ? args.query.trim().toLowerCase() : '';
  const limit =
    typeof args.limit === 'number' && args.limit >= 1 && args.limit <= 50
      ? Math.floor(args.limit)
      : 50;

  const catalogMap = new Map(getAllThemes().map((t) => [t.slug, t]));
  const isPro = Boolean(quota?.isPro);

  const items = SITE_THEME_PRESETS.map((preset) => {
    const pack = convertPresetToHighlightsPack(preset, mode);
    const cat = catalogMap.get(preset.slug);
    const starter = isStarterTheme(preset.slug);
    return {
      slug: preset.slug,
      key: pack.key,
      name: preset.name,
      label: pack.label,
      tier: starter ? 'starter' : 'pro',
      unlocked: isPro || starter,
      genre: preset.genre,
      band: preset.band,
      dark: pack.dark,
      bg: pack.bg,
      fg: pack.fg,
      accent: pack.accent,
      oklch: pack.oklch,
      displayFont: cat?.display.face ?? preset.fontDisplay ?? '',
      material: cat?.material ?? '',
      keywords: cat?.keywords ?? [],
      fontUrls: preset.fontUrls,
    };
  })
    .filter((item) => {
      if (genre && item.genre !== genre) return false;
      if (band && item.band !== band) return false;
      if (typeof darkFilter === 'boolean' && item.dark !== darkFilter) return false;
      if (query) {
        const hay = `${item.name} ${item.slug} ${item.genre} ${item.displayFont} ${item.material} ${item.keywords.join(' ')}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    })
    .slice(0, limit);

  const summaryLines = [
    `Found ${items.length} Game9K theme(s) (mode: ${mode}, plan: ${quota?.plan ?? 'free'}, quota today: ${quota?.dailyUsed ?? 0}/${quota?.dailyLimit ?? 30}):`,
    ...items.map(
      (t) =>
        `- ${t.slug} ("${t.label}") [${t.unlocked ? 'UNLOCKED' : 'PRO'}] · ${t.genre} · ${t.dark ? 'dark' : 'light'} · bg ${t.bg} / fg ${t.fg} / accent ${t.accent} · ${t.displayFont}`
    ),
  ];

  return toolTextResult(summaryLines.join('\n'), {
    count: items.length,
    mode,
    plan: quota?.plan ?? 'free',
    themes: items,
  });
}

function handleGetTheme(
  args: Record<string, unknown>,
  quota?: QuotaCheckResult,
  originHint?: string
) {
  const slug = typeof args.slug === 'string' ? args.slug.trim().toLowerCase() : '';
  if (!slug) return toolErrorResult('Provide a theme `slug` (e.g. "atelier", "furrow", "dusk").');

  const preset = getSiteThemePreset(slug);
  const detail = getThemeBySlug(slug);
  if (!preset || !detail) {
    return toolErrorResult(
      `Unknown theme slug "${slug}". Call \`list_themes\` to view all 50 valid slugs.`
    );
  }

  if (!quota?.isPro && !isStarterTheme(slug)) {
    const base = getBaseOrigin(originHint);
    return toolErrorResult(
      `Theme "${detail.name}" (${slug}) is part of the 40 Pro Themes collection. Your current API key is on the Free plan (which unlocks 10 Starter themes: ${STARTER_THEME_SLUGS.join(', ')}). Upgrade to Pro Monthly or Lifetime at ${base}/pricing to unlock all 50 themes and 36 commercial Vietnamese Fontzz fonts.`
    );
  }

  const mode = normalizePolarity(args.mode);
  const pack = convertPresetToHighlightsPack(preset, mode);
  const game9kCss = buildSiteAppearanceCss(
    preset,
    mode === 'native' ? (pack.dark ? 'dark' : 'light') : mode
  );

  const text = [
    `# ${detail.name} (${detail.slug})`,
    `Genre: ${detail.genre} · Posture: ${detail.posture} · Ground: ${pack.dark ? 'dark' : 'light'}`,
    `Material: ${detail.material}`,
    `Swatches (hex): bg=${pack.bg}, fg=${pack.fg}, accent=${pack.accent}`,
    `Fonts: ${preset.fontUrls.join(', ') || 'System / bundled'}`,
    '',
    '## 9K-Highlights [data-theme] CSS',
    '```css',
    pack.cssBlock,
    '```',
    '',
    '## 9K-Highlights lib/settings.ts Swatch Entry',
    '```ts',
    JSON.stringify(pack.settingsEntry, null, 2),
    '```',
    '',
    '## Original Game9K Reference Tokens',
    '```css',
    detail.tokensCss,
    '```',
  ].join('\n');

  return toolTextResult(text, {
    slug: detail.slug,
    name: detail.name,
    genre: detail.genre,
    posture: detail.posture,
    summary: detail.summary,
    material: detail.material,
    voice: detail.voice,
    doNots: detail.doNots,
    highlights: pack,
    game9kSiteCss: game9kCss,
    tokensCss: detail.tokensCss,
    fontLinksHtml: detail.fontLinksHtml,
  });
}

function handleExportHighlightsThemes(
  args: Record<string, unknown>,
  originHint?: string,
  quota?: QuotaCheckResult
) {
  const mode = normalizePolarity(args.mode);
  const rawSlugs = Array.isArray(args.slugs)
    ? args.slugs.filter((s): s is string => typeof s === 'string').map((s) => s.trim().toLowerCase())
    : ['all'];
  const selectAll = rawSlugs.length === 0 || rawSlugs.includes('all') || rawSlugs.includes('*');
  const genre = typeof args.genre === 'string' ? args.genre : undefined;
  const darkFilter = typeof args.dark === 'boolean' ? args.dark : undefined;
  const query = typeof args.query === 'string' ? args.query.trim().toLowerCase() : '';
  const includeBridge = args.includeRuntimeBridge !== false;
  const isPro = Boolean(quota?.isPro);
  const base = getBaseOrigin(originHint);

  if (!isPro && !selectAll) {
    const locked = rawSlugs.filter((s) => !isStarterTheme(s));
    if (locked.length > 0) {
      return toolErrorResult(
        `Pro themes requested on Free plan (${locked.join(', ')}). Free API keys unlock the 10 Starter themes (${STARTER_THEME_SLUGS.join(', ')}). Upgrade to Pro Monthly or Lifetime at ${base}/pricing to export all 50 themes.`
      );
    }
  }

  const catalogMap = new Map(getAllThemes().map((t) => [t.slug, t]));

  let presets = selectAll
    ? isPro
      ? SITE_THEME_PRESETS
      : SITE_THEME_PRESETS.filter((p) => isStarterTheme(p.slug))
    : rawSlugs
        .map((s) => getSiteThemePreset(s))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (!presets.length) {
    return toolErrorResult(
      'None of the requested theme slugs matched. Pass `slugs: ["all"]` or valid slugs from `list_themes`.'
    );
  }

  let packs = presets.map((p) => convertPresetToHighlightsPack(p, mode));

  if (genre) packs = packs.filter((p) => p.genre === genre);
  if (typeof darkFilter === 'boolean') packs = packs.filter((p) => p.dark === darkFilter);
  if (query) {
    packs = packs.filter((p) => {
      const cat = catalogMap.get(p.slug);
      const hay = `${p.label} ${p.slug} ${p.genre} ${cat?.material ?? ''} ${(cat?.keywords ?? []).join(' ')}`.toLowerCase();
      return hay.includes(query);
    });
  }

  const combinedCss = packs.map((p) => p.cssBlock).join('\n\n');
  const settingsEntriesTs =
    'export const GAME9K_MCP_THEMES = [\n' +
    packs
      .map(
        (p) =>
          `  { key: ${JSON.stringify(p.key)}, label: ${JSON.stringify(p.label)}, bg: ${JSON.stringify(p.bg)}, fg: ${JSON.stringify(p.fg)}, dark: ${p.dark} },`
      )
      .join('\n') +
    '\n] as const;';

  const mcpUrl = `${getBaseOrigin(originHint)}/mcp`;
  const bridgeCode = includeBridge ? buildHighlightsRuntimeBridgeCode(mcpUrl) : undefined;

  const text = [
    `Exported ${packs.length} Game9K theme(s) for 9K-Highlights (mode: ${mode}).`,
    '',
    '### 1. Paste into `app/globals.css` (or load dynamically via runtime bridge):',
    '```css',
    combinedCss,
    '```',
    '',
    '### 2. Swatch entries for `lib/settings.ts` (`THEMES`):',
    '```ts',
    settingsEntriesTs,
    '```',
    ...(bridgeCode
      ? [
          '',
          '### 3. Optional Runtime MCP Bridge (`lib/game9k-themes.ts` in 9K-Highlights):',
          '```ts',
          bridgeCode,
          '```',
        ]
      : []),
  ].join('\n');

  return toolTextResult(text, {
    count: packs.length,
    mode,
    mcpEndpoint: mcpUrl,
    combinedCss,
    settingsEntriesTs,
    ...(bridgeCode ? { runtimeBridgeTs: bridgeCode } : {}),
    themes: packs,
  });
}

function handleDealThemes(args: Record<string, unknown>) {
  const prompt = typeof args.prompt === 'string' ? args.prompt.trim() : '';
  if (!prompt) return toolErrorResult('Provide a non-empty `prompt`.');

  const genre =
    typeof args.genre === 'string' &&
    ['editorial', 'modern-minimal', 'atmospheric', 'playful'].includes(args.genre)
      ? (args.genre as Game9KGenre)
      : undefined;
  const job = typeof args.job === 'string' ? (args.job as Game9KJob) : undefined;

  const dealt = dealThemes({ prompt, genre, job });
  const enriched = dealt.deal.map((d) => {
    const preset = getSiteThemePreset(d.slug);
    const highlights = preset ? convertPresetToHighlightsPack(preset, 'native') : null;
    return {
      slug: d.slug,
      name: d.name,
      genre: d.genre,
      fit: d.fit,
      hits: d.hits,
      material: d.material,
      highlights,
    };
  });

  const lines = [
    `Dealt 3 Game9K themes for "${prompt}" (inferred genre: ${dealt.genre}):`,
    ...enriched.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.slug}) — ${item.highlights?.dark ? 'dark' : 'light'} · bg ${item.highlights?.bg} / fg ${item.highlights?.fg} / accent ${item.highlights?.accent}\n   ${item.material}`
    ),
  ];

  return toolTextResult(lines.join('\n'), {
    genre: dealt.genre,
    job: dealt.job,
    drawPlan: dealt.drawPlan,
    deals: enriched,
  });
}

async function handleAuditSlop(args: Record<string, unknown>) {
  const code = typeof args.code === 'string' ? args.code : '';
  if (!code.trim()) return toolErrorResult('Provide `code` to run sloplint.');
  const scope =
    args.scope === 'page' || args.scope === 'component' || args.scope === 'app'
      ? args.scope
      : 'component';

  const result = await auditTarget({ mode: 'code', code, scope });
  const text = [
    `sloplint (${scope}): score ${result.score}/100 · ${result.summary.fails} FAIL · ${result.summary.reflex} REFLEX · ${result.summary.warns} WARN`,
    ...result.findings
      .slice(0, 25)
      .map(
        (f) =>
          `- [${f.grade}] ${f.gate}${f.line ? ` (line ${f.line})` : ''}: ${f.evidence} -> Fix: ${f.fix}`
      ),
  ].join('\n');

  return toolTextResult(text, {
    score: result.score,
    summary: result.summary,
    findings: result.findings,
  });
}

async function handleListFontzzFonts(args: Record<string, unknown>) {
  const group = typeof args.group === 'string' ? args.group : '';
  const query = typeof args.query === 'string' ? args.query.trim().toLowerCase() : '';
  const catalog = await fetchFontzzCatalogViaMcp(FONTZZ_MCP_URL);
  const filtered = catalog.fonts.filter((f) => {
    if (group && f.group !== group) return false;
    if (query) {
      const hay = `${f.name} ${f.slug} ${f.style} ${f.description}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const summary = [
    `Game9K-Fontzz MCP (${catalog.endpoint}) — ${filtered.length} variable WOFF2 families:`,
    ...filtered.map(
      (f) => `- ${f.name} (${f.slug}) [${f.group} · ${f.style}]: ${f.fontUrl}`
    ),
  ].join('\n');

  return toolTextResult(summary, {
    endpoint: catalog.endpoint,
    live: catalog.live,
    count: filtered.length,
    fonts: filtered,
  });
}

function handleResourceRead(uri: string, originHint?: string) {
  const mcpUrl = `${getBaseOrigin(originHint)}/mcp`;

  if (uri === 'game9k://themes/catalog.json') {
    const packs = getAllHighlightsPacks('native');
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify({ count: packs.length, themes: packs }, null, 2),
        },
      ],
    };
  }

  if (uri === 'game9k://9k-highlights/themes.css') {
    const css = getAllHighlightsPacks('native')
      .map((p) => p.cssBlock)
      .join('\n\n');
    return {
      contents: [{ uri, mimeType: 'text/css', text: css }],
    };
  }

  if (uri === 'game9k://9k-highlights/themes.json') {
    const packs = getAllHighlightsPacks('native');
    return {
      contents: [
        {
          uri,
          mimeType: 'application/json',
          text: JSON.stringify({ mcpEndpoint: mcpUrl, count: packs.length, themes: packs }, null, 2),
        },
      ],
    };
  }

  if (uri === 'game9k://9k-highlights/bridge.ts') {
    return {
      contents: [
        {
          uri,
          mimeType: 'text/typescript',
          text: buildHighlightsRuntimeBridgeCode(mcpUrl),
        },
      ],
    };
  }

  const slugMatch = /^game9k:\/\/themes\/([a-z0-9-]+)$/i.exec(uri);
  if (slugMatch) {
    const slug = slugMatch[1].toLowerCase();
    const detail = getThemeBySlug(slug);
    const preset = getSiteThemePreset(slug);
    if (detail && preset) {
      const pack = convertPresetToHighlightsPack(preset, 'native');
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify({ detail, highlights: pack }, null, 2),
          },
        ],
      };
    }
  }

  return null;
}

function handlePromptGet(
  name: string,
  args: Record<string, unknown>,
  originHint?: string
) {
  const mcpUrl = `${getBaseOrigin(originHint)}/mcp`;

  if (name === 'add_themes_to_9k_highlights') {
    const rawSlugs = typeof args.slugs === 'string' && args.slugs.trim() ? args.slugs.trim() : 'all';
    const slugList = rawSlugs.split(',').map((s) => s.trim()).filter(Boolean);
    return {
      description: 'Integrate Game9K MCP themes into khanhlegood2/9K-Highlights',
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Connect and integrate Game9K themes from MCP (${mcpUrl}) into this 9K-Highlights repository:`,
              `1. Call the MCP tool \`export_9k_highlights_themes\` with \`slugs: ${JSON.stringify(slugList)}\` and \`includeRuntimeBridge: true\`.`,
              `2. Create \`lib/game9k-themes.ts\` using the returned \`runtimeBridgeTs\` so 9K-Highlights can fetch and apply all 50 Game9K themes live from \`${mcpUrl}\` (plus restore any saved MCP theme on boot).`,
              `3. Extend \`lib/settings.ts\` so \`Settings["theme"]\` accepts Game9K theme keys alongside \`"auto" | "paper" | "sepia" | "snow" | "night" | "ink"\`, and restore \`gloss:game9k-theme\` in \`applySettings\`.`,
              `4. In \`components/ui/SettingsMenu.tsx\` under the "Look" tab, add a "More themes (Game9K)" section that loads themes via \`fetchGame9KThemesFromMcp()\`, renders swatches using the existing \`<Swatch />\` visual language (\`bg\`, \`fg\`, \`dark\`), and applies them with the circular View Transition via \`applyGame9KMcpTheme(theme)\`.`,
            ].join('\n'),
          },
        },
      ],
    };
  }

  if (name === 'apply_game9k_theme') {
    const slug = typeof args.slug === 'string' && args.slug.trim() ? args.slug.trim() : 'atelier';
    return {
      description: `Apply the Game9K "${slug}" theme`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Call \`get_theme\` with \`slug: "${slug}"\`, adopt its paper/ink/accent tokens and font links, follow its Voice & Do-nots, and verify your output with \`audit_slop\` until 0 FAIL / 0 REFLEX / 0 WARN.`,
          },
        },
      ],
    };
  }

  return null;
}

function formatAuthGateError(quota: QuotaCheckResult, originHint?: string): string {
  const base = getBaseOrigin(originHint);
  if (quota.reason === 'missing_key') {
    return [
      'API Key required to execute Game9K MCP tools.',
      `1. Sign in and generate a free API key (g9k_live_...) at ${base}/dashboard`,
      `2. Connect with ?api_key=g9k_live_... (e.g. "${base}/mcp?api_key=g9k_live_...") or pass header "Authorization: Bearer g9k_live_...".`,
      `3. Free keys include 30 calls/day + 10 Starter themes. Upgrade to Pro Monthly or Lifetime at ${base}/pricing for all 50 themes + 36 commercial Vietnamese Fontzz fonts.`,
    ].join('\n');
  }
  if (quota.reason === 'daily_quota_exceeded') {
    return `Daily API quota reached (${quota.dailyUsed}/${quota.dailyLimit} calls today on ${quota.plan} plan). Upgrade to Pro Monthly (5,000 calls/day) or Lifetime (10,000 calls/day) at ${base}/pricing.`;
  }
  if (quota.reason === 'service_unavailable') {
    return 'API key verification service is temporarily unavailable. Please retry in a few seconds.';
  }
  return `Invalid or revoked Game9K API key. Create a new active key at ${base}/dashboard or check your plan at ${base}/pricing.`;
}

async function processRpcMessage(
  msg: JsonRpcMessage,
  originHint?: string,
  rawApiKey?: string | null
): Promise<Record<string, unknown> | null> {
  if (msg.id === undefined || msg.method?.startsWith('notifications/')) {
    return null;
  }

  const ok = (result: unknown) => ({ jsonrpc: '2.0', id: msg.id, result });
  const err = (code: number, message: string) => ({
    jsonrpc: '2.0',
    id: msg.id ?? null,
    error: { code, message },
  });

  const params = (msg.params ?? {}) as Record<string, unknown>;

  switch (msg.method) {
    case 'initialize': {
      const asked = String(params.protocolVersion ?? '');
      const negotiated = PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0];
      return ok({
        protocolVersion: negotiated,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: {
          name: 'game9k-themes',
          title: 'Game9K 50 Themes & Slop Linter MCP',
          version: '2.1.0',
          websiteUrl: getBaseOrigin(originHint),
        },
        instructions: SERVER_INSTRUCTIONS,
      });
    }

    case 'ping':
      return ok({});

    case 'tools/list':
      return ok({ tools: MCP_TOOLS });

    case 'tools/call': {
      const quota = await verifyAndConsumeApiKey(rawApiKey, 'mcp');
      if (!quota.allowed) {
        return ok(toolErrorResult(formatAuthGateError(quota, originHint)));
      }

      const name = String(params.name ?? '');
      const toolArgs = ((params.arguments as Record<string, unknown>) ?? {}) as Record<
        string,
        unknown
      >;
      try {
        if (name === 'list_themes') return ok(handleListThemes(toolArgs, quota));
        if (name === 'get_theme') return ok(handleGetTheme(toolArgs, quota, originHint));
        if (name === 'export_9k_highlights_themes') {
          return ok(handleExportHighlightsThemes(toolArgs, originHint, quota));
        }
        if (name === 'deal_themes') return ok(handleDealThemes(toolArgs));
        if (name === 'audit_slop') return ok(await handleAuditSlop(toolArgs));
        if (name === 'list_fontzz_fonts') return ok(await handleListFontzzFonts(toolArgs));
        return err(-32602, `Unknown tool: ${name}`);
      } catch (e) {
        return ok(
          toolErrorResult(`Tool execution error: ${e instanceof Error ? e.message : String(e)}`)
        );
      }
    }

    case 'resources/list':
      return ok({ resources: getMcpResources(originHint) });

    case 'resources/read': {
      const quota = await verifyAndConsumeApiKey(rawApiKey, 'mcp');
      if (!quota.allowed) {
        return err(-32001, formatAuthGateError(quota, originHint));
      }
      if (!quota.isPro) {
        const base = getBaseOrigin(originHint);
        return err(
          -32002,
          `Full 50-theme resource bundles require a Pro Monthly or Lifetime API key. Upgrade at ${base}/pricing or call list_themes / get_theme for Starter themes.`
        );
      }
      const uri = String(params.uri ?? '');
      const res = handleResourceRead(uri, originHint);
      if (!res) return err(-32602, `Unknown resource URI: ${uri}`);
      return ok(res);
    }

    case 'prompts/list':
      return ok({ prompts: MCP_PROMPTS });

    case 'prompts/get': {
      const quota = await verifyAndConsumeApiKey(rawApiKey, 'mcp');
      if (!quota.allowed) {
        return err(-32001, formatAuthGateError(quota, originHint));
      }
      const name = String(params.name ?? '');
      const promptArgs = ((params.arguments as Record<string, unknown>) ?? {}) as Record<
        string,
        unknown
      >;
      const prompt = handlePromptGet(name, promptArgs, originHint);
      if (!prompt) return err(-32602, `Unknown prompt: ${name}`);
      return ok(prompt);
    }

    default:
      return err(-32601, `Method not found: ${String(msg.method)}`);
  }
}

export async function handleMcpHttpRequest(req: Request): Promise<Response> {
  const originHint = new URL(req.url).origin;
  const rawApiKey = extractApiKeyFromRequest(req);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error: body must be valid JSON-RPC 2.0.' },
      },
      { status: 400, headers: MCP_CORS_HEADERS }
    );
  }

  const isBatch = Array.isArray(body);
  const messages = (isBatch ? body : [body]) as JsonRpcMessage[];

  if (!messages.length || messages.some((m) => typeof m !== 'object' || m === null)) {
    return Response.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Invalid Request: expected JSON-RPC 2.0 object or batch.' },
      },
      { status: 400, headers: MCP_CORS_HEADERS }
    );
  }

  const responses = (
    await Promise.all(messages.map((m) => processRpcMessage(m, originHint, rawApiKey)))
  ).filter((r): r is Record<string, unknown> => r !== null);

  if (responses.length === 0) {
    return new Response(null, { status: 202, headers: MCP_CORS_HEADERS });
  }

  return Response.json(isBatch ? responses : responses[0], {
    status: 200,
    headers: MCP_CORS_HEADERS,
  });
}

export function getMcpDiscoveryPayload(originHint?: string) {
  const base = getBaseOrigin(originHint);
  return {
    name: 'game9k-themes',
    title: 'Game9K 50 Themes & Slop Linter MCP Server',
    version: '2.0.0',
    transport: 'streamable-http',
    protocolVersions: PROTOCOL_VERSIONS,
    endpoints: {
      mcp: `${base}/mcp`,
      apiMcp: `${base}/api/mcp`,
      highlightsRestJson: `${base}/api/themes/highlights?format=json`,
      highlightsRestCss: `${base}/api/themes/highlights?format=css`,
    },
    auth: {
      required: true,
      methods: ['Authorization: Bearer g9k_live_...', 'X-API-Key: g9k_live_...', '?api_key=g9k_live_...'],
      createKeyUrl: `${base}/dashboard`,
      pricingUrl: `${base}/pricing`,
    },
    tools: MCP_TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description })),
    resources: getMcpResources(originHint),
    prompts: MCP_PROMPTS,
  };
}
