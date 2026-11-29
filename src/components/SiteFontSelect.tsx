'use client';

import { useMemo } from 'react';
import { useI18n } from './I18nProvider';
import { useSiteTheme } from './SiteThemeProvider';

export function SiteFontSelect() {
  const { lang, t } = useI18n();
  const { siteFontSlug, fontzzFonts, setSiteFont } = useSiteTheme();

  const groups = useMemo(() => {
    const defs = [
      { key: 'sans' as const, label: `${t.mcp.fontzzGroupSans} · Fontzz MCP` },
      { key: 'serif' as const, label: `${t.mcp.fontzzGroupSerif} · Fontzz MCP` },
      { key: 'display' as const, label: `${t.mcp.fontzzGroupDisplay} · Fontzz MCP` },
      { key: 'mono' as const, label: `${t.mcp.fontzzGroupMono} · Fontzz MCP` },
    ];
    return defs.map((d) => ({
      ...d,
      items: fontzzFonts.filter((f) => f.group === d.key),
    }));
  }, [fontzzFonts, t.mcp]);

  return (
    <select
      className="theme-pill-select"
      value={siteFontSlug}
      onChange={(e) => setSiteFont(e.target.value)}
      aria-label={t.nav.siteFontAria}
      title={t.nav.siteFontAria}
    >
      <option value="">{t.nav.siteFontDefault}</option>
      {groups.map((g) => (
        <optgroup key={g.key} label={g.label}>
          {g.items.map((f) => (
            <option key={f.slug} value={f.slug}>
              {f.name} ({lang === 'vi' ? f.vi.style : f.style})
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
