'use client';

import { useI18n } from './I18nProvider';
import { useSiteTheme } from './SiteThemeProvider';

export function ApplyThemeButton({
  slug,
  compact = false,
}: {
  slug: string;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const { siteThemeSlug, setSiteTheme } = useSiteTheme();
  const active = siteThemeSlug === slug;

  const label = compact
    ? active
      ? t.gallery.appliedShort
      : t.gallery.applyShort
    : active
    ? t.gallery.appliedToSite
    : t.gallery.applyToSite;

  return (
    <button
      type="button"
      onClick={() => setSiteTheme(active ? '' : slug)}
      className={`btn ${active ? '' : 'btn--line'} ${compact ? 'btn--sm' : ''}`.trim()}
      aria-pressed={active}
    >
      {label}
    </button>
  );
}
