export type FontzzGroup = 'sans' | 'serif' | 'display' | 'mono';

export interface FontzzFamilyRecord {
  slug: string;
  name: string;
  group: FontzzGroup;
  style: string;
  description: string;
  sample: string;
  fontUrl: string;
  fallback: string;
  css: string;
}

export const FONTZZ_SITE_URL = 'https://game9k-fontzz.vercel.app';
export const FONTZZ_MCP_URL = 'https://game9k-fontzz.vercel.app/mcp';
export const SITE_FONT_COOKIE = 'g9k_font';

export function normalizeFontzzMcpUrl(raw?: string | null): string {
  const base = (raw || FONTZZ_MCP_URL).trim();
  if (!base) return FONTZZ_MCP_URL;
  return base.replace(/\/MCP\/?$/, '/mcp');
}

function makeSeed(
  slug: string,
  name: string,
  group: FontzzGroup,
  style: string,
  description: string,
  sample: string
): FontzzFamilyRecord {
  const fallback =
    group === 'mono'
      ? 'ui-monospace, monospace'
      : group === 'serif'
        ? 'ui-serif, Georgia, serif'
        : 'system-ui, -apple-system, sans-serif';
  const fontUrl = `${FONTZZ_SITE_URL}/fonts/${slug}.woff2`;
  const css = [
    '@font-face {',
    `  font-family: "${name}";`,
    `  src: url("${fontUrl}") format("woff2");`,
    '  font-style: normal;',
    '  font-weight: 100 900;',
    '  font-display: swap;',
    '}',
  ].join('\n');

  return { slug, name, group, style, description, sample, fontUrl, fallback, css };
}

