import type { Metadata } from 'next';
import Link from 'next/link';
import { buildSiteFontOverrideCss } from '@/lib/fontzz/mcp-client';
import { getServerDictionary } from '@/lib/i18n/server';
import {
  getServerColorMode,
  getServerSiteFont,
  getServerSiteTheme,
} from '@/lib/theme/server';
import { buildSiteAppearanceCss } from '@/lib/theme/site-theme';
import { I18nProvider } from '@/components/I18nProvider';
import { BrandLockup } from '@/components/BrandLockup';
import { FooterStudioLink } from '@/components/HeaderNavLinks';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteThemeProvider } from '@/components/SiteThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://game9k-theme.vercel.app'),
  title: 'Game9K: Design taste for coding agents & web builders',
  description:
    'Fifty themes, an anti-slop linter, and an interactive page studio built on real design tokens.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Game9K: The design skill that ends AI slop.',
    description:
      'Fifty themes, hard anti-slop rules, and a browser studio backed by Next.js and Supabase.',
    images: ['/OG-hallmark.png'],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ lang, t }, activeTheme, colorMode, activeFont] = await Promise.all([
    getServerDictionary(),
    getServerSiteTheme(),
    getServerColorMode(),
    getServerSiteFont(),
  ]);

  return (
    <html
      lang={lang}
      data-site-theme={activeTheme?.slug}
      data-site-font={activeFont?.slug}
      data-color-mode={colorMode}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://game9k-fontzz.vercel.app" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"
        />
        {activeTheme?.fontUrls.map((url) => (
          <link
            key={url}
            rel="stylesheet"
            href={url}
            data-g9k-theme-font={activeTheme.slug}
          />
        ))}
        <style
          id="g9k-site-theme-css"
          dangerouslySetInnerHTML={{
            __html: buildSiteAppearanceCss(activeTheme, colorMode),
          }}
        />
        <style
          id="g9k-site-font-css"
          dangerouslySetInnerHTML={{
            __html: buildSiteFontOverrideCss(activeFont),
          }}
        />
      </head>
      <body>
        <I18nProvider initialLang={lang}>
          <SiteThemeProvider
            initialSlug={activeTheme?.slug ?? ''}
            initialMode={colorMode}
            initialFontSlug={activeFont?.slug ?? ''}
          >
            <SiteHeader />
            {children}
            <footer className="foot">
              <div className="wrap foot__in">
                <div className="foot__brand">
                  <BrandLockup
                    className="lockup lockup--on-ink"
                    ariaLabel={t.nav.homeLabel}
                  />
                  <span>{t.footer.tagline}</span>
                </div>
                <nav className="foot__links" aria-label="Footer">
                  <FooterStudioLink label={t.footer.studio} />
                  <Link href="/gallery">{t.footer.themes}</Link>
                  <Link href="/mcp">{t.nav.mcp}</Link>
                  <Link href="/pricing">{t.nav.pricing}</Link>
                  <Link href="/dashboard">{t.footer.saved}</Link>
                  <span className="foot__by">
                    Built by{' '}
                    <a
                      href="https://khanhxl.vercel.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Lê Xuân Khánh
                    </a>
                  </span>
                </nav>
              </div>
            </footer>
          </SiteThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
