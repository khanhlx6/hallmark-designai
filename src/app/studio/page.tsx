import { getAllThemes } from '@/lib/hallmark/catalog';
import { StudioClient } from '@/components/StudioClient';

export const metadata = {
  title: 'AI Studio — Hallmark DesignAI',
};

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; theme?: string; prompt?: string }>;
}) {
  const params = await searchParams;
  const themes = getAllThemes();

  return (
    <main>
      <StudioClient
        themes={themes}
        initialTab={params.tab}
        initialTheme={params.theme}
        initialPrompt={params.prompt}
      />
    </main>
  );
}
