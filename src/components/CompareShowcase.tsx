'use client';

import { useState } from 'react';
import { COMPARISON_PAIRS } from '@/lib/hallmark/data';

export function CompareShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [split, setSplit] = useState(52);
  const pair = COMPARISON_PAIRS[activeIdx];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'end',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.6rem)' }}>
            Cùng một prompt, khác biệt ở tiêu chuẩn thiết kế
          </h2>
          <p style={{ color: 'var(--ink-2)', marginTop: 6, maxWidth: '60ch' }}>
            Kéo thanh trượt để đối chiếu giao diện mặc định do AI sinh ra (trái) với bản dựng qua Hallmark{' '}
            <strong>{pair.themeName}</strong> (phải).
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {COMPARISON_PAIRS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={idx === activeIdx ? 'btn btn--sm' : 'btn btn--ghost btn--sm'}
            >
              {item.themeName} · {item.id}
            </button>
          ))}
        </div>
      </div>

      <div
        className="sheet"
        style={{
          position: 'relative',
          overflow: 'hidden',
          aspectRatio: '16 / 9',
          maxHeight: 620,
          width: '100%',
          userSelect: 'none',
          background: '#1a1917',
        }}
      >
        {/* Hallmark side (full base) */}
        <img
          src={pair.hallmarkImage}
          alt={`${pair.title} built with Hallmark`}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'top center',
          }}
        />

        {/* Bare AI side (clipped) */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: `inset(0 ${100 - split}% 0 0)`,
          }}
        >
          <img
            src={pair.bareImage}
            alt={`${pair.title} bare model output`}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top center',
            }}
          />
        </div>

        {/* Divider line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${split}%`,
            width: 2,
            background: '#ffffff',
            boxShadow: '0 0 12px rgba(0,0,0,0.45)',
            pointerEvents: 'none',
          }}
        />

        {/* Labels */}
        <span
          className="badge"
          style={{ position: 'absolute', top: 14, left: 14, background: 'rgba(20,20,20,0.82)', color: '#fff', borderColor: 'transparent' }}
        >
          Model mặc định (AI Slop)
        </span>
        <span
          className="badge"
          style={{ position: 'absolute', top: 14, right: 14, background: 'var(--accent)', color: '#fff', borderColor: 'transparent' }}
        >
          Hallmark · {pair.themeName}
        </span>

        {/* Accessible range slider */}
        <input
          type="range"
          min={5}
          max={95}
          value={split}
          aria-label="Compare bare model output with Hallmark output"
          onChange={(e) => setSplit(Number(e.target.value))}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            cursor: 'ew-resize',
            margin: 0,
          }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 10,
          fontSize: '0.85rem',
          color: 'var(--muted)',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <span>Prompt: “{pair.prompt}”</span>
        <span className="num">Split: {split}%</span>
      </div>
    </div>
  );
}