export const FONTZZ_SEED_CATALOG: FontzzFamilyRecord[] = [
  // Sans (12)
  makeSeed('halden', 'Halden', 'sans', 'Neo-grotesque', 'Neutral, tightly spaced workhorse for interfaces, dashboards and product copy.', 'Clarity is a quiet kind of confidence.'),
  makeSeed('rondel', 'Rondel', 'sans', 'Geometric', 'True circles, sharp apexes and tall ascenders that give it poise.', 'Round numbers, sharp ideas.'),
  makeSeed('tessera', 'Tessera', 'sans', 'Squared grotesque', 'Squared curves and a generous x-height that feel engineered and modern.', 'Built square, designed to move.'),
  makeSeed('alder', 'Alder', 'sans', 'Humanist', 'Pen-angled cuts, gentle contrast and open forms that read warmly at any size.', 'Warm letters for honest words.'),
  makeSeed('mallow', 'Mallow', 'sans', 'Rounded', 'Round ends, a single-story a and a tailed l: friendly without being cute.', 'Soft edges, clear intentions.'),
  makeSeed('strata', 'Strata', 'sans', 'Condensed grotesque', 'Narrow and tall, built for dense dashboards, data tables and tight headlines.', 'More data, same width.'),
  makeSeed('plaza', 'Plaza', 'sans', 'Extended grotesque', 'Wide, planted letterforms for brand marks and hero type.', 'Wide open spaces.'),
  makeSeed('beacon', 'Beacon', 'sans', 'Legible sans', 'Generous spacing, tailed l and serifed I so nothing gets confused.', 'Ill, 1ll and lIl stay clear.'),
  makeSeed('pebble', 'Pebble', 'sans', 'Soft square', 'Rounded squares and round ends, friendly for apps, games and dashboards.', 'Smooth, round, ready.'),
  makeSeed('aurelia', 'Aurelia', 'sans', 'Flared sans', 'Stems that swell gently at their ends, carved-stone elegance without serifs.', 'Quietly carved in stone.'),
  makeSeed('tempo', 'Tempo', 'sans', 'Slanted grotesque', 'Forward-leaning sans with pen-cut ends that adds speed to launches.', 'Faster than yesterday.'),
  makeSeed('cove', 'Cove', 'sans', 'Rounded geometric', 'Perfect circles and round-ended strokes that stay calm at any size.', 'Round the corner, into the light.'),

  // Serif (12)
  makeSeed('ledger', 'Ledger', 'serif', 'Slab serif', 'Sturdy square serifs and an even texture for documentation and reports.', 'Facts, firmly set.'),
  makeSeed('folio', 'Folio', 'serif', 'Text serif', 'Bracketed serifs and calm contrast for essays, long reads and editorial pages.', 'Every word, well placed.'),
  makeSeed('opaline', 'Opaline', 'serif', 'Didone', 'Hairline serifs, ball terminals and fierce contrast for mastheads.', 'Elegance is refusal.'),
  makeSeed('cleft', 'Cleft', 'serif', 'Wedge serif', 'Triangular wedge serifs with a carved, confident voice for headlines.', 'Carved with care.'),
  makeSeed('brioche', 'Brioche', 'serif', 'Soft serif', 'Pillowy rounded serifs and soft ends for cafes and warm brands.', 'Fresh out of the oven.'),
  makeSeed('anvil', 'Anvil', 'serif', 'Geometric slab', 'Circles and heavy square slabs, sturdy as a workshop sign.', 'Built to take a beating.'),
  makeSeed('frontier', 'Frontier', 'serif', 'Condensed Clarendon', 'Tall bracketed slabs with ball ends, a modern poster face.', 'Wanted: one good headline.'),
  makeSeed('quill', 'Quill', 'serif', 'Semi-serif', 'Humanist proportions with pen-like entry serifs on top only.', 'Half serif, all character.'),
  makeSeed('vellum', 'Vellum', 'serif', 'Old-style serif', 'Warm book face with pen-cut terminals, made for long reads.', 'Old books had it right all along.'),
  makeSeed('lustre', 'Lustre', 'serif', 'Condensed didone', 'Tall, narrow high-contrast fashion didone for mastheads and posters.', 'Elegance, narrowed down.'),
  makeSeed('hearth', 'Hearth', 'serif', 'Wide warm serif', 'Wide and sturdy with short bracketed serifs for editorial and brand work.', 'Come sit by the fire.'),
  makeSeed('meridian', 'Meridian', 'serif', 'Transitional serif', 'Steady transitional serif with even color and large x-height.', 'The work speaks for itself.'),

  // Display (9)
  makeSeed('vesper', 'Vesper', 'display', 'Contrast sans', 'Heavy verticals against fine horizontals: editorial polish without serifs.', 'Quiet details, loud clarity.'),
  makeSeed('topsy', 'Topsy', 'display', 'Reverse contrast', 'Thick horizontals and thin verticals for posters and play.', 'Turn it upside down.'),
  makeSeed('orbit', 'Orbit', 'display', 'Extended square', 'Wide squared forms with a technical, aerospace feel.', 'Launch window open.'),
  makeSeed('marquee', 'Marquee', 'display', 'Art Deco', 'High crossbars and perfect circles from a 1920s theatre sign.', 'Tonight only, at eight.'),
  makeSeed('gravure', 'Gravure', 'display', "Engraver's gothic", 'Wide, calm letters with hairline spurs like a calling card.', 'Est. by appointment only.'),
  makeSeed('rewind', 'Rewind', 'display', 'Rounded condensed', 'Narrow, round-ended and chunky at heavy weights.', 'Press play, then rewind.'),
  makeSeed('spire', 'Spire', 'display', 'Compressed', 'Ultra narrow and tall for posters, scores and tight headlines.', 'Taller than the skyline.'),
  makeSeed('vector', 'Vector', 'display', 'Angular square', 'Squared, condensed and cut at forty-five degrees for tech and gaming.', 'Calibrated for speed.'),
  makeSeed('diode', 'Diode', 'display', 'Dot matrix', 'Sampled onto a grid: LED dots at Thin, crisp pixels at Regular.', 'Status: all systems go.'),

  // Mono (3)
  makeSeed('signal', 'Signal', 'mono', 'Monospace', 'Clean sans monospace for code, terminals and tables.', 'const ship = () => fast;'),
  makeSeed('tally', 'Tally', 'mono', 'Slab monospace', 'Typewriter warmth with modern spacing for notes, receipts and logs.', 'Every line, accounted for.'),
  makeSeed('fathom', 'Fathom', 'mono', 'Geometric monospace', 'Squared geometric monospace steady for code, logs and terminals.', 'let depth = measure();'),
];

const SEED_MAP = new Map<string, FontzzFamilyRecord>(
  FONTZZ_SEED_CATALOG.map((f) => [f.slug, f])
);

export function getSeedFontzzBySlug(slug?: string | null): FontzzFamilyRecord | null {
  if (!slug) return null;
  return SEED_MAP.get(slug.trim().toLowerCase()) ?? null;
}

export function buildSiteFontOverrideCss(font: FontzzFamilyRecord | null): string {
  if (!font) return '';
  const stack = `"${font.name.replace(/"/g, '\\"')}", ${font.fallback}`;
  let vars = '';
  if (font.group === 'mono') {
    vars = `--font-mono:${stack};--font-display:${stack};--font-brand:${stack};`;
  } else if (font.group === 'display') {
    vars = `--font-display:${stack};--font-brand:${stack};`;
  } else {
    vars = `--font-display:${stack};--font-brand:${stack};--font-body:${stack};`;
  }
  return `${font.css}\n:root,:root[data-site-theme]{${vars}}`;
}

