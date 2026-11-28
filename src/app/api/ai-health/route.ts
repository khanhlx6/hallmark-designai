import { NextResponse } from 'next/server';
import { loadApiKeyPool } from '@/lib/ai/api-key-pool';
import {
  AI_PROVIDERS,
  chatCompletionsUrl,
  configuredProviders,
  getAllKnownModels,
  type FreeAiProvider,
} from '@/lib/ai/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type CheckResult = {
  provider: FreeAiProvider;
  label: string;
  keyCount: number;
  model?: string;
  ok: boolean;
  status?: number;
  detail?: string;
  sample?: string;
  keyTried?: string;
};

export async function GET(request: Request) {
  const only = new URL(request.url).searchParams.get('provider');
  const providers = configuredProviders().filter((p) => !only || p === only);
  const allModels = getAllKnownModels();
  const results: CheckResult[] = [];

  for (const provider of providers) {
    const config = AI_PROVIDERS[provider];
    const pool = loadApiKeyPool(config.envPrefix);
    const entry = allModels.find((m) => m.provider === provider);

    const base: CheckResult = {
      provider,
      label: config.label,
      keyCount: pool.length,
      model: entry?.apiName,
      ok: false,
    };

    if (!entry) {
      results.push({ ...base, detail: 'No model registered for provider' });
      continue;
    }

    let reported = false;
    let lastDetail = '';

    for (const { key, label } of pool.slice(0, 3)) {
      try {
        const res = await fetch(chatCompletionsUrl(provider), {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${key}`,
            ...(config.extraHeaders ?? {}),
          },
          body: JSON.stringify({
            model: entry.apiName,
            messages: [{ role: 'user', content: 'Say OK' }],
            max_tokens: 16,
            stream: false,
          }),
          cache: 'no-store',
        });

        if (res.ok) {
          const data = (await res.json().catch(() => null)) as {
            choices?: { message?: { content?: string } }[];
          } | null;
          results.push({
            ...base,
            ok: true,
            status: res.status,
            keyTried: label,
            sample: data?.choices?.[0]?.message?.content?.slice(0, 40),
          });
          reported = true;
          break;
        }

        const text = (await res.text().catch(() => '')).slice(0, 240);
        lastDetail = `${label}: HTTP ${res.status} - ${text}`;
        if (![401, 402, 403, 429].includes(res.status)) break;
      } catch (err) {
        lastDetail = `${label}: ${err instanceof Error ? err.message : 'network error'}`;
      }
    }

    if (!reported) results.push({ ...base, detail: lastDetail });
  }

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      providerCount: results.length,
      results,
    },
    { headers: { 'cache-control': 'no-store' } }
  );
}
