import { loadApiKeyPool } from './api-key-pool';

export type FreeAiProvider =
  | 'mistral'
  | 'openrouter'
  | 'cloudflare'
  | 'groq'
  | 'gemini';

export type ProviderConfig = {
  label: string;
  baseUrl: string;
  envPrefix: string;
  keyPageUrl: string;
  requiredEnv?: string[];
  extraHeaders?: Record<string, string>;
};

export const AI_PROVIDERS: Record<FreeAiProvider, ProviderConfig> = {
  mistral: {
    label: 'Mistral AI',
    baseUrl: 'https://api.mistral.ai/v1',
    envPrefix: 'MISTRAL_API_KEY',
    keyPageUrl: 'https://console.mistral.ai/api-keys',
  },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    envPrefix: 'OPENROUTER_API_KEY',
    keyPageUrl: 'https://openrouter.ai/keys',
    extraHeaders: {
      'HTTP-Referer': 'https://hallmark-designai.vercel.app',
      'X-Title': 'Hallmark DesignAI',
    },
  },
  cloudflare: {
    label: 'Cloudflare Workers AI',
    baseUrl: 'https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/v1',
    envPrefix: 'CLOUDFLARE_API_KEY',
    keyPageUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    requiredEnv: ['CLOUDFLARE_ACCOUNT_ID'],
  },
  groq: {
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    envPrefix: 'GROQ_API_KEY',
    keyPageUrl: 'https://console.groq.com/keys',
  },
  gemini: {
    label: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    envPrefix: 'GEMINI_API_KEY',
    keyPageUrl: 'https://aistudio.google.com/apikey',
  },
};

export const AI_PROVIDER_IDS = Object.keys(AI_PROVIDERS) as FreeAiProvider[];

export function isFreeAiProvider(value: unknown): value is FreeAiProvider {
  return typeof value === 'string' && value in AI_PROVIDERS;
}

export type FreeModelOption = {
  key: string;
  label: string;
  provider: FreeAiProvider;
  providerLabel: string;
  apiName: string;
};

export const DEFAULT_FREE_MODELS: FreeModelOption[] = [
  // Mistral (Experiment free plan)
  {
    key: 'codestral',
    label: 'Codestral',
    provider: 'mistral',
    providerLabel: 'Mistral AI',
    apiName: 'codestral-latest',
  },
  {
    key: 'mistral-large',
    label: 'Mistral Large',
    provider: 'mistral',
    providerLabel: 'Mistral AI',
    apiName: 'mistral-large-latest',
  },
  // OpenRouter (:free models)
  {
    key: 'nemotron-3-ultra',
    label: 'Nemotron 3 Ultra (free)',
    provider: 'openrouter',
    providerLabel: 'OpenRouter',
    apiName: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  },
  {
    key: 'gemma-4-31b',
    label: 'Gemma 4 31B (free)',
    provider: 'openrouter',
    providerLabel: 'OpenRouter',
    apiName: 'google/gemma-4-31b-it:free',
  },
  {
    key: 'particle-1',
    label: 'Particle-1 Coding (free)',
    provider: 'openrouter',
    providerLabel: 'OpenRouter',
    apiName: 'particle-ai/particle-1:free',
  },
  // Cloudflare Workers AI
  {
    key: 'cf-gpt-oss-120b',
    label: 'GPT-OSS 120B',
    provider: 'cloudflare',
    providerLabel: 'Cloudflare Workers AI',
    apiName: '@cf/openai/gpt-oss-120b',
  },
  {
    key: 'cf-llama-3.3-70b',
    label: 'Llama 3.3 70B',
    provider: 'cloudflare',
    providerLabel: 'Cloudflare Workers AI',
    apiName: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  },
  // Groq (free tier)
  {
    key: 'gpt-oss-120b',
    label: 'GPT-OSS 120B',
    provider: 'groq',
    providerLabel: 'Groq',
    apiName: 'openai/gpt-oss-120b',
  },
  {
    key: 'qwen3-32b',
    label: 'Qwen3 32B',
    provider: 'groq',
    providerLabel: 'Groq',
    apiName: 'qwen/qwen3-32b',
  },
  {
    key: 'gpt-oss-20b',
    label: 'GPT-OSS 20B',
    provider: 'groq',
    providerLabel: 'Groq',
    apiName: 'openai/gpt-oss-20b',
  },
  // Google Gemini (AI Studio free tier)
  {
    key: 'gemini-3.5-flash',
    label: 'Gemini 3.5 Flash',
    provider: 'gemini',
    providerLabel: 'Google Gemini',
    apiName: 'gemini-3.5-flash',
  },
  {
    key: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    provider: 'gemini',
    providerLabel: 'Google Gemini',
    apiName: 'gemini-3.5-flash-lite',
  },
];

