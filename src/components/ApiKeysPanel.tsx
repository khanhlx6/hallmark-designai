'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useI18n } from './I18nProvider';
import { formatUsd, formatVnd, type EffectiveEntitlement } from '@/lib/billing/plans';

export const SAVED_MCP_KEY_STORAGE = 'g9k_mcp_api_key';

export interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  total_requests: number;
  last_used_at: string | null;
  created_at: string;
}

export interface BillingOrderItem {
  id: string;
  order_code: string;
  plan: string;
  provider: string;
  currency: string;
  amount: number;
  status: string;
  paid_at: string | null;
  created_at: string;
}

interface ApiKeysPanelProps {
  initialEntitlement: EffectiveEntitlement;
  initialUsageToday: number;
  initialKeys: ApiKeyItem[];
  initialOrders: BillingOrderItem[];
  origin: string;
}

export function ApiKeysPanel({
  initialEntitlement,
  initialUsageToday,
  initialKeys,
  initialOrders,
  origin,
}: ApiKeysPanelProps) {
  const { t } = useI18n();
  const k = t.apiKeys;

  const [keys, setKeys] = useState<ApiKeyItem[]>(initialKeys);
  const [keyName, setKeyName] = useState('');
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const planLabel =
    initialEntitlement.plan === 'lifetime'
      ? k.planLifetime
      : initialEntitlement.plan === 'pro_monthly'
      ? k.planProMonthly
      : k.planFree;

  function copyValue(tag: string, text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(tag);
    setTimeout(() => setCopiedId((prev) => (prev === tag ? null : prev)), 1800);
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: keyName.trim() || 'Claude Code MCP' }),
      });
      const json = (await res.json()) as {
        key?: ApiKeyItem;
        rawKey?: string;
        error?: string;
      };
      if (!res.ok || !json.key || !json.rawKey) {
        throw new Error(json.error || 'Could not create API key.');
      }
      setKeys((prev) => [json.key!, ...prev]);
      setNewRawKey(json.rawKey);
      setKeyName('');
      try {
        window.localStorage.setItem(SAVED_MCP_KEY_STORAGE, json.rawKey);
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create API key.');
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    setRevokingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/keys/${id}`, { method: 'DELETE' });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Could not revoke key.');
      }
      setKeys((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not revoke key.');
    } finally {
      setRevokingId(null);
    }
  }

  const claudeCmd = newRawKey
    ? `claude mcp add --transport http game9k "${origin}/mcp?api_key=${newRawKey}"`
    : '';

  return (
    <section className="surface" style={{ padding: 'var(--s-5)', display: 'grid', gap: 'var(--s-5)' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 'var(--s-4)',
        }}
      >
        <div style={{ display: 'grid', gap: 'var(--s-2)', maxWidth: 640 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2>{k.heading}</h2>
            <span className={`meta-tag ${initialEntitlement.isPro ? 'meta-tag--pass' : ''}`}>
              {k.planLabel}: {planLabel}
            </span>
            <span className="meta-tag num">
              {k.quotaToday}: {initialUsageToday}/{initialEntitlement.dailyLimit} {k.callsUnit}
            </span>
            {initialEntitlement.currentPeriodEnd && initialEntitlement.plan === 'pro_monthly' && (
              <span className="meta-tag num">
                {k.renewsUntil}: {new Date(initialEntitlement.currentPeriodEnd).toLocaleDateString()}
              </span>
            )}
          </div>
          <p style={{ fontSize: 'var(--text-small)', color: 'var(--ink-2)' }}>{k.sub}</p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/mcp" className="btn btn--line btn--sm">
            MCP Hub
          </Link>
          {initialEntitlement.plan !== 'lifetime' && (
            <Link href="/pricing" className="btn btn--sm">
              {k.upgradeBtn}
            </Link>
          )}
        </div>
      </div>

      <form
        onSubmit={handleCreateKey}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--s-2)',
          alignItems: 'center',
        }}
      >
        <input
          className="input"
          style={{ flex: '1 1 240px', height: 40 }}
          value={keyName}
          onChange={(e) => setKeyName(e.target.value)}
          placeholder={k.keyNamePlaceholder}
          maxLength={64}
        />
        <button type="submit" disabled={creating} className="btn">
          {creating ? k.creatingKeyBtn : k.createKeyBtn}
        </button>
      </form>

      {error && (
        <p style={{ color: 'var(--fail)', fontSize: 'var(--text-small)' }}>{error}</p>
      )}

      {newRawKey && (
        <div
          style={{
            padding: 'var(--s-4)',
            borderRadius: 'var(--r-in)',
            background: 'var(--paper-2)',
            boxShadow: 'inset 0 0 0 1px var(--ink)',
            display: 'grid',
            gap: 'var(--s-3)',
          }}
        >
          <div style={{ fontSize: 'var(--text-small)', fontWeight: 500 }}>
            {k.newKeyAlertTitle}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <code
              className="mono"
              style={{
                flex: '1 1 240px',
                padding: '8px 12px',
                borderRadius: 'var(--r-in)',
                background: 'var(--paper)',
                border: '1px solid var(--line)',
                fontSize: 'var(--text-micro)',
                wordBreak: 'break-all',
              }}
            >
              {newRawKey}
            </code>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => copyValue('raw-key', newRawKey)}
            >
              {copiedId === 'raw-key' ? k.copiedBtn : k.copyBtn}
            </button>
          </div>

          <div style={{ display: 'grid', gap: 4 }}>
            <span style={{ fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
              {k.claudeQuickCmd}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <code
                className="mono"
                style={{
                  flex: '1 1 240px',
                  padding: '8px 12px',
                  borderRadius: 'var(--r-in)',
                  background: 'var(--paper)',
                  border: '1px solid var(--line)',
                  fontSize: 'var(--text-micro)',
                  wordBreak: 'break-all',
                }}
              >
                {claudeCmd}
              </code>
              <button
                type="button"
                className="btn btn--line btn--sm"
                onClick={() => copyValue('claude-cmd', claudeCmd)}
              >
                {copiedId === 'claude-cmd' ? k.copiedBtn : k.copyBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {keys.length === 0 ? (
        <p style={{ color: 'var(--muted)', fontSize: 'var(--text-small)' }}>{k.noKeysYet}</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-small)' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--line-2)', textAlign: 'left', color: 'var(--muted)' }}>
                <th style={{ padding: '8px 8px', fontWeight: 500 }}>{k.colName}</th>
                <th style={{ padding: '8px 8px', fontWeight: 500 }}>{k.colPrefix}</th>
                <th style={{ padding: '8px 8px', fontWeight: 500 }}>{k.colRequests}</th>
                <th style={{ padding: '8px 8px', fontWeight: 500 }}>{k.colLastUsed}</th>
                <th style={{ padding: '8px 8px', fontWeight: 500, textAlign: 'right' }}></th>
              </tr>
            </thead>
            <tbody>
              {keys.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid var(--line)' }}>
                  <td style={{ padding: '12px 8px', fontWeight: 500 }}>{item.name}</td>
                  <td className="mono" style={{ padding: '12px 8px', fontSize: 'var(--text-micro)', color: 'var(--muted)' }}>
                    {item.key_prefix}
                  </td>
                  <td className="mono num" style={{ padding: '12px 8px' }}>
                    {item.total_requests}
                  </td>
                  <td style={{ padding: '12px 8px', color: 'var(--muted)', fontSize: 'var(--text-micro)' }}>
                    {item.last_used_at
                      ? new Date(item.last_used_at).toLocaleDateString()
                      : k.neverUsed}
                  </td>
                  <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                    <button
                      type="button"
                      disabled={revokingId === item.id}
                      onClick={() => void handleRevoke(item.id)}
                      className="btn btn--line btn--sm"
                    >
                      {k.revokeBtn}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {initialOrders.length > 0 && (
        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 'var(--s-4)', display: 'grid', gap: 'var(--s-2)' }}>
          <h3>{k.ordersHeading}</h3>
          <div style={{ display: 'grid', gap: 8 }}>
            {initialOrders.map((ord) => (
              <div
                key={ord.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 'var(--r-in)',
                  background: 'var(--paper)',
                  border: '1px solid var(--line)',
                  fontSize: 'var(--text-small)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <code className="mono" style={{ fontSize: 'var(--text-micro)' }}>
                    {ord.order_code}
                  </code>
                  <span>
                    {ord.plan === 'lifetime' ? k.planLifetime : k.planProMonthly}
                  </span>
                  <span className="mono num" style={{ color: 'var(--muted)', fontSize: 'var(--text-micro)' }}>
                    {ord.currency === 'VND' ? formatVnd(ord.amount) : formatUsd(ord.amount)}
                  </span>
                </div>
                <span className={`meta-tag ${ord.status === 'paid' ? 'meta-tag--pass' : ''}`}>
                  {ord.status === 'paid' ? k.statusPaid : k.statusPending}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
