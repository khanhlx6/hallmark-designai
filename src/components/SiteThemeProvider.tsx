'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  buildSiteThemeOverrideCss,
  getSiteThemePreset,
  SITE_THEME_COOKIE,
  SITE_THEME_PRESETS,
  type SiteThemePreset,
} from '@/lib/theme/site-theme';

interface SiteThemeContextValue {
  siteThemeSlug: string;
  activePreset: SiteThemePreset | null;
  presets: SiteThemePreset[];
  setSiteTheme: (slug: string) => void;
}

const SiteThemeContext = createContext<SiteThemeContextValue>({
  siteThemeSlug: '',
  activePreset: null,
  presets: SITE_THEME_PRESETS,
  setSiteTheme: () => {},
});

function syncDomSiteTheme(preset: SiteThemePreset | null) {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById('g9k-site-theme-css') as HTMLStyleElement | null;
  document
    .querySelectorAll('link[data-g9k-theme-font]')
    .forEach((node) => node.remove());

  if (!preset) {
    document.documentElement.removeAttribute('data-site-theme');
    document.documentElement.removeAttribute('data-site-band');
    if (styleEl) styleEl.textContent = '';
    return;
  }

  document.documentElement.setAttribute('data-site-theme', preset.slug);
  document.documentElement.setAttribute('data-site-band', preset.band);

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'g9k-site-theme-css';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = buildSiteThemeOverrideCss(preset);

  for (const url of preset.fontUrls) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.setAttribute('data-g9k-theme-font', preset.slug);
    document.head.appendChild(link);
  }
}

export function SiteThemeProvider({
  initialSlug = '',
  children,
}: {
  initialSlug?: string;
  children: React.ReactNode;
}) {
  const [siteThemeSlug, setSlugState] = useState<string>(initialSlug);

  useEffect(() => {
    try {
      const m = /(?:^|; )g9k_theme=([a-z0-9-]*)(?:;|$)/.exec(document.cookie);
      const saved = m ? m[1] : localStorage.getItem(SITE_THEME_COOKIE) || '';
      const valid = getSiteThemePreset(saved);
      const resolved = valid ? valid.slug : '';
      if (resolved !== siteThemeSlug) {
        setSlugState(resolved);
        syncDomSiteTheme(valid);
      }
    } catch {
      // ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setSiteTheme = useCallback((nextSlug: string) => {
    const preset = getSiteThemePreset(nextSlug);
    const clean = preset ? preset.slug : '';
    setSlugState(clean);
    document.cookie = `${SITE_THEME_COOKIE}=${clean}; path=/; max-age=31536000; SameSite=Lax`;
    try {
      localStorage.setItem(SITE_THEME_COOKIE, clean);
    } catch {
      // ignore
    }
    syncDomSiteTheme(preset);
  }, []);

  const value = useMemo<SiteThemeContextValue>(
    () => ({
      siteThemeSlug,
      activePreset: getSiteThemePreset(siteThemeSlug),
      presets: SITE_THEME_PRESETS,
      setSiteTheme,
    }),
    [siteThemeSlug, setSiteTheme]
  );

  return (
    <SiteThemeContext.Provider value={value}>
      {children}
    </SiteThemeContext.Provider>
  );
}

export function useSiteTheme() {
  return useContext(SiteThemeContext);
}