function parseMcpFontPayload(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object') return null;
  const result = (data as { result?: { structuredContent?: Record<string, unknown>; content?: Array<{ text?: string }> } }).result;
  if (!result) return null;
  if (result.structuredContent && typeof result.structuredContent === 'object') {
    return result.structuredContent;
  }
  const firstText = result.content?.[0]?.text;
  if (typeof firstText === 'string') {
    try {
      return JSON.parse(firstText) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeRemoteFont(raw: Record<string, unknown>): FontzzFamilyRecord | null {
  const slug = typeof raw.slug === 'string' ? raw.slug.trim().toLowerCase() : '';
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!slug || !name) return null;
  const group: FontzzGroup =
    raw.group === 'serif' || raw.group === 'display' || raw.group === 'mono'
      ? raw.group
      : 'sans';
  const fallback =
    typeof raw.fallback === 'string' && raw.fallback
      ? raw.fallback
      : group === 'mono'
        ? 'ui-monospace, monospace'
        : group === 'serif'
          ? 'ui-serif, Georgia, serif'
          : 'system-ui, sans-serif';
  const fontUrl =
    typeof raw.fontUrl === 'string' && raw.fontUrl
      ? raw.fontUrl
      : `${FONTZZ_SITE_URL}/fonts/${slug}.woff2`;
  const css =
    typeof raw.css === 'string' && raw.css
      ? raw.css
      : [
          '@font-face {',
          `  font-family: "${name}";`,
          `  src: url("${fontUrl}") format("woff2");`,
          '  font-style: normal;',
          '  font-weight: 100 900;',
          '  font-display: swap;',
          '}',
        ].join('\n');

  return {
    slug,
    name,
    group,
    style: typeof raw.style === 'string' ? raw.style : group,
    description: typeof raw.description === 'string' ? raw.description : '',
    sample: typeof raw.sample === 'string' ? raw.sample : name,
    fontUrl,
    fallback,
    css,
  };
}

/**
 * Queries the online Game9K-Fontzz MCP server (`https://game9k-fontzz.vercel.app/mcp`)
 * via JSON-RPC `tools/call` -> `list_font_families`. Falls back to the seed catalog if unreachable.
 */
export async function fetchFontzzCatalogViaMcp(
  mcpEndpoint = FONTZZ_MCP_URL
): Promise<{ fonts: FontzzFamilyRecord[]; live: boolean; endpoint: string }> {
  const endpoint = normalizeFontzzMcpUrl(mcpEndpoint);
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'list_font_families',
          arguments: { limit: 100 },
        },
      }),
      signal: ctrl?.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as unknown;
    const parsed = parseMcpFontPayload(json);
    const rawFonts = Array.isArray(parsed?.fonts) ? parsed.fonts : [];
    const normalized = rawFonts
      .map((item) =>
        item && typeof item === 'object'
          ? normalizeRemoteFont(item as Record<string, unknown>)
          : null
      )
      .filter((item): item is FontzzFamilyRecord => Boolean(item));

    if (normalized.length > 0) {
      return { fonts: normalized, live: true, endpoint };
    }
  } catch {
    // Fallback to embedded seed catalog when offline
  } finally {
    if (timer) clearTimeout(timer);
  }

  return { fonts: FONTZZ_SEED_CATALOG, live: false, endpoint };
}

/**
 * Fetches a single font family specification & `@font-face` CSS live from
 * `https://game9k-fontzz.vercel.app/mcp` (`get_font_family`).
 */
export async function fetchFontzzFamilyViaMcp(
  slug: string,
  mcpEndpoint = FONTZZ_MCP_URL
): Promise<FontzzFamilyRecord | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const endpoint = normalizeFontzzMcpUrl(mcpEndpoint);
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'get_font_family',
          arguments: { slug: cleanSlug },
        },
      }),
      signal: ctrl?.signal,
    });
    if (res.ok) {
      const json = (await res.json()) as unknown;
      const parsed = parseMcpFontPayload(json);
      if (parsed) {
        const remote = normalizeRemoteFont(parsed);
        if (remote) return remote;
      }
    }
  } catch {
    // Fallback below
  } finally {
    if (timer) clearTimeout(timer);
  }

  return getSeedFontzzBySlug(cleanSlug);
}
