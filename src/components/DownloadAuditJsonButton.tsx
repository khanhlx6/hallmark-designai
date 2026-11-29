'use client';

import type { MouseEvent } from 'react';
import {
  buildAuditExportFilename,
  buildAuditExportPayload,
  type AuditExportInput,
} from '@/lib/audit/export-json';

interface DownloadAuditJsonButtonProps {
  audit: AuditExportInput;
  label: string;
  size?: 'default' | 'sm';
}

export function DownloadAuditJsonButton({
  audit,
  label,
  size = 'default',
}: DownloadAuditJsonButtonProps) {
  const filename = buildAuditExportFilename({
    id: audit.id,
    sourceLabel: audit.sourceLabel,
  });
  const fallbackHref = audit.id
    ? `/api/audit/${encodeURIComponent(audit.id)}?download=1`
    : '#';

  function handleDownload(e: MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    const payload = buildAuditExportPayload(audit);
    const json = `${JSON.stringify(payload, null, 2)}\n`;
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return (
    <a
      href={fallbackHref}
      download={filename}
      onClick={handleDownload}
      className={size === 'sm' ? 'btn btn--line btn--sm' : 'btn btn--line'}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 2.5v7.5" />
        <path d="M4.75 7.25 8 10.5l3.25-3.25" />
        <path d="M2.75 13h10.5" />
      </svg>
      <span>{label}</span>
    </a>
  );
}
