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
  buildSiteFontOverrideCss,
  fetchFontzzCatalogViaMcp,
  FONTZZ_MCP_URL,
  FONTZZ_SEED_CATALOG,
  type FontzzFamilyRecord,
  SITE_FONT_COOKIE,
} from '@/lib/fontzz/mcp-client';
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

type SITE_THEME_PRESETS_TYPE = typeof SITE_THEME_PRESETS;

interface SiteThemeContextValue {
  siteThemeSlug: string;
  activePreset: SiteThemePreset | null;
  presets: SITE_THEME_PRESETS_TYPE;
  colorMode: ColorMode;
  siteFontSlug: string;
  activeFont: FontzzFamilyRecord | null;
  fontzzFonts: FontzzFamilyRecord[];
  fontzzLive: boolean;
  setSiteTheme: (slug: string) => void;
  setColorMode: (mode: ColorMode) => void;
  setSiteFont: (slug: string) => void;
}

const SiteThemeContext = createContext<SiteThemeContextValue>({
  siteThemeSlug: '',
  activePreset: null,
  presets: SITE_THEME_PRESETS,
  colorMode: 'system',
  siteFontSlug: '',
  activeFont: null,
  fontzzFonts: FONTZZ_SEED_CATALOG,
  fontzzLive: false,
  setSiteTheme: () => {},
  setColorMode: () => {},
  setSiteFont: () => {},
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
    const fontStyle = document.getElementById('g9k-site-font-css');
    if (fontStyle && fontStyle.parentNode === document.head) {
      document.head.insertBefore(styleEl, fontStyle);
    } else {
      document.head.appendChild(styleEl);
    }
  }
  styleEl.textContent = buildSiteAppearanceCss(preset, mode);
}

function syncDomSiteFont(font: FontzzFamilyRecord | null) {
  if (typeof document === 'undefined') return;
  let fontStyleEl = document.getElementById('g9k-site-font-css') as HTMLStyleElement | null;

  if (!font) {
    document.documentElement.removeAttribute('data-site-font');
    if (fontStyleEl) fontStyleEl.textContent = '';
    return;
  }

  document.documentElement.setAttribute('data-site-font', font.slug);
  if (!fontStyleEl) {
    fontStyleEl = document.createElement('style');
    fontStyleEl.id = 'g9k-site-font-css';
    document.head.appendChild(fontStyleEl);
  }
  fontStyleEl.textContent = buildSiteFontOverrideCss(font);
}

export function SiteThemeProvider({
  initialSlug = '',
  initialMode = 'system',
  initialFontSlug = '',
  children,
}: {
  initialSlug?: string;
  initialMode?: ColorMode;
  initialFontSlug?: string;
  children: React.ReactNode;
}) {
  const [siteThemeSlug, setSlugState] = useState<string>(initialSlug);
  const [colorMode, setModeState] = useState<ColorMode>(initialMode);
  const [siteFontSlug, setFontSlugState] = useState<string>(initialFontSlug);
  const [fontzzFonts, setFontzzFonts] = useState<FontzzFamilyRecord[]>(FONTZZ_SEED_CATALOG);
  const [fontzzLive, setFontzzLive] = useState<boolean>(false);

  useEffect(() => {
    let resolvedSlug = siteThemeSlug;
    let resolvedMode = colorMode;
    let resolvedFontSlug = siteFontSlug;

    try {
      const mTheme = /(?:^|; )g9k_theme=([a-z0-9-]*)(?:;|$)/.exec(document.cookie);
      const savedTheme = mTheme ? mTheme[1] : localStorage.getItem(SITE_THEME_COOKIE) || '';
      const validPreset = getSiteThemePreset(savedTheme);
      resolvedSlug = validPreset ? validPreset.slug : '';

      const mMode = /(?:^|; )g9k_mode=(light|dark|system)(?:;|$)/.exec(document.cookie);
      const savedMode = mMode ? mMode[1] : localStorage.getItem(SITE_COLOR_MODE_COOKIE) || 'system';
      resolvedMode = normalizeColorMode(savedMode);

      const mFont = /(?:^|; )g9k_font=([a-z0-9-]*)(?:;|$)/.exec(document.cookie);
      const savedFont = mFont ? mFont[1] : localStorage.getItem(SITE_FONT_COOKIE) || '';
      resolvedFontSlug = savedFont.trim().toLowerCase();

      if (resolvedSlug !== siteThemeSlug) setSlugState(resolvedSlug);
      if (resolvedMode !== colorMode) setModeState(resolvedMode);
      if (resolvedFontSlug !== siteFontSlug) setFontSlugState(resolvedFontSlug);

      syncDomAppearance(validPreset, resolvedMode);
      const seedFont = FONTZZ_SEED_CATALOG.find((f) => f.slug === resolvedFontSlug) ?? null;
      syncDomSiteFont(seedFont);
    } catch {
      // ignore storage errors
    }

    // Live online MCP catalog sync from https://game9k-fontzz.vercel.app/mcp
    let cancelled = false;
    fetchFontzzCatalogViaMcp(FONTZZ_MCP_URL)
      .then((res) => {
        if (cancelled) return;
        setFontzzFonts(res.fonts);
        setFontzzLive(res.live);
        if (resolvedFontSlug) {
          const matched = res.fonts.find((f) => f.slug === resolvedFontSlug) ?? null;
          if (matched) syncDomSiteFont(matched);
        }
      })
      .catch(() => {
        // Seed catalog stays active
      });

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
      return () => {
        cancelled = true;
        mq.removeEventListener('change', onChange);
      };
    }
    return () => {
      cancelled = true;
    };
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

  const setSiteFont = useCallback(
    (nextFontSlug: string) => {
      const clean = nextFontSlug.trim().toLowerCase();
      const matched = fontzzFonts.find((f) => f.slug === clean) ?? null;
      const finalSlug = matched ? matched.slug : '';
      setFontSlugState(finalSlug);
      document.cookie = `${SITE_FONT_COOKIE}=${finalSlug}; path=/; max-age=31536000; SameSite=Lax`;
      try {
        localStorage.setItem(SITE_FONT_COOKIE, finalSlug);
      } catch {
        // ignore
      }
      syncDomSiteFont(matched);
    },
    [fontzzFonts]
  );

  const activeFont = useMemo(
    () => fontzzFonts.find((f) => f.slug === siteFontSlug) ?? null,
    [fontzzFonts, siteFontSlug]
  );

  const value = useMemo<SiteThemeContextValue>(
    () => ({
      siteThemeSlug,
      activePreset: getSiteThemePreset(siteThemeSlug),
      presets: SITE_THEME_PRESETS,
      colorMode,
      siteFontSlug,
      activeFont,
      fontzzFonts,
      fontzzLive,
      setSiteTheme,
      setColorMode,
      setSiteFont,
    }),
    [
      siteThemeSlug,
      colorMode,
      siteFontSlug,
      activeFont,
      fontzzFonts,
      fontzzLive,
      setSiteTheme,
      setColorMode,
      setSiteFont,
    ]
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
