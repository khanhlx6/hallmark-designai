import {
  convertPresetToHighlightsPack,
  getAllHighlightsPacks,
  type PolarityMode,
} from '@/lib/mcp/highlights-adapter';
import { MCP_CORS_HEADERS } from '@/lib/mcp/server';
import { getSiteThemePreset } from '@/lib/theme/site-theme';

export const runtime = 'nodejs';

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: MCP_CORS_HEADERS });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const format = url.searchParams.get('format') === 'css' ? 'css' : 'json';
  const rawMode = url.searchParams.get('mode');
  const mode: PolarityMode =
    rawMode === 'light' || rawMode === 'dark' || rawMode === 'native'
      ? rawMode
      : 'native';
  const rawSlugs = url.searchParams.get('slugs');

  const packs = rawSlugs
    ? rawSlugs
        .split(',')
        .map((s) => getSiteThemePreset(s.trim().toLowerCase()))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map((p) => convertPresetToHighlightsPack(p, mode))
    : getAllHighlightsPacks(mode);

  if (format === 'css') {
    const css = packs.map((p) => p.cssBlock).join('\n\n');
    return new Response(css, {
      status: 200,
      headers: {
        ...MCP_CORS_HEADERS,
        'Content-Type': 'text/css; charset=utf-8',
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
      },
    });
  }

  return Response.json(
    {
      count: packs.length,
      mode,
      themes: packs,
    },
    {
      status: 200,
      headers: {
        ...MCP_CORS_HEADERS,
        'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
      },
    }
  );
}
