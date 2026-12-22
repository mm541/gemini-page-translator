import { DEFAULT_CONFIG, DEFAULT_KNOWN_MODELS } from './core/constants.js';
import { parseApiKeys, getPacificDateString } from './core/utils.js';
import { ConfigStore, QuotaStore, TranslationCache } from './core/storage/index.js';
import {
  resolveThinkingConfig,
  extractResponseText,
  classify429Error,
} from './providers/gemini.js';
import {
  NVIDIA_NIM_PROVIDER_ID,
  extractNimResponseText,
} from './providers/nvidia-nim.js';
import {
  OPENAI_COMPAT_PROVIDER_ID,
  OPENAI_COMPAT_PRESETS,
  normalizeOpenAiBaseUrl,
  extractOpenAiCompatResponseText,
} from './providers/openai-compat.js';
import {
  registerProvider,
  getProvider,
  resolveModelProvider,
  detectKeyProvider,
} from './providers/index.js';
import { KeyModelScheduler } from './client/scheduler.js';
import { TranslationClient, GeminiClient } from './client/translation-client.js';
import { SseLineDecoder, IncrementalTranslationScanner } from './client/stream-parser.js';
import { shouldSkipText } from './dom/lang-detect.js';
import {
  buildBatches,
  serializeInlineBlock,
  serializeBrSegments,
  parsePlaceholderTokens,
  applyInlineBlockTranslation,
  restoreElementSnapshot,
  snapshotElementTree,
} from './dom/inline-blocks.js';
import { DomTranslator } from './dom/translator.js';
import { TranslatorUI } from './ui/index.js';

const MOUNT_FLAG = Symbol.for('gpt_translator_mounted');

export function bootstrap() {
  if (window.top !== window.self) return;
  if (!document.documentElement) return;
  if (window[MOUNT_FLAG]) return;

  const configStore = new ConfigStore();
  const quotaStore = new QuotaStore();
  const cache = new TranslationCache(() => configStore.get().cacheMaxEntries);
  const scheduler = new KeyModelScheduler(configStore, quotaStore);
  const client = new GeminiClient(configStore, quotaStore, scheduler);

  let ui = null;
  const translator = new DomTranslator(configStore, cache, client, {
    onStateChange: () => {
      if (ui) {
        ui.updateProgress(
          translator.state
            ? {
                completed: translator.totalCompleted,
                total: translator.totalDiscovered,
                state: translator.state,
              }
            : { completed: 0, total: 0, state: 'idle' }
        );
      }
    },
    onProgress: (prog) => {
      if (ui) ui.updateProgress(prog);
    },
    onToast: (msg, kind) => {
      if (ui) ui.showToast(msg, kind);
    },
    onRequireKeys: () => {
      if (ui) ui.openDrawer('keys');
    },
  });

  ui = new TranslatorUI(configStore, quotaStore, cache, client, translator);
  ui.mount();
  window[MOUNT_FLAG] = true;

  window.addEventListener('pageshow', () => {
    if (ui) {
      ui.ensureMounted();
      ui._positionPill();
    }
  });

  const cfg = configStore.get();
  const hasCreds =
    typeof configStore.hasConfiguredCredentials === 'function'
      ? configStore.hasConfiguredCredentials()
      : Boolean(cfg.apiKeys && cfg.apiKeys.length > 0);
  if (cfg.autoTranslateHosts.includes(location.hostname) && hasCreds) {
    translator.start();
  }
}

const isTestEnv =
  typeof globalThis !== 'undefined' && typeof globalThis.__GPT_TEST_HOOK__ === 'function';

if (isTestEnv) {
  globalThis.__GPT_TEST_HOOK__({
    parseApiKeys,
    getPacificDateString,
    shouldSkipText,
    resolveThinkingConfig,
    buildBatches,
    serializeInlineBlock,
    serializeBrSegments,
    parsePlaceholderTokens,
    applyInlineBlockTranslation,
    restoreElementSnapshot,
    snapshotElementTree,
    KeyModelScheduler,
    TranslationClient,
    GeminiClient,
    registerProvider,
    getProvider,
    resolveModelProvider,
    detectKeyProvider,
    NVIDIA_NIM_PROVIDER_ID,
    extractNimResponseText,
    OPENAI_COMPAT_PROVIDER_ID,
    OPENAI_COMPAT_PRESETS,
    normalizeOpenAiBaseUrl,
    extractOpenAiCompatResponseText,
    SseLineDecoder,
    IncrementalTranslationScanner,
    TranslationCache,
    ConfigStore,
    QuotaStore,
    DomTranslator,
    TranslatorUI,
    extractResponseText,
    classify429Error,
    DEFAULT_CONFIG,
    DEFAULT_KNOWN_MODELS,
  });
} else if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
}
