import { NextResponse } from 'next/server';
import { dealThemes } from '@/lib/hallmark/engine';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      prompt?: string;
      genre?: string;
      job?: string;
      reroll?: number;
      save?: boolean;
    };

    if (!body.prompt || !body.prompt.trim()) {
      return NextResponse.json(
        { error: 'Please enter a project prompt to deal matching themes.' },
        { status: 400 }
      );
    }

    const result = dealThemes({
      prompt: body.prompt,
      genre: body.genre,
      job: body.job,
      reroll: body.reroll,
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
            .from('theme_deals')
            .insert({
              user_id: user?.id ?? null,
              prompt: body.prompt.trim().slice(0, 600),
              genre: result.genre,
              job: result.job,
              seed: result.seed,
              deals: result.deal,
              draw_plan: result.drawPlan,
              photos: result.photos,
              is_public: true,
            })
            .select('id')
            .single();

          savedId = data?.id ?? null;
        }
      } catch {
        // Non-blocking persistence
      }
    }

    return NextResponse.json({
      id: savedId,
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to deal themes.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
