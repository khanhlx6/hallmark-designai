import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { SignOutButton } from './SignOutButton';

export async function SiteHeader() {
  const supabase = await createServerSupabaseClient();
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
          <Link href="/" className="lockup" aria-label="Hallmark home">
            <span className="lockup__slash" aria-hidden="true">/</span>
            hallmark
          </Link>

          <nav className="nav__links" aria-label="Primary">
            <Link href="/studio" className="nav__link">
              Studio
            </Link>
            <Link href="/studio?tab=audit" className="nav__link">
              Slop lint
            </Link>
            <Link href="/gallery" className="nav__link">
              50 Themes
            </Link>
            <Link href="/dashboard" className="nav__link">
              Saved
            </Link>
          </nav>
        </div>

        <div className="nav__right">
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
              Sign in
            </Link>
          )}
          <Link href="/studio?tab=generate" className="btn btn--sm">
            New page
          </Link>
        </div>
      </div>
    </header>
  );
}
