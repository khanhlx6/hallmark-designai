'use client';

import { useMemo } from 'react';
import { useI18n } from './I18nProvider';
import { useSiteTheme } from './SiteThemeProvider';

export function SiteThemeSelect() {
  const { t } = useI18n();
  const { siteThemeSlug, presets, setSiteTheme } = useSiteTheme();

  const groups = useMemo(() => {
    const defs = [
      { key: 'editorial' as const, label: t.gallery.editorial },
      { key: 'modern-minimal' as const, label: t.gallery.minimal },
      { key: 'atmospheric' as const, label: t.gallery.atmospheric },
      { key: 'playful' as const, label: t.gallery.playful },
    ];
    return defs.map((d) => ({
      ...d,
      items: presets.filter((p) => p.genre === d.key),
    }));
  }, [presets, t.gallery]);

  return (
    <select
      className="theme-pill-select"
      value={siteThemeSlug}
      onChange={(e) => setSiteTheme(e.target.value)}
      aria-label={t.nav.siteThemeAria}
    >
      <option value="">{t.nav.siteThemeDefault}</option>
      {groups.map((g) => (
        <optgroup key={g.key} label={g.label}>
          {g.items.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
