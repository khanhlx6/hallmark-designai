import { SITE_THEME_PRESETS, type SiteThemePreset } from './presets.generated';

export { SITE_THEME_PRESETS };
export type { SiteThemePreset };

export const SITE_THEME_COOKIE = 'g9k_theme';

const PRESET_MAP = new Map<string, SiteThemePreset>(
  SITE_THEME_PRESETS.map((p) => [p.slug, p])
);

export function getSiteThemePreset(slug?: string | null): SiteThemePreset | null {
  if (!slug) return null;
  return PRESET_MAP.get(slug) ?? null;
}

export function buildSiteThemeOverrideCss(p: SiteThemePreset): string {
  const isDark = p.band === 'dark';
  const paper2 = p.paper2 || 'color-mix(in oklab, var(--paper) 93%, var(--ink) 7%)';
  const paper3 = p.paper3 || 'color-mix(in oklab, var(--paper) 86%, var(--ink) 14%)';
  const surface = isDark
    ? 'color-mix(in oklab, var(--paper) 92%, var(--ink) 8%)'
    : 'color-mix(in oklab, var(--paper) 72%, #ffffff 28%)';
  const ink2 = p.ink2 || 'color-mix(in oklab, var(--ink) 78%, var(--paper) 22%)';
  const muted = p.muted || 'color-mix(in oklab, var(--ink) 58%, var(--paper) 42%)';
  const line = p.rule || 'color-mix(in oklab, var(--ink) 14%, var(--paper) 86%)';
  const whiteVal = isDark
    ? 'color-mix(in oklab, var(--paper) 88%, var(--ink) 12%)'
    : '#FFFFFF';

  const fonts = [
    p.fontDisplay ? `--font-display:${p.fontDisplay};` : '',
    p.fontBody ? `--font-body:${p.fontBody};` : '',
    p.fontMono ? `--font-mono:${p.fontMono};` : '',
  ]
    .filter(Boolean)
    .join('');

  return `:root[data-site-theme="${p.slug}"]{` +
    `color-scheme:${isDark ? 'dark' : 'light'};` +
    `--paper:${p.paper};` +
    `--paper-2:${paper2};` +
    `--paper-3:${paper3};` +
    `--surface:${surface};` +
    `--ink:${p.ink};` +
    `--ink-2:${ink2};` +
    `--muted:${muted};` +
    `--line:${line};` +
    `--line-2:color-mix(in oklab, var(--ink) 24%, var(--paper) 76%);` +
    `--accent:${p.accent};` +
    `--accent-soft:color-mix(in oklab, var(--accent) 14%, transparent);` +
    `--white:${whiteVal};` +
    fonts +
    `}`;
}
