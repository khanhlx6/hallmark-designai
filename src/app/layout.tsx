import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hallmark DesignAI — Full-stack Design Studio & Anti-Slop Engine',
  description:
    'Interactive Theme Dealer, Web Anti-Slop Linter, and AI Page Playground powered by 50 craft themes, Next.js App Router, and Supabase.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Hallmark DesignAI — Design Taste for Coding Agents & Web Builders',
    description:
      'Deal from 50 material themes, lint any webpage against AI slop, and generate live pages backed by Supabase.',
    images: ['/OG-hallmark.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..550&family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <div
            className="wrap"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 16,
              alignItems: 'center',
            }}
          >
            <div>
              <strong>Hallmark DesignAI</strong> · Next.js App Router + Supabase + 50 Craft Themes · MIT License
            </div>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
              <Link href="/studio">AI Studio</Link>
              <Link href="/gallery">50 Themes</Link>
              <Link href="/dashboard">Dashboard</Link>
              <a
                href="https://github.com/khanhlx6/hallmark-designai"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
