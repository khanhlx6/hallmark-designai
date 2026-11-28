import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://hallmark-designai.vercel.app'),
  title: 'Hallmark — Design taste for coding agents & web builders',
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
    title: 'Hallmark — The design skill that ends AI slop.',
    description:
      'Fifty themes, hard anti-slop rules, and a browser studio backed by Next.js and Supabase.',
    images: ['/OG-hallmark.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..600&family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>
        <SiteHeader />
        {children}
        <footer className="foot">
          <div className="wrap foot__in">
            <div className="foot__brand">
              <Link className="lockup lockup--on-ink" href="/">
                <span className="lockup__slash" aria-hidden="true">/</span>
                hallmark
              </Link>
              <span>Fifty themes. Zero templates.</span>
            </div>
            <nav className="foot__links" aria-label="Footer">
              <Link href="/studio">Studio</Link>
              <Link href="/gallery">Themes</Link>
              <Link href="/dashboard">Saved</Link>
              <a
                href="https://github.com/khanhlx6/hallmark-designai"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
