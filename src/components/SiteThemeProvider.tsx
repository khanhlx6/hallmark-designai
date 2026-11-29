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
  buildSiteAppearanceCss,
  type ColorMode,
  getSiteThemePreset,
  normalizeColorMode,
  SITE_COLOR_MODE_COOKIE,
  SITE_THEME_COOKIE,
  SITE_THEME_PRESETS,
  type SiteThemePreset,
} from '@/lib/theme/site-theme';

interface SiteThemeContextValue {
  siteThemeSlug: string;
  activePreset: SiteThemePreset | null;
  presets: SITE_THEME_PRESETS_TYPE;
  colorMode: ColorMode;
  setSiteTheme: (slug: string) => void;
  setColorMode: (mode: ColorMode) => void;
}

type SITE_THEME_PRESETS_TYPE = typeof SITE_THEME_PRESETS;

const SiteThemeContext = createContext<SiteThemeContextValue>({
  siteThemeSlug: '',
  activePreset: null,
  presets: SITE_THEME_PRESETS,
  colorMode: 'system',
  setSiteTheme: () => {},
  setColorMode: () => {},
});

function syncDomAppearance(preset: SiteThemePreset | null, mode: ColorMode) {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById('g9k-site-theme-css') as HTMLStyleElement | null;
  document
    .querySelectorAll('link[data-g9k-theme-font]')
    .forEach((node) => node.remove());

  document.documentElement.setAttribute('data-color-mode', mode);

  const osDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const effectiveBand =
    mode === 'dark' ? 'dark' : mode === 'light' ? 'light' : osDark ? 'dark' : 'light';
  document.documentElement.setAttribute('data-site-band', effectiveBand);

  if (!preset) {
    document.documentElement.removeAttribute('data-site-theme');
  } else {
    document.documentElement.setAttribute('data-site-theme', preset.slug);
    for (const url of preset.fontUrls) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      link.setAttribute('data-g9k-theme-font', preset.slug);
      document.head.appendChild(link);
    }
  }

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'g9k-site-theme-css';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = buildSiteAppearanceCss(preset, mode);
}

export function SiteThemeProvider({
  initialSlug = '',
  initialMode = 'system',
  children,
}: {
  initialSlug?: string;
  initialMode?: ColorMode;
  children: React.ReactNode;
}) {
  const [siteThemeSlug, setSlugState] = useState<string>(initialSlug);
  const [colorMode, setModeState] = useState<ColorMode>(initialMode);

  useEffect(() => {
    let resolvedSlug = siteThemeSlug;
    let resolvedMode = colorMode;
    try {
      const mTheme = /(?:^|; )g9k_theme=([a-z0-9-]*)(?:;|$)/.exec(document.cookie);
      const savedTheme = mTheme ? mTheme[1] : localStorage.getItem(SITE_THEME_COOKIE) || '';
      const validPreset = getSiteThemePreset(savedTheme);
      resolvedSlug = validPreset ? validPreset.slug : '';

      const mMode = /(?:^|; )g9k_mode=(light|dark|system)(?:;|$)/.exec(document.cookie);
      const savedMode = mMode ? mMode[1] : localStorage.getItem(SITE_COLOR_MODE_COOKIE) || 'system';
      resolvedMode = normalizeColorMode(savedMode);

      if (resolvedSlug !== siteThemeSlug) setSlugState(resolvedSlug);
      if (resolvedMode !== colorMode) setModeState(resolvedMode);
      syncDomAppearance(validPreset, resolvedMode);
    } catch {
      // ignore storage errors
    }

    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => {
        const curMode = normalizeColorMode(
          document.documentElement.getAttribute('data-color-mode')
        );
        if (curMode === 'system') {
          document.documentElement.setAttribute(
            'data-site-band',
            mq.matches ? 'dark' : 'light'
          );
        }
      };
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setSiteTheme = useCallback(
    (nextSlug: string) => {
      const preset = getSiteThemePreset(nextSlug);
      const clean = preset ? preset.slug : '';
      setSlugState(clean);
      document.cookie = `${SITE_THEME_COOKIE}=${clean}; path=/; max-age=31536000; SameSite=Lax`;
      try {
        localStorage.setItem(SITE_THEME_COOKIE, clean);
      } catch {
        // ignore
      }
      syncDomAppearance(preset, colorMode);
    },
    [colorMode]
  );

  const setColorMode = useCallback(
    (nextMode: ColorMode) => {
      const clean = normalizeColorMode(nextMode);
      setModeState(clean);
      document.cookie = `${SITE_COLOR_MODE_COOKIE}=${clean}; path=/; max-age=31536000; SameSite=Lax`;
      try {
        localStorage.setItem(SITE_COLOR_MODE_COOKIE, clean);
      } catch {
        // ignore
      }
      syncDomAppearance(getSiteThemePreset(siteThemeSlug), clean);
    },
    [siteThemeSlug]
  );

  const value = useMemo<SiteThemeContextValue>(
    () => ({
      siteThemeSlug,
      activePreset: getSiteThemePreset(siteThemeSlug),
      presets: SITE_THEME_PRESETS,
      colorMode,
      setSiteTheme,
      setColorMode,
    }),
    [siteThemeSlug, colorMode, setSiteTheme, setColorMode]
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
