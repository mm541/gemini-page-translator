import { geminiProvider, GEMINI_PROVIDER_ID } from './gemini.js';
import { nvidiaNimProvider, NVIDIA_NIM_PROVIDER_ID } from './nvidia-nim.js';

export const DEFAULT_PROVIDER_ID = GEMINI_PROVIDER_ID;

export const PROVIDERS = new Map([
  [geminiProvider.id, geminiProvider],
  [nvidiaNimProvider.id, nvidiaNimProvider],
]);

export function detectKeyProvider(apiKey) {
  const clean = String(apiKey || '').trim();
  if (clean.startsWith('nvapi-')) {
    return NVIDIA_NIM_PROVIDER_ID;
  }
  return DEFAULT_PROVIDER_ID;
}

export function registerProvider(provider) {
  if (!provider || typeof provider.id !== 'string' || !provider.id.trim()) {
    throw new Error('Provider must define a non-empty string id.');
  }
  const cleanId = provider.id.trim();
  PROVIDERS.set(cleanId, provider);
  return provider;
}

export function getProvider(providerId) {
  return PROVIDERS.get(providerId || DEFAULT_PROVIDER_ID) || geminiProvider;
}

export function listProviders() {
  return Array.from(PROVIDERS.values());
}

export function resolveModelProvider(modelId, knownModels = []) {
  const meta = (knownModels || []).find((m) => m && m.id === modelId);
  if (meta && typeof meta.provider === 'string' && meta.provider.trim()) {
    return meta.provider.trim();
  }
  if (typeof modelId === 'string' && modelId.includes('/')) {
    return NVIDIA_NIM_PROVIDER_ID;
  }
  return DEFAULT_PROVIDER_ID;
}
