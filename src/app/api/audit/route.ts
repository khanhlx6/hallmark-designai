import { NextResponse } from 'next/server';
import { auditTarget } from '@/lib/hallmark/engine';
import { saveLocalAudit } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mode?: 'url' | 'code';
      url?: string;
      code?: string;
      css?: string;
      genre?: string;
      scope?: 'page' | 'component' | 'app';
      save?: boolean;
    };

    const mode = body.mode === 'url' ? 'url' : 'code';
    const result = await auditTarget({
      mode,
      url: body.url,
      code: body.code,
      css: body.css,
      genre: body.genre,
      scope: body.scope || 'page',
    });

    let savedId: string | null = null;
    if (body.save !== false) {
      try {
        const supabase = await createServerSupabaseClient();
        if (supabase) {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          const { data } = await supabase
            .from('slop_audits')
            .insert({
              user_id: user?.id ?? null,
              source_type: result.sourceType,
              source_label: result.sourceLabel,
              genre: body.genre || null,
              scope: body.scope || 'page',
              score: result.score,
              summary: result.summary,
              findings: result.findings,
              html_snapshot: result.htmlSnapshot,
              is_public: true,
            })
            .select('id')
            .single();

          savedId = data?.id ?? null;
        }
      } catch {
        // Fallback below
      }

      if (!savedId) {
        const local = saveLocalAudit({
          user_id: null,
          source_type: result.sourceType,
          source_label: result.sourceLabel,
          genre: body.genre || null,
          scope: body.scope || 'page',
          score: result.score,
          summary: result.summary,
          findings: result.findings,
          html_snapshot: result.htmlSnapshot,
          is_public: true,
        });
        savedId = local.id;
      }
    }

    return NextResponse.json({
      id: savedId,
      shareUrl: savedId ? `/share/audit/${savedId}` : null,
      score: result.score,
      sourceType: result.sourceType,
      sourceLabel: result.sourceLabel,
      summary: result.summary,
      findings: result.findings,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Audit failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
