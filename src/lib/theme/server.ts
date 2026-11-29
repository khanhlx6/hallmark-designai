import { cookies } from 'next/headers';
import {
  fetchFontzzFamilyViaMcp,
  type FontzzFamilyRecord,
  getSeedFontzzBySlug,
  SITE_FONT_COOKIE,
} from '@/lib/fontzz/mcp-client';
import {
  type ColorMode,
  getSiteThemePreset,
  normalizeColorMode,
  SITE_COLOR_MODE_COOKIE,
  SITE_THEME_COOKIE,
  type SiteThemePreset,
} from './site-theme';

export async function getServerSiteTheme(): Promise<SiteThemePreset | null> {
  const store = await cookies();
  const raw = store.get(SITE_THEME_COOKIE)?.value;
  return getSiteThemePreset(raw);
}

export async function getServerColorMode(): Promise<ColorMode> {
  const store = await cookies();
  const raw = store.get(SITE_COLOR_MODE_COOKIE)?.value;
  return normalizeColorMode(raw);
}

export async function getServerSiteFont(): Promise<FontzzFamilyRecord | null> {
  const store = await cookies();
  const raw = store.get(SITE_FONT_COOKIE)?.value?.trim();
  if (!raw) return null;
  return getSeedFontzzBySlug(raw) ?? (await fetchFontzzFamilyViaMcp(raw));
}
