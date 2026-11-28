'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/dashboard';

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
      setError('Authentication is not configured in this environment.');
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
        setMessage('Account created. You can sign in now.');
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
      setError(err instanceof Error ? err.message : 'Could not authenticate.');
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
        <h1 style={{ fontSize: '2rem' }}>{mode === 'signin' ? 'Sign in.' : 'Create an account.'}</h1>
        <p style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)', marginTop: 8 }}>
          Save composed pages, sloplint reports, and favourite themes across sessions.
        </p>
      </div>

      <div className="seg" style={{ width: '100%' }}>
        <button
          type="button"
          aria-selected={mode === 'signin'}
          onClick={() => setMode('signin')}
          className="pill"
          style={{ flex: 1 }}
        >
          Sign in
        </button>
        <button
          type="button"
          aria-selected={mode === 'signup'}
          onClick={() => setMode('signup')}
          className="pill"
          style={{ flex: 1 }}
        >
          Create account
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 'var(--s-3)' }}>
        <label className="field">
          <span className="field__label">Email</span>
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
          <span className="field__label">Password</span>
          <input
            type="password"
            className="input"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
          />
        </label>

        <button type="submit" disabled={loading} className="btn" style={{ marginTop: 4 }}>
          {loading ? 'Working…' : mode === 'signin' ? 'Sign in' : 'Create account'}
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
        <Suspense fallback={<div style={{ textAlign: 'center', color: 'var(--muted)' }}>Loading…</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
