import { NextRequest, NextResponse } from 'next/server';
import {
  FONTZZ_MCP_URL,
  buildSiteFontOverrideCss,
  fetchFontzzCatalogViaMcp,
  fetchFontzzFamilyViaMcp,
} from '@/lib/fontzz/mcp-client';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug')?.trim() || '';
  const format = searchParams.get('format')?.trim() || 'json';
  const group = searchParams.get('group')?.trim() || '';

  if (slug) {
    const font = await fetchFontzzFamilyViaMcp(slug, FONTZZ_MCP_URL);
    if (!font) {
      return NextResponse.json(
        { error: `Unknown Fontzz family "${slug}"` },
        { status: 404, headers: CORS }
      );
    }
    if (format === 'css') {
      return new NextResponse(buildSiteFontOverrideCss(font), {
        status: 200,
        headers: {
          ...CORS,
          'Content-Type': 'text/css; charset=utf-8',
          'Cache-Control': 'public, max-age=300, s-maxage=3600',
        },
      });
    }
    return NextResponse.json({ endpoint: FONTZZ_MCP_URL, font }, { headers: CORS });
  }

  const catalog = await fetchFontzzCatalogViaMcp(FONTZZ_MCP_URL);
  const filtered = group
    ? catalog.fonts.filter((f) => f.group === group)
    : catalog.fonts;

  return NextResponse.json(
    {
      endpoint: catalog.endpoint,
      live: catalog.live,
      count: filtered.length,
      fonts: filtered,
    },
    {
      headers: {
        ...CORS,
        'Cache-Control': 'public, max-age=300, s-maxage=1800',
      },
    }
  );
}
