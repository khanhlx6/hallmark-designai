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
      setError('Supabase chưa được cấu hình biến môi trường.');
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
        setMessage('Tài khoản đã được tạo! Bạn có thể đăng nhập ngay.');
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
      setError(err instanceof Error ? err.message : 'Xác thực thất bại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sheet" style={{ maxWidth: 440, margin: '48px auto', padding: 28, display: 'grid', gap: 18 }}>
      <div>
        <span className="badge badge--pass">Supabase Auth</span>
        <h1 style={{ fontSize: '1.85rem', marginTop: 10 }}>
          {mode === 'signin' ? 'Đăng nhập vào Studio' : 'Tạo tài khoản mới'}
        </h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--ink-2)', marginTop: 6 }}>
          Đồng bộ các trang đã dựng, lịch sử chấm điểm Anti-Slop và danh sách theme yêu thích vào tài khoản cá nhân của bạn.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={() => setMode('signin')}
          className={mode === 'signin' ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
          style={{ flex: 1 }}
        >
          Đăng nhập
        </button>
        <button
          type="button"
          onClick={() => setMode('signup')}
          className={mode === 'signup' ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
          style={{ flex: 1 }}
        >
          Đăng ký nhanh
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <label style={{ display: 'grid', gap: 5, fontSize: '0.88rem' }}>
          <span>Email</span>
          <input
            type="email"
            className="input"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ban@domain.com"
          />
        </label>

        <label style={{ display: 'grid', gap: 5, fontSize: '0.88rem' }}>
          <span>Mật khẩu (tối thiểu 6 ký tự)</span>
          <input
            type="password"
            className="input"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </label>

        <button type="submit" disabled={loading} className="btn btn--accent">
          {loading
            ? 'Đang xử lý...'
            : mode === 'signin'
            ? 'Đăng nhập'
            : 'Tạo tài khoản & Đăng nhập'}
        </button>
      </form>

      {error && <p style={{ color: 'var(--fail)', fontSize: '0.86rem' }}>{error}</p>}
      {message && <p style={{ color: 'var(--pass)', fontSize: '0.86rem' }}>{message}</p>}
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="wrap">
      <Suspense fallback={<div style={{ padding: 48, textAlign: 'center' }}>Đang tải...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
