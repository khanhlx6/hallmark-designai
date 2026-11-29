import { NextResponse } from 'next/server';
import { getLocalPageById } from '@/lib/storage/fallback';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { injectUnifiedGame9KFooter } from '@/lib/theme/site-theme';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return new NextResponse('Invalid preview ID', { status: 400 });
  }

  let htmlCode: string | null = null;

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('generated_pages')
        .select('html_code')
        .eq('id', id)
        .single();
      htmlCode = data?.html_code ?? null;
    }
  } catch {
    // Fallback below
  }

  if (!htmlCode) {
    htmlCode = getLocalPageById(id)?.html_code ?? null;
  }

  if (!htmlCode) {
    return new NextResponse('Generated page not found', { status: 404 });
  }

  return new NextResponse(injectUnifiedGame9KFooter(htmlCode), {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
    },
  });
}
