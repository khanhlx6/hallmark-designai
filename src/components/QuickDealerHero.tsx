'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const QUICK_PROMPTS = [
  'Quán cà phê specialty rang xay thủ công ở Sài Gòn',
  'Developer webhook replay & observability CLI',
  'Xưởng gốm thủ công và lớp học cuối tuần tại Hà Nội',
  'Phòng nghe nhạc vinyl & cocktail tối giản',
];

export function QuickDealerHero() {
  const [prompt, setPrompt] = useState(QUICK_PROMPTS[0]);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = encodeURIComponent(prompt.trim() || QUICK_PROMPTS[0]);
    router.push(`/studio?tab=deal&prompt=${q}`);
  }

  return (
    <div className="sheet" style={{ padding: 20, marginTop: 28 }}>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <label htmlFor="hero-deal-input" style={{ fontWeight: 500, fontSize: '0.92rem' }}>
            Thử ngay Interactive Theme Dealer & AI Playground
          </label>
          <span className="badge badge--pass">Live Node API + Supabase</span>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            id="hero-deal-input"
            className="input"
            style={{ flex: '1 1 320px' }}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Nhập mô tả sản phẩm, quán cà phê, SaaS, portfolio..."
          />
          <button type="submit" className="btn btn--accent">
            Gợi ý 3 Theme & Tạo trang
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Mẫu nhanh:</span>
          {QUICK_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setPrompt(sample)}
              className="badge"
              style={{ cursor: 'pointer' }}
            >
              {sample}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
