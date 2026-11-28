'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useI18n } from './I18nProvider';

export function SignOutButton() {
  const router = useRouter();
  const { t } = useI18n();

  async function handleSignOut() {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.refresh();
    router.push('/');
  }

  return (
    <button type="button" onClick={handleSignOut} className="btn btn--quiet btn--sm">
      {t.nav.signOut}
    </button>
  );
}
