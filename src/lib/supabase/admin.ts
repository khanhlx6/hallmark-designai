import { createClient } from '@supabase/supabase-js';

function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  return fetch(input, {
    ...init,
    signal: init?.signal || controller.signal,
  }).finally(() => clearTimeout(timer));
}

/**
 * Server-only Supabase client using SUPABASE_SERVICE_ROLE_KEY for privileged
 * billing webhook fulfillment and API key management.
 */
export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: fetchWithTimeout,
    },
  });
}

/**
 * Lightweight anon client solely for calling SECURITY DEFINER RPCs
 * (e.g. consume_api_quota) when no browser cookies are needed.
 */
export function createRpcSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: fetchWithTimeout,
    },
  });
}
