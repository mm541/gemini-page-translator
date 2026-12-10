export const STORAGE_KEYS = {
  CONFIG: 'gpt_config_v1',
  QUOTA: 'gpt_quota_v1',
  CACHE: 'gpt_cache_v1',
};

export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const NVIDIA_NIM_API_BASE = 'https://integrate.api.nvidia.com/v1';

export const DEFAULT_KNOWN_MODELS = [
  {
    id: 'gemini-3.5-flash-lite',
    provider: 'gemini',
    name: 'Gemini 3.5 Flash-Lite',
    defaultRpd: 500,
    thinkingLevel: 'MINIMAL',
  },
  {
    id: 'gemini-3.1-flash-lite',
    provider: 'gemini',
    name: 'Gemini 3.1 Flash-Lite',
    defaultRpd: 500,
    thinkingLevel: 'MINIMAL',
  },
  {
    id: 'gemini-3.8-flash',
    provider: 'gemini',
    name: 'Gemini 3.8 Flash',
    defaultRpd: 20,
    thinkingLevel: 'LOW',
  },
  {
    id: 'gemini-4-hydrogen',
    provider: 'gemini',
    name: 'Gemini 4 Hydrogen',
    defaultRpd: 20,
    thinkingLevel: 'LOW',
  },
  {
    id: 'gemini-3.6-flash',
    provider: 'gemini',
    name: 'Gemini 3.6 Flash',
    defaultRpd: 20,
    thinkingLevel: 'LOW',
  },
  {
    id: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    provider: 'nvidia-nim',
    name: 'Nemotron 3.5 Super 120B (NIM)',
    defaultRpd: 2000,
    contextWindow: 1000000,
  },
  {
    id: 'nvidia/nemotron-3.5-bolt-e4b',
    provider: 'nvidia-nim',
    name: 'Nemotron 3.5 Bolt (NIM)',
    defaultRpd: 2000,
    contextWindow: 64000,
  },
  {
    id: 'nvidia/nemotron-3-ultra-550b-a55b',
    provider: 'nvidia-nim',
    name: 'Nemotron 3 Ultra 550B (NIM)',
    defaultRpd: 2000,
    contextWindow: 1000000,
  },
];

export const MODEL_PRESETS = {
  lite: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],
  nim: [
    'nvidia/nemotron-3.5-super-vl-120b-a12b',
    'nvidia/nemotron-3.5-bolt-e4b',
    'nvidia/nemotron-3-ultra-550b-a55b',
  ],
  balanced: ['gemini-3.5-flash-lite'],
  quality: ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'],
};

export const DEFAULT_CONFIG = {
  configVersion: 3,
  apiKeys: [],
  openaiCompat: {
    baseUrl: '',
    modelId: '',
    apiKey: '',
  },
  targetLang: 'English',
  displayMode: 'replace', // 'replace' | 'bilingual'
  modelPreset: 'balanced', // 'lite' | 'nim' | 'openai' | 'balanced' | 'quality' | 'single' | 'custom'
  selectedModel: 'gemini-3.5-flash-lite',
  modelRotation: 'waterfall', // 'waterfall' | 'alternate'
  customModelChain: ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'],
  knownModels: DEFAULT_KNOWN_MODELS.map((m) => ({ ...m })),
  style: 'natural', // 'natural' | 'literal' | 'concise'
  customPrompt: '',
  batchMaxChars: 24000,
  batchMaxItems: 250,
  concurrency: 1,
  skipSameLang: true,
  translateAttributes: false,
  observeDynamic: false,
  autoTranslateHosts: [],
  hiddenPillHosts: [],
  pillSide: 'right',
  pillTopPct: 72,
  enableCache: true,
  cacheMaxEntries: 2000,
};

export const TARGET_LANGUAGES = [
  'English',
  'Hindi',
  'Hinglish',
  'Urdu',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Chinese (Simplified)',
  'Chinese (Traditional)',
  'Korean',
  'Arabic',
  'Russian',
  'Portuguese',
  'Custom',
];
