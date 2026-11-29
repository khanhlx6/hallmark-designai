import Link from 'next/link';
import { getServerDictionary } from '@/lib/i18n/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ColorModeToggle } from './ColorModeToggle';
import { LanguageToggle } from './LanguageToggle';
import { SignOutButton } from './SignOutButton';
import { SiteFontSelect } from './SiteFontSelect';
import { SiteThemeSelect } from './SiteThemeSelect';

export async function SiteHeader() {
  const [{ t }, supabase] = await Promise.all([
    getServerDictionary(),
    createServerSupabaseClient(),
  ]);

  let userEmail: string | null = null;

  if (supabase) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userEmail = user?.email ?? null;
    } catch {
      userEmail = null;
    }
  }

  return (
    <header className="nav">
      <div className="wrap nav__in">
        <div className="nav__left">
          <Link href="/" className="lockup" aria-label={t.nav.homeLabel}>
            <span className="lockup__slash" aria-hidden="true">/</span>
            Game9K
          </Link>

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
            <Link href="/dashboard" className="nav__link">
              {t.nav.saved}
            </Link>
          </nav>
        </div>

        <div className="nav__right">
          <SiteThemeSelect />
          <SiteFontSelect />
          <ColorModeToggle />
          <LanguageToggle />
          {userEmail ? (
            <>
              <Link
                href="/dashboard"
                className="meta-tag"
                title={userEmail}
              >
                {userEmail.split('@')[0]}
              </Link>
              <SignOutButton />
            </>
          ) : (
            <Link href="/login" className="btn btn--line btn--sm">
              {t.nav.signIn}
            </Link>
          )}
          <Link href="/studio?tab=generate" className="btn btn--sm">
            {t.nav.newPage}
          </Link>
        </div>
      </div>
    </header>
  );
}
