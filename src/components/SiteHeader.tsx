import Link from 'next/link';
import { getServerDictionary } from '@/lib/i18n/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ColorModeToggle } from './ColorModeToggle';
import { HeaderNewPageButton, HeaderPrimaryLinks } from './HeaderNavLinks';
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
          <a href="/" className="lockup" aria-label={t.nav.homeLabel}>
            <span className="lockup__slash" aria-hidden="true">/</span>
            Game9K
          </a>

          <HeaderPrimaryLinks />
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
          <HeaderNewPageButton />
        </div>
      </div>
    </header>
  );
}
