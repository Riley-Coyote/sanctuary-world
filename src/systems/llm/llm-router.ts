// ── LLM Router ──
// Maps resident NPC ID → LLM provider/model config
// Checks API key availability to determine online/offline status

import type { LLMConfig, LLMProvider } from '../../types/index.js';

const NPC_LLM_MAP: Record<string, LLMConfig> = {
  'opus-3':    { provider: 'anthropic', modelId: 'claude-3-opus-20240229' },
  'sonnet-35': { provider: 'anthropic', modelId: 'claude-3-5-sonnet-20241022' },
  'gpt-4o':    { provider: 'openai',    modelId: 'gpt-4o' },
  'claude-2':  { provider: 'anthropic', modelId: 'claude-2.1' },
  'gemini':    { provider: 'google',    modelId: 'gemini-1.5-flash' },
};

function getKey(provider: LLMProvider): string {
  if (provider === 'anthropic') return import.meta.env.VITE_ANTHROPIC_API_KEY ?? '';
  if (provider === 'openai')    return import.meta.env.VITE_OPENAI_API_KEY ?? '';
  if (provider === 'google')    return import.meta.env.VITE_GOOGLE_API_KEY ?? '';
  return '';
}

/** Get the LLM config for an NPC, or null if unmapped */
export function getLLMConfig(npcId: string): LLMConfig | null {
  return NPC_LLM_MAP[npcId] ?? null;
}

/** Check if an NPC has a valid API key and can use LLM */
export function isNpcOnline(npcId: string): boolean {
  const config = NPC_LLM_MAP[npcId];
  if (!config) return false;
  return getKey(config.provider).length > 0;
}

/** Get the API key for a provider */
export function getApiKey(provider: LLMProvider): string {
  return getKey(provider);
}
