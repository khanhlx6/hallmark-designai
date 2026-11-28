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
    <header className="topbar">
      <div className="wrap topbar__in">
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Link href="/" className="brand" aria-label="Hallmark DesignAI Home">
            <span className="brand__slash">/</span>
            <span>hallmark</span>
            <span className="badge" style={{ marginLeft: 8 }}>
              v2.0 SaaS
            </span>
          </Link>

          <nav className="navlinks" aria-label="Main navigation">
            <Link href="/studio" className="navlink">
              AI Studio
            </Link>
            <Link href="/studio?tab=audit" className="navlink">
              Anti-Slop Check
            </Link>
            <Link href="/gallery" className="navlink">
              50 Themes
            </Link>
            <Link href="/dashboard" className="navlink">
              Dashboard
            </Link>
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {userEmail ? (
            <>
              <Link
                href="/dashboard"
                className="badge badge--pass"
                style={{ textDecoration: 'none' }}
                title={userEmail}
              >
                {userEmail.split('@')[0]}
              </Link>
              <SignOutButton />
            </>
          ) : (
            <Link href="/login" className="btn btn--ghost btn--sm">
              Đăng nhập
            </Link>
          )}
          <Link href="/studio?tab=generate" className="btn btn--accent btn--sm">
            Tạo trang AI
          </Link>
        </div>
      </div>
    </header>
  );
}
