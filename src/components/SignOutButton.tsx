'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function SignOutButton() {
  const router = useRouter();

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
      Sign out
    </button>
  );
}
