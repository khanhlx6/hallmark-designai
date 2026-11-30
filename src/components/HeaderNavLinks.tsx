'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useI18n } from './I18nProvider';

export type StudioTabName = 'deal' | 'audit' | 'generate';

export function dispatchStudioTabEvent(tab: StudioTabName) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<{ tab: StudioTabName }>('g9k:studio-nav', {
        detail: { tab },
      })
    );
  }
}

function PrimaryLinksInner() {
  const { t } = useI18n();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('tab');

  const isStudioDeal =
    pathname === '/studio' && (!currentTab || currentTab === 'deal');
  const isStudioAudit = pathname === '/studio' && currentTab === 'audit';
  const isGallery = pathname === '/gallery' || pathname.startsWith('/gallery/');
  const isMcp = pathname === '/mcp';
  const isPricing = pathname === '/pricing';
  const isDashboard = pathname === '/dashboard';

  return (
    <nav className="nav__links" aria-label="Primary">
      <Link
        href="/studio"
        className="nav__link"
        aria-current={isStudioDeal ? 'page' : undefined}
        onClick={() => dispatchStudioTabEvent('deal')}
      >
        {t.nav.studio}
      </Link>
      <Link
        href="/studio?tab=audit"
        className="nav__link"
        aria-current={isStudioAudit ? 'page' : undefined}
        onClick={() => dispatchStudioTabEvent('audit')}
      >
        {t.nav.lint}
      </Link>
      <Link
        href="/gallery"
        className="nav__link"
        aria-current={isGallery ? 'page' : undefined}
      >
        {t.nav.themes}
      </Link>
      <Link
        href="/mcp"
        className="nav__link"
        aria-current={isMcp ? 'page' : undefined}
      >
        {t.nav.mcp}
      </Link>
      <Link
        href="/pricing"
        className="nav__link"
        aria-current={isPricing ? 'page' : undefined}
      >
        {t.nav.pricing}
      </Link>
      <Link
        href="/dashboard"
        className="nav__link"
        aria-current={isDashboard ? 'page' : undefined}
      >
        {t.nav.saved}
      </Link>
    </nav>
  );
}

function PrimaryLinksFallback() {
  const { t } = useI18n();
  return (
    <nav className="nav__links" aria-label="Primary">
      <Link href="/studio" className="nav__link">
        {t.nav.studio}
      </Link>
      <Link href="/studio?tab=audit" className="nav__link">
        {t.nav.lint}
      </Link>
      <Link href="/gallery" className="nav__link">
        {t.nav.themes}
      </Link>
      <Link href="/mcp" className="nav__link">
        {t.nav.mcp}
      </Link>
      <Link href="/pricing" className="nav__link">
        {t.nav.pricing}
      </Link>
      <Link href="/dashboard" className="nav__link">
        {t.nav.saved}
      </Link>
    </nav>
  );
}

export function HeaderPrimaryLinks() {
  return (
    <Suspense fallback={<PrimaryLinksFallback />}>
      <PrimaryLinksInner />
    </Suspense>
  );
}

export function HeaderNewPageButton() {
  const { t } = useI18n();
  return (
    <Link
      href="/studio?tab=generate"
      className="btn btn--sm"
      onClick={() => dispatchStudioTabEvent('generate')}
    >
      {t.nav.newPage}
    </Link>
  );
}

export function FooterStudioLink({ label }: { label: string }) {
  return (
    <Link href="/studio" onClick={() => dispatchStudioTabEvent('deal')}>
      {label}
    </Link>
  );
}
