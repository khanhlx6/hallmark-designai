import { NextResponse } from 'next/server';
import type { SlopFinding } from '@/lib/hallmark/engine';
import {
  buildAuditExportFilename,
  buildAuditExportPayload,
} from '@/lib/audit/export-json';
import { getLocalAuditById } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const url = new URL(request.url);
  const isDownload = url.searchParams.get('download') === '1';

  let audit: {
    id: string;
    source_type?: string | null;
    source_label: string;
    genre?: string | null;
    scope: string;
    score: number;
    summary: unknown;
    findings: unknown;
    created_at?: string | null;
  } | null = null;

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('slop_audits')
        .select(
          'id, source_type, source_label, genre, scope, score, summary, findings, created_at'
        )
        .eq('id', id)
        .single();
      audit = data ?? null;
    }
  } catch {
    // Fallback below
  }

  if (!audit) {
    audit = getLocalAuditById(id);
  }

  if (!audit) {
    return NextResponse.json({ error: 'Audit report not found.' }, { status: 404 });
  }

  const summary = (audit.summary || {}) as {
    fails?: number;
    reflex?: number;
    warns?: number;
  };
  const findings = (audit.findings || []) as SlopFinding[];

  const payload = buildAuditExportPayload({
    id: audit.id,
    sourceLabel: audit.source_label,
    sourceType: audit.source_type ?? null,
    scope: audit.scope,
    genre: audit.genre ?? null,
    score: audit.score,
    summary,
    findings,
    createdAt: audit.created_at ?? null,
  });

  const filename = buildAuditExportFilename({
    id: audit.id,
    sourceLabel: audit.source_label,
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  if (isDownload) {
    headers['Content-Disposition'] = `attachment; filename="${filename}"`;
  }

  return new NextResponse(`${JSON.stringify(payload, null, 2)}\n`, {
    status: 200,
    headers,
  });
}
