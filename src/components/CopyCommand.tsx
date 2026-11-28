'use client';

import { useState } from 'react';

export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div
      className="sheet"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 12,
        padding: '7px 10px 7px 14px',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.86rem',
        maxWidth: '100%',
      }}
    >
      <span style={{ color: 'var(--accent)', userSelect: 'none' }}>$</span>
      <code style={{ overflowX: 'auto', whiteSpace: 'nowrap' }}>{command}</code>
      <button type="button" onClick={onCopy} className="btn btn--ghost btn--sm">
        {copied ? 'Đã chép' : 'Copy'}
      </button>
    </div>
  );
}
