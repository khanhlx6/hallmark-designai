import type { Metadata } from 'next';
import Link from 'next/link';
import { getServerDictionary } from '@/lib/i18n/server';
import { getServerSiteTheme } from '@/lib/theme/server';
import { buildSiteThemeOverrideCss } from '@/lib/theme/site-theme';
import { I18nProvider } from '@/components/I18nProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteThemeProvider } from '@/components/SiteThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://hallmark-designai.vercel.app'),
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
  const [{ lang, t }, activeTheme] = await Promise.all([
    getServerDictionary(),
    getServerSiteTheme(),
  ]);

  return (
    <html
      lang={lang}
      data-site-theme={activeTheme?.slug}
      data-site-band={activeTheme?.band}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"
        />
        {activeTheme?.fontUrls.map((url) => (
          <link
            key={url}
            rel="stylesheet"
            href={url}
            data-g9k-theme-font={activeTheme.slug}
          />
        ))}
        {activeTheme && (
          <style
            id="g9k-site-theme-css"
            dangerouslySetInnerHTML={{
              __html: buildSiteThemeOverrideCss(activeTheme),
            }}
          />
        )}
      </head>
      <body>
        <I18nProvider initialLang={lang}>
          <SiteThemeProvider initialSlug={activeTheme?.slug ?? ''}>
            <SiteHeader />
            {children}
            <footer className="foot">
              <div className="wrap foot__in">
                <div className="foot__brand">
                  <Link className="lockup lockup--on-ink" href="/">
                    <span className="lockup__slash" aria-hidden="true">/</span>
                    Game9K
                  </Link>
                  <span>{t.footer.tagline}</span>
                </div>
                <nav className="foot__links" aria-label="Footer">
                  <Link href="/studio">{t.footer.studio}</Link>
                  <Link href="/gallery">{t.footer.themes}</Link>
                  <Link href="/dashboard">{t.footer.saved}</Link>
                  <a
                    href="https://github.com/khanhlx6/hallmark-designai"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t.footer.github}
                  </a>
                </nav>
              </div>
            </footer>
          </SiteThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
