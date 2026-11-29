import type { Metadata } from 'next';
import Link from 'next/link';
import { getServerDictionary } from '@/lib/i18n/server';
import { I18nProvider } from '@/components/I18nProvider';
import { SiteHeader } from '@/components/SiteHeader';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://hallmark-designai.vercel.app'),
  title: 'Hallmark: Design taste for coding agents & web builders',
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
    title: 'Hallmark: The design skill that ends AI slop.',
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
  const { lang, t } = await getServerDictionary();

  return (
    <html lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>
        <I18nProvider initialLang={lang}>
          <SiteHeader />
          {children}
          <footer className="foot">
            <div className="wrap foot__in">
              <div className="foot__brand">
                <Link className="lockup lockup--on-ink" href="/">
                  <span className="lockup__slash" aria-hidden="true">/</span>
                  hallmark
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
        </I18nProvider>
      </body>
    </html>
  );
}
