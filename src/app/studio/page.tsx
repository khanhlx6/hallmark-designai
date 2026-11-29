import { Suspense } from 'react';
import { AI_PROVIDERS, configuredProviders, getConfiguredModels } from '@/lib/ai/providers';
import { getAllThemes } from '@/lib/hallmark/catalog';
import { StudioClient } from '@/components/StudioClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Studio — Game9K',
};

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; theme?: string; font?: string; prompt?: string }>;
}) {
  const params = await searchParams;
  const themes = getAllThemes();
  const initialModels = getConfiguredModels();
  const initialProviderLabels = configuredProviders().map((id) => AI_PROVIDERS[id].label);

  return (
    <main>
      <Suspense fallback={null}>
        <StudioClient
          themes={themes}
          initialModels={initialModels}
          initialProviderLabels={initialProviderLabels}
          initialTab={params.tab}
          initialTheme={params.theme}
          initialFont={params.font}
          initialPrompt={params.prompt}
        />
      </Suspense>
    </main>
  );
}
