'use client';

import { useI18n } from './I18nProvider';
import { useSiteTheme } from './SiteThemeProvider';
import type { ColorMode } from '@/lib/theme/site-theme';

export function ColorModeToggle() {
  const { t } = useI18n();
  const { colorMode, setColorMode } = useSiteTheme();

  const items: Array<{ mode: ColorMode; label: string }> = [
    { mode: 'light', label: t.colorMode.light },
    { mode: 'dark', label: t.colorMode.dark },
    { mode: 'system', label: t.colorMode.system },
  ];

  return (
    <div className="mode-seg" role="group" aria-label={t.colorMode.aria}>
      {items.map(({ mode, label }) => (
        <button
          key={mode}
          type="button"
          className="mode-pill"
          aria-pressed={colorMode === mode}
          aria-label={label}
          title={label}
          onClick={() => setColorMode(mode)}
        >
          {mode === 'light' && (
            <svg
              className="mode-pill__icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="8" cy="8" r="3" />
              <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.58 3.58l1.06 1.06M11.36 11.36l1.06 1.06M12.42 3.58l-1.06 1.06M4.64 11.36l-1.06 1.06" />
            </svg>
          )}
          {mode === 'dark' && (
            <svg
              className="mode-pill__icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.5 5.5 0 1 0 7 7Z" />
            </svg>
          )}
          {mode === 'system' && (
            <svg
              className="mode-pill__icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="2.75" width="12" height="8.25" rx="1.5" />
              <path d="M5.5 13.5h5M8 11v2.5" />
            </svg>
          )}
          <span className="mode-pill__label">{label}</span>
        </button>
      ))}
    </div>
  );
}
