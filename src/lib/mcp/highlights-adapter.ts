import { SITE_THEME_PRESETS, type SiteThemePreset } from '@/lib/theme/presets.generated';

export type PolarityMode = 'native' | 'light' | 'dark';

export interface HighlightsThemePack {
  key: string;
  slug: string;
  label: string;
  genre: SiteThemePreset['genre'];
  band: SiteThemePreset['band'];
  dark: boolean;
  bg: string;
  fg: string;
  accent: string;
  oklch: {
    paper: string;
    ink: string;
    accent: string;
  };
  fontDisplay?: string;
  fontBody?: string;
  fontMono?: string;
  fontUrls: string[];
  cssVars: Record<string, string>;
  cssBlock: string;
  settingsEntry: {
    key: string;
    label: string;
    bg: string;
    fg: string;
    dark: boolean;
  };
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function srgbTransfer(c: number): number {
  const v = clamp01(c);
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

function srgbInverse(c: number): number {
  const v = clamp01(c);
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function rgbToHex({ r, g, b }: Rgb): string {
  const h = (n: number) =>
    Math.round(clamp01(n) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace(/^#/, '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) / 255,
      g: parseInt(clean[1] + clean[1], 16) / 255,
      b: parseInt(clean[2] + clean[2], 16) / 255,
    };
  }
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255 || 0,
    g: parseInt(clean.slice(2, 4), 16) / 255 || 0,
    b: parseInt(clean.slice(4, 6), 16) / 255 || 0,
  };
}

export function oklchToHex(input: string | undefined, fallback = '#f6f3ec'): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (/^#[0-9a-f]{3,8}$/i.test(trimmed)) {
    return trimmed.length === 4 ? rgbToHex(hexToRgb(trimmed)) : trimmed.slice(0, 7).toLowerCase();
  }

  const m = /oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)/i.exec(trimmed);
  if (!m) return fallback;

  const rawL = parseFloat(m[1]);
  const L = trimmed.includes('%') || rawL > 1 ? rawL / 100 : rawL;
  const C = parseFloat(m[2]);
  const H = (parseFloat(m[3]) * Math.PI) / 180;

  const a = C * Math.cos(H);
  const b = C * Math.sin(H);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const mm = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = +4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s;

  return rgbToHex({
    r: srgbTransfer(rLin),
    g: srgbTransfer(gLin),
    b: srgbTransfer(bLin),
  });
}

