import { NextResponse } from 'next/server';
import { extractApiKeyFromRequest, verifyAndConsumeApiKey } from '@/lib/billing/api-keys';
import { generateGame9KPage } from '@/lib/hallmark/engine';
import { saveLocalPage } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const headerApiKey = extractApiKeyFromRequest(request);
    if (headerApiKey) {
      const quota = await verifyAndConsumeApiKey(headerApiKey, 'studio');
      if (!quota.allowed) {
        return NextResponse.json(
          {
            error:
              quota.reason === 'daily_quota_exceeded'
                ? `Daily API quota reached (${quota.dailyUsed}/${quota.dailyLimit}). Upgrade at /pricing.`
                : 'Invalid or revoked Game9K API key.',
          },
          { status: quota.reason === 'daily_quota_exceeded' ? 429 : 401 }
        );
      }
    }

    const body = (await request.json()) as {
      prompt?: string;
      brandName?: string;
      themeSlug?: string;
      fontSlug?: string;
      job?: string;
      modelKey?: string;
      apiKey?: string;
      provider?: string;
      model?: string;
      cloudflareAccountId?: string;
      save?: boolean;
    };

    if (!body.prompt || !body.prompt.trim()) {
      return NextResponse.json(
        { error: 'Please describe the page you want to generate.' },
        { status: 400 }
      );
    }

    const generated = await generateGame9KPage({
      prompt: body.prompt,
      brandName: body.brandName,
      themeSlug: body.themeSlug,
      fontSlug: body.fontSlug,
      job: body.job,
      modelKey: body.modelKey,
      apiKey: body.apiKey,
      provider: body.provider,
      model: body.model,
      cloudflareAccountId: body.cloudflareAccountId,
    });

    let savedId: string | null = null;
    const lintSummary = {
      score: generated.lint.score,
      ...generated.lint.summary,
    };

    if (body.save !== false) {
      try {
        const supabase = await createServerSupabaseClient();
        if (supabase) {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          const { data } = await supabase
            .from('generated_pages')
            .insert({
              user_id: user?.id ?? null,
              title: generated.title,
              prompt: generated.prompt,
              theme_slug: generated.theme.slug,
              theme_name: generated.theme.name,
              genre: generated.theme.genre,
              job: generated.job,
              engine: generated.engine,
              html_code: generated.htmlCode,
              lint_summary: lintSummary,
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
        const local = saveLocalPage({
          user_id: null,
          title: generated.title,
          prompt: generated.prompt,
          theme_slug: generated.theme.slug,
          theme_name: generated.theme.name,
          genre: generated.theme.genre,
          job: generated.job,
          engine: generated.engine,
          html_code: generated.htmlCode,
          lint_summary: lintSummary,
          is_public: true,
        });
        savedId = local.id;
      }
    }

    return NextResponse.json({
      id: savedId,
      shareUrl: savedId ? `/share/page/${savedId}` : null,
      previewUrl: savedId ? `/api/preview/${savedId}` : null,
      ...generated,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Generation failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
