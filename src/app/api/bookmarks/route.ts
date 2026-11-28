import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ slugs: [] });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ slugs: [] });

  const { data } = await supabase
    .from('theme_bookmarks')
    .select('theme_slug')
    .eq('user_id', user.id);

  return NextResponse.json({
    slugs: (data || []).map((r) => r.theme_slug),
  });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in to bookmark favorite themes.' },
      { status: 401 }
    );
  }

  const body = (await request.json()) as { themeSlug?: string };
  const slug = body.themeSlug?.trim() || '';
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: 'Invalid theme slug.' }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from('theme_bookmarks')
    .select('id')
    .eq('user_id', user.id)
    .eq('theme_slug', slug)
    .maybeSingle();

  if (existing?.id) {
    await supabase.from('theme_bookmarks').delete().eq('id', existing.id);
    return NextResponse.json({ bookmarked: false, themeSlug: slug });
  }

  await supabase.from('theme_bookmarks').insert({
    user_id: user.id,
    theme_slug: slug,
  });

  return NextResponse.json({ bookmarked: true, themeSlug: slug });
}
