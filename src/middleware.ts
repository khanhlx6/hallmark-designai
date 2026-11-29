import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === '/' && request.nextUrl.searchParams.has('_rsc')) {
    return new NextResponse(null, { status: 204 });
  }

  if (pathname.toLowerCase() === '/mcp') {
    const accept = request.headers.get('accept') || '';
    const isRpcCall =
      request.method === 'POST' ||
      request.method === 'OPTIONS' ||
      request.method === 'DELETE' ||
      (request.method === 'GET' && !accept.includes('text/html'));

    if (isRpcCall) {
      const target = request.nextUrl.clone();
      target.pathname = '/api/mcp';
      return NextResponse.rewrite(target);
    }

    if (pathname !== '/mcp') {
      const target = request.nextUrl.clone();
      target.pathname = '/mcp';
      return NextResponse.redirect(target, 308);
    }
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|landing\\.html|style\\.css|js/|favicon\\.ico|favicon\\.svg|apple-touch-icon\\.png|OG-hallmark\\.png|themes/|made/|assets/).*)',
  ],
};