function envPrefixStem(provider: FreeAiProvider): string {
  return AI_PROVIDERS[provider].envPrefix.replace(/_API_KEY$/, '');
}

/**
 * Allows overriding any model's API ID via env without editing code:
 * e.g. MISTRAL_MODEL_CODESTRAL, OPENROUTER_MODEL_NEMOTRON_3_ULTRA
 */
export function resolveModelApiName(model: FreeModelOption): string {
  const envKey = `${envPrefixStem(model.provider)}_MODEL_${model.key
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_')}`;
  const override = process.env[envKey]?.trim();
  return override || model.apiName;
}

/**
 * Allows adding extra models for any provider via env without editing code:
 * e.g. OPENROUTER_EXTRA_MODELS="qwen/qwen3-coder:free|Qwen3 Coder,deepseek/deepseek-r1:free|DeepSeek R1"
 */
function loadExtraModelsForProvider(provider: FreeAiProvider): FreeModelOption[] {
  const raw = process.env[`${envPrefixStem(provider)}_EXTRA_MODELS`]?.trim();
  if (!raw) return [];
  const providerLabel = AI_PROVIDERS[provider].label;
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry, idx) => {
      const [apiName, customLabel] = entry.split('|').map((s) => s.trim());
      return {
        key: `${provider}-extra-${idx + 1}`,
        label: customLabel || apiName,
        provider,
        providerLabel,
        apiName,
      };
    });
}

export function getAllKnownModels(): FreeModelOption[] {
  const extras = AI_PROVIDER_IDS.flatMap(loadExtraModelsForProvider);
  return [...DEFAULT_FREE_MODELS, ...extras].map((m) => ({
    ...m,
    apiName: resolveModelApiName(m),
  }));
}

export function isProviderConfigured(provider: FreeAiProvider): boolean {
  const config = AI_PROVIDERS[provider];
  for (const required of config.requiredEnv ?? []) {
    if (!process.env[required]?.trim()) return false;
  }
  return loadApiKeyPool(config.envPrefix).length > 0;
}

export function configuredProviders(): FreeAiProvider[] {
  return AI_PROVIDER_IDS.filter(isProviderConfigured);
}

/**
 * Returns ONLY models whose provider env vars are configured on the server.
 * Adding MISTRAL_API_KEY, OPENROUTER_API_KEY, CLOUDFLARE_API_KEY + CLOUDFLARE_ACCOUNT_ID,
 * GROQ_API_KEY, or GEMINI_API_KEY on Vercel makes these models appear automatically.
 */
export function getConfiguredModels(): FreeModelOption[] {
  const active = new Set(configuredProviders());
  return getAllKnownModels().filter((m) => active.has(m.provider));
}

export function chatCompletionsUrl(
  provider: FreeAiProvider,
  overrideAccountId?: string
): string {
  const accountId =
    overrideAccountId?.trim() || process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || '';
  const baseUrl = AI_PROVIDERS[provider].baseUrl.replace('{accountId}', accountId);
  return `${baseUrl}/chat/completions`;
}