function mixHex(hexA: string, hexB: string, weightA: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const wA = clamp01(weightA);
  const wB = 1 - wA;
  return rgbToHex({
    r: a.r * wA + b.r * wB,
    g: a.g * wA + b.g * wB,
    b: a.b * wA + b.b * wB,
  });
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbInverse(r) + 0.7152 * srgbInverse(g) + 0.0722 * srgbInverse(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function ensureReadableAccent(accentHex: string, bgHex: string, isDark: boolean): string {
  let candidate = accentHex;
  const target = isDark ? '#ffffff' : '#111111';
  for (let step = 0; step < 10; step++) {
    if (contrastRatio(candidate, bgHex) >= 4.5) return candidate;
    candidate = mixHex(candidate, target, 0.84);
  }
  return candidate;
}

export function convertPresetToHighlightsPack(
  preset: SiteThemePreset,
  mode: PolarityMode = 'native'
): HighlightsThemePack {
  const rawPaperHex = oklchToHex(preset.paper, '#f6f3ec');
  const rawInkHex = oklchToHex(preset.ink, '#1d1b18');
  const accentHex = oklchToHex(preset.accent, '#c1401b');

  const nativeDark = relativeLuminance(rawPaperHex) < relativeLuminance(rawInkHex);
  const wantDark =
    mode === 'native' ? nativeDark : mode === 'dark';

  let bg = rawPaperHex;
  let fg = rawInkHex;

  if (wantDark !== nativeDark) {
    if (wantDark) {
      bg =
        relativeLuminance(rawInkHex) > 0.06
          ? mixHex(rawInkHex, '#0e0e0f', 0.55)
          : rawInkHex;
      fg = rawPaperHex;
    } else {
      bg = rawInkHex;
      fg =
        relativeLuminance(rawPaperHex) > 0.07
          ? mixHex(rawPaperHex, '#111112', 0.68)
          : rawPaperHex;
    }
  }

  const keySuffix =
    mode === 'native' || wantDark === nativeDark
      ? ''
      : wantDark
        ? '-dark'
        : '-light';
  const key = `${preset.slug}${keySuffix}`;
  const label =
    keySuffix === ''
      ? preset.name
      : `${preset.name} (${wantDark ? 'Dark' : 'Light'})`;

  const bgRaised = wantDark ? mixHex(bg, fg, 0.94) : mixHex(bg, '#ffffff', 0.55);
  const bgSunk = wantDark ? mixHex(bg, fg, 0.90) : mixHex(bg, fg, 0.94);
  const bgPill = wantDark ? mixHex(bg, fg, 0.86) : mixHex(bg, '#ffffff', 0.76);

  const ink2 = mixHex(fg, bg, 0.78);
  const ink3 = mixHex(fg, bg, 0.54);
  const ink4 = mixHex(fg, bg, 0.36);

  const rule = mixHex(fg, bg, 0.13);
  const ruleStrong = mixHex(fg, bg, 0.23);

  const lensBg = fg;
  const lensFg = bg;
  const lensMute = mixHex(bg, fg, 0.56);
  const lensHover = mixHex(fg, bg, 0.88);

  const rubric = wantDark ? mixHex(accentHex, '#ffffff', 0.82) : accentHex;
  const rubricText = ensureReadableAccent(rubric, bg, wantDark);

  const grainOpacity =
    preset.genre === 'editorial'
      ? wantDark
        ? '0.038'
        : '0.048'
      : preset.genre === 'modern-minimal'
        ? '0.02'
        : '0.035';

  const shadowRgb = hexToRgb(wantDark ? '#000000' : fg);
  const sr = Math.round(shadowRgb.r * 255);
  const sg = Math.round(shadowRgb.g * 255);
  const sb = Math.round(shadowRgb.b * 255);

  const shadowPop = wantDark
    ? '0 1px 1px rgb(0 0 0 / 0.32), 0 18px 44px -14px rgb(0 0 0 / 0.68), 0 3px 8px -3px rgb(0 0 0 / 0.42)'
    : `0 1px 1px rgb(${sr} ${sg} ${sb} / 0.04), 0 14px 36px -14px rgb(${sr} ${sg} ${sb} / 0.26), 0 3px 8px -3px rgb(${sr} ${sg} ${sb} / 0.09)`;
  const shadowCard = wantDark
    ? '0 1px 1px rgb(0 0 0 / 0.26), 0 12px 30px -16px rgb(0 0 0 / 0.62)'
    : `0 1px 1px rgb(${sr} ${sg} ${sb} / 0.03), 0 10px 26px -16px rgb(${sr} ${sg} ${sb} / 0.21)`;

  const cssVars: Record<string, string> = {
    '--bg': bg,
    '--bg-raised': bgRaised,
    '--bg-sunk': bgSunk,
    '--bg-pill': bgPill,
    '--ink': fg,
    '--ink-2': ink2,
    '--ink-3': ink3,
    '--ink-4': ink4,
    '--rule': rule,
    '--rule-strong': ruleStrong,
    '--hl': wantDark ? 'rgb(240 196 70 / 0.22)' : 'rgb(242 196 56 / 0.44)',
    '--hl-strong': wantDark ? 'rgb(240 196 70 / 0.36)' : 'rgb(242 196 56 / 0.68)',
    ...(wantDark
      ? {
          '--hl-a': '24%',
          '--hl-a-strong': '38%',
          '--key-a': '19%',
        }
      : {}),
    '--lens-bg': lensBg,
    '--lens-fg': lensFg,
    '--lens-mute': lensMute,
    '--lens-hover': lensHover,
    '--shadow-pop': shadowPop,
    '--shadow-card': shadowCard,
    '--grain-opacity': grainOpacity,
    '--good': wantDark ? '#79b98a' : '#3f7d4e',
    '--rubric': rubric,
    '--rubric-text': rubricText,
    'color-scheme': wantDark ? 'dark' : 'light',
  };

  if (preset.fontDisplay) {
    cssVars['--font-serif'] = preset.fontDisplay;
  }
  if (preset.fontBody) {
    cssVars['--font-sans'] = preset.fontBody;
  }

  const lines = Object.entries(cssVars).map(([k, v]) => `  ${k}: ${v};`);
  const cssBlock = `[data-theme="${key}"] {\n${lines.join('\n')}\n}`;

  return {
    key,
    slug: preset.slug,
    label,
    genre: preset.genre,
    band: preset.band,
    dark: wantDark,
    bg,
    fg,
    accent: accentHex,
    oklch: {
      paper: preset.paper,
      ink: preset.ink,
      accent: preset.accent,
    },
    fontDisplay: preset.fontDisplay,
    fontBody: preset.fontBody,
    fontMono: preset.fontMono,
    fontUrls: preset.fontUrls,
    cssVars,
    cssBlock,
    settingsEntry: {
      key,
      label,
      bg,
      fg,
      dark: wantDark,
    },
  };
}

export function getAllHighlightsPacks(mode: PolarityMode = 'native'): HighlightsThemePack[] {
  return SITE_THEME_PRESETS.map((p) => convertPresetToHighlightsPack(p, mode));
}

export function buildHighlightsRuntimeBridgeCode(mcpUrl: string): string {
  return `/**
 * Game9K MCP Theme Bridge for 9K-Highlights (https://github.com/khanhlegood2/9K-Highlights)
 * Drop this file into \`lib/game9k-themes.ts\` in 9K-Highlights to fetch & apply
 * all 50 Game9K themes directly over Model Context Protocol (Streamable HTTP).
 */

export interface Game9KHighlightsTheme {
  key: string;
  slug: string;
  label: string;
  genre: "editorial" | "modern-minimal" | "atmospheric" | "playful";
  dark: boolean;
  bg: string;
  fg: string;
  accent: string;
  fontUrls: string[];
  cssVars: Record<string, string>;
  cssBlock: string;
}

const GAME9K_MCP_URL = process.env.NEXT_PUBLIC_GAME9K_MCP_URL ?? "${mcpUrl}";

export async function fetchGame9KThemesFromMcp(opts?: {
  genre?: string;
  dark?: boolean;
  query?: string;
}): Promise<Game9KHighlightsTheme[]> {
  const res = await fetch(GAME9K_MCP_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "export_9k_highlights_themes",
        arguments: {
          slugs: ["all"],
          ...(opts?.genre ? { genre: opts.genre } : {}),
          ...(typeof opts?.dark === "boolean" ? { dark: opts.dark } : {}),
          ...(opts?.query ? { query: opts.query } : {}),
        },
      },
    }),
  });
  const payload = await res.json();
  return payload?.result?.structuredContent?.themes ?? [];
}

/**
 * Injects the selected Game9K MCP theme's [data-theme="<key>"] tokens + fonts
 * into <head> and activates it on <html data-theme="<key>">.
 */
export function applyGame9KMcpTheme(theme: Game9KHighlightsTheme) {
  if (typeof document === "undefined") return;

  let styleEl = document.getElementById("game9k-mcp-theme-css") as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "game9k-mcp-theme-css";
    document.head.appendChild(styleEl);
  }
  if (!styleEl.textContent?.includes(\`[data-theme="\${theme.key}"]\`)) {
    styleEl.textContent = (styleEl.textContent || "") + "\\n" + theme.cssBlock;
  }

  for (const href of theme.fontUrls || []) {
    if (!document.querySelector(\`link[href="\${href}"]\`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.game9kFont = theme.slug;
      document.head.appendChild(link);
    }
  }

  document.documentElement.dataset.theme = theme.key;
  try {
    localStorage.setItem("gloss:game9k-theme", JSON.stringify(theme));
  } catch {}
}
`;
}
