import { headers } from 'next/headers';
import { getServerDictionary } from '@/lib/i18n/server';
import {
  buildHighlightsRuntimeBridgeCode,
  getAllHighlightsPacks,
} from '@/lib/mcp/highlights-adapter';
import { McpHubClient } from '@/components/McpHubClient';

export default async function McpPage() {
  const [{ t }, hdrs] = await Promise.all([getServerDictionary(), headers()]);
  const host = hdrs.get('x-forwarded-host') || hdrs.get('host') || 'game9k-theme.vercel.app';
  const proto = hdrs.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  const mcpUrl = `${proto}://${host}/mcp`;

  const packs = getAllHighlightsPacks('native');
  const bridgeCode = buildHighlightsRuntimeBridgeCode('https://game9k-theme.vercel.app/mcp');

  return (
    <main>
      <section className="page-head">
        <div className="guides guides--l" aria-hidden="true" />
        <div className="guides guides--r" aria-hidden="true" />
        <div className="wrap">
          <div className="eyebrow">{t.mcp.eyebrow}</div>
          <h1 style={{ fontSize: 'var(--text-hero)', margin: 'var(--s-2) 0 0' }}>
            {t.mcp.title}
          </h1>
          <p className="lead">{t.mcp.lead}</p>
        </div>
      </section>

      <div className="wrap">
        <McpHubClient packs={packs} mcpUrl={mcpUrl} bridgeCode={bridgeCode} />
      </div>
    </main>
  );
}
