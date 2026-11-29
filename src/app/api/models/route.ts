import { NextResponse } from 'next/server';
import { configuredProviders, getConfiguredModels } from '@/lib/ai/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    {
      providers: configuredProviders(),
      models: getConfiguredModels(),
    },
    { headers: { 'cache-control': 'no-store' } }
  );
}
