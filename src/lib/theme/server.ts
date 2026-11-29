import { cookies } from 'next/headers';
import {
  getSiteThemePreset,
  SITE_THEME_COOKIE,
  type SiteThemePreset,
} from './site-theme';

export async function getServerSiteTheme(): Promise<SiteThemePreset | null> {
  const store = await cookies();
  const raw = store.get(SITE_THEME_COOKIE)?.value;
  return getSiteThemePreset(raw);
}
