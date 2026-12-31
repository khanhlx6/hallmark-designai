'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useI18n } from '@/components/I18nProvider';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/dashboard';
  const { t } = useI18n();
  const l = t.login;

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setError('Authentication is not configured.');
      setLoading(false);
      return;
    }

    try {
      if (mode === 'signup') {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          router.refresh();
          router.push(nextUrl);
          return;
        }
        setMessage(l.createdMsg);
        setMode('signin');
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        router.refresh();
        router.push(nextUrl);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Authentication failed.';
      const isNetwork =
        /failed to fetch|networkerror|err_name_not_resolved|network request failed/i.test(raw);
      setError(isNetwork ? l.networkError : raw);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="surface"
      style={{
        maxWidth: 420,
        margin: '0 auto',
        padding: 'var(--s-6)',
        display: 'grid',
        gap: 'var(--s-4)',
      }}
    >
      <div>
        <h1 style={{ fontSize: '2rem' }}>{mode === 'signin' ? l.signInTitle : l.signUpTitle}</h1>
        <p style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)', marginTop: 8 }}>{l.lead}</p>
      </div>

      <div className="seg" style={{ width: '100%' }}>
        <button
          type="button"
          aria-selected={mode === 'signin'}
          onClick={() => setMode('signin')}
          className="pill"
          style={{ flex: 1 }}
        >
          {l.signInTab}
        </button>
        <button
          type="button"
          aria-selected={mode === 'signup'}
          onClick={() => setMode('signup')}
          className="pill"
          style={{ flex: 1 }}
        >
          {l.signUpTab}
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 'var(--s-3)' }}>
        <label className="field">
          <span className="field__label">{l.email}</span>
          <input
            type="email"
            className="input"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
          />
        </label>

        <label className="field">
          <span className="field__label">{l.password}</span>
          <input
            type="password"
            className="input"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={l.passwordPlaceholder}
          />
        </label>

        <button type="submit" disabled={loading} className="btn" style={{ marginTop: 4 }}>
          {loading ? l.working : mode === 'signin' ? l.signInTab : l.signUpTab}
        </button>
      </form>

      {error && <p style={{ color: 'var(--fail)', fontSize: 'var(--text-small)' }}>{error}</p>}
      {message && <p style={{ color: 'var(--pass)', fontSize: 'var(--text-small)' }}>{message}</p>}
    </div>
  );
}

export default function LoginPage() {
  return (
    <main style={{ position: 'relative', paddingBlock: 'clamp(48px, 8vw, 96px)' }}>
      <div className="guides guides--l" aria-hidden="true" />
      <div className="guides guides--r" aria-hidden="true" />
      <div className="wrap" style={{ position: 'relative', zIndex: 1 }}>
        <Suspense fallback={<div style={{ textAlign: 'center', color: 'var(--muted)' }}>Loading...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
