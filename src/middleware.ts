import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|landing\\.html|style\\.css|js/|favicon\\.ico|favicon\\.svg|apple-touch-icon\\.png|OG-hallmark\\.png|themes/|made/|assets/).*)',
  ],
};
