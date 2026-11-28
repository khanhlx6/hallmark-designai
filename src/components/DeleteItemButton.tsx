'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function DeleteItemButton({
  kind,
  id,
}: {
  kind: 'page' | 'audit' | 'deal';
  id: string;
}) {
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  async function onDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/items?kind=${kind}&id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onDelete}
      disabled={deleting}
      className="btn btn--ghost btn--sm"
      style={{ color: 'var(--fail)', borderColor: 'var(--rule)' }}
    >
      {deleting ? '...' : 'Xóa'}
    </button>
  );
}
