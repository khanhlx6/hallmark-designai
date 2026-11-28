const MAX_CONSECUTIVE_MISSING = 5;
const HARD_SAFETY_CEILING = 500;

export type PooledKey = { label: string; key: string };

/**
 * Load all keys for an env prefix:
 *   <PREFIX>, <PREFIX>1, <PREFIX>2, ...
 * Also supports comma-separated keys inside a single env var.
 */
export function loadApiKeyPool(
  prefix: string,
  env: NodeJS.ProcessEnv = process.env
): PooledKey[] {
  const pool: PooledKey[] = [];

  const pushRaw = (label: string, raw: string | undefined) => {
    if (typeof raw !== 'string' || !raw.trim()) return false;
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return false;
    parts.forEach((k, idx) => {
      pool.push({
        label: parts.length > 1 ? `${label}[${idx + 1}]` : label,
        key: k,
      });
    });
    return true;
  };

  pushRaw(prefix, env[prefix]);

  let consecutiveMissing = 0;
  for (let i = 1; i <= HARD_SAFETY_CEILING; i++) {
    const label = `${prefix}${i}`;
    if (pushRaw(label, env[label])) {
      consecutiveMissing = 0;
    } else {
      consecutiveMissing++;
      if (consecutiveMissing >= MAX_CONSECUTIVE_MISSING) break;
    }
  }

  return pool;
}

const stickyKeyIndexByPrefix = new Map<string, number>();

export function getStickyKeyIndex(prefix: string): number {
  return stickyKeyIndexByPrefix.get(prefix) ?? 0;
}

export function setStickyKeyIndex(prefix: string, index: number): void {
  stickyKeyIndexByPrefix.set(prefix, index);
}

export function isRotatableFailure(status: number, message?: string | null): boolean {
  if ([401, 402, 403, 408, 429, 500, 502, 503, 504].includes(status)) return true;
  const text = (message || '').toLowerCase();
  return (
    text.includes('rate limit') ||
    text.includes('rate_limit') ||
    text.includes('quota') ||
    text.includes('resource_exhausted') ||
    text.includes('insufficient') ||
    text.includes('exceeded') ||
    text.includes('overloaded')
  );
}
