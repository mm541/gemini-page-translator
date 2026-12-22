import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readBundle } from './helpers/jsdom-env.mjs';

describe('ESM source modules', () => {
  it('imports all ESM source modules in src/ cleanly with expected exports', async () => {
    const expected = {
      '../src/core/constants.js': [
        'STORAGE_KEYS',
        'GEMINI_API_BASE',
        'NVIDIA_NIM_API_BASE',
        'DEFAULT_KNOWN_MODELS',
        'MODEL_PRESETS',
        'DEFAULT_CONFIG',
        'TARGET_LANGUAGES',
      ],
      '../src/core/utils.js': [
        'fnv1a32',
        'hashPair',
        'deriveKeyId',
        'maskKey',
        'parseApiKeys',
        'formatApiKeysText',
        'getPacificDateString',
        'escapeXmlText',
        'unescapeXmlText',
        'gmGet',
        'gmSet',
        'gmDelete',
      ],
      '../src/core/storage/config-store.js': ['ConfigStore'],
      '../src/core/storage/quota-store.js': ['QuotaStore'],
      '../src/core/storage/cache.js': ['TranslationCache'],
      '../src/core/storage/index.js': ['ConfigStore', 'QuotaStore', 'TranslationCache'],
      '../src/providers/gemini.js': [
        'GEMINI_PROVIDER_ID',
        'geminiProvider',
        'resolveThinkingConfig',
        'SAFETY_BLOCK_REASONS',
        'extractResponseText',
        'classify429Error',
        'parseRetryDelayMs',
      ],
      '../src/providers/nvidia-nim.js': [
        'NVIDIA_NIM_PROVIDER_ID',
        'extractNimResponseText',
        'nvidiaNimProvider',
      ],
      '../src/providers/openai-compat.js': [
        'OPENAI_COMPAT_PROVIDER_ID',
        'OPENAI_COMPAT_PRESETS',
        'normalizeOpenAiBaseUrl',
        'extractOpenAiCompatHost',
        'isLocalHttpUrl',
        'isInsecureRemoteHttpUrl',
        'doesVaultKeyMatchOpenAiHost',
        'extractOpenAiCompatResponseText',
        'openaiCompatProvider',
      ],
      '../src/providers/index.js': [
        'DEFAULT_PROVIDER_ID',
        'PROVIDERS',
        'detectKeyProvider',
        'registerProvider',
        'getProvider',
        'listProviders',
        'resolveModelProvider',
      ],
      '../src/client/http.js': ['gmRequestPromise'],
      '../src/client/stream-parser.js': ['SseLineDecoder', 'IncrementalTranslationScanner'],
      '../src/client/scheduler.js': ['KeyModelScheduler'],
      '../src/client/translation-client.js': ['TranslationClient', 'GeminiClient'],
      '../src/dom/lang-detect.js': [
        'shouldSkipText',
        'ENGLISH_COMMON_WORDS',
        'FOREIGN_LATIN_STOPWORDS',
      ],
      '../src/dom/filters.js': [
        'beginStyleCache',
        'endStyleCache',
        'getCachedComputedStyle',
        'isExcludedElement',
        'hasExcludedAncestor',
        'isDisplayNone',
        'isVisibilityHidden',
        'hasHiddenAncestor',
        'isComputedBlockDisplay',
        'isFlexOrGridContainer',
        'hasTranslatableTextContent',
        'countTranslatableTextNodes',
      ],
      '../src/dom/inline-blocks.js': [
        'serializeInlineBlock',
        'serializeBrSegments',
        'parsePlaceholderTokens',
        'applyInlineBlockTranslation',
        'restoreElementSnapshot',
        'snapshotElementTree',
        'stripClonedAttrsRecursively',
        'stripIdsRecursively',
        'buildBatches',
      ],
      '../src/dom/preservation.js': ['PreservationController'],
      '../src/dom/translator.js': ['DomTranslator'],
      '../src/ui/styles/tokens.js': ['TOKENS_CSS'],
      '../src/ui/styles/pill.css.js': ['PILL_CSS'],
      '../src/ui/styles/drawer.css.js': ['DRAWER_CSS'],
      '../src/ui/styles/controls.css.js': ['CONTROLS_CSS'],
      '../src/ui/styles/index.js': ['UI_CSS'],
      '../src/ui/icons.js': ['SVG_SPECS', 'createSvgIcon'],
      '../src/ui/primitives.js': [
        'wrapSelect',
        'createSwitch',
        'createSegmentedControl',
        'createGlassGroup',
      ],
      '../src/ui/pill.js': ['PillController'],
      '../src/ui/picker.js': ['openGlassPicker', 'closeGlassPicker'],
      '../src/ui/panels/translate-panel.js': ['createTranslatePanel'],
      '../src/ui/panels/keys-panel.js': ['createKeysPanel'],
      '../src/ui/panels/advanced-panel.js': ['createAdvancedPanel'],
      '../src/ui/index.js': ['TranslatorUI'],
      '../src/main.js': ['bootstrap'],
    };

    for (const [relPath, names] of Object.entries(expected)) {
      const mod = await import(new URL(relPath, import.meta.url).href);
      for (const name of names) {
        assert.ok(mod[name] !== undefined, `Expected export ${name} from ${relPath}`);
      }
    }
  });
});

describe('Tampermonkey metadata header', () => {
  it('contains required Tampermonkey metadata directives at top of bundle', () => {
    const code = readBundle();
    assert.ok(code.startsWith('// ==UserScript=='), 'Userscript header must start at line 1');
    assert.match(code, /@grant\s+GM_xmlhttpRequest/);
    assert.match(code, /@grant\s+GM_getValue/);
    assert.match(code, /@grant\s+GM_setValue/);
    assert.match(code, /@grant\s+GM_deleteValue/);
    assert.match(code, /@grant\s+GM_registerMenuCommand/);
    assert.match(code, /@connect\s+generativelanguage\.googleapis\.com/);
    assert.match(code, /@connect\s+integrate\.api\.nvidia\.com/);
    assert.match(code, /@connect\s+openrouter\.ai/);
    assert.match(code, /@connect\s+api\.groq\.com/);
    assert.match(code, /@connect\s+api\.together\.xyz/);
    assert.match(code, /@connect\s+api\.fireworks\.ai/);
    assert.match(code, /@connect\s+localhost/);
    assert.doesNotMatch(code, /@connect\s+\*/);
    assert.match(code, /@run-at\s+document-end/);
    assert.match(code, /@noframes/);
    assert.match(code, /@match\s+\*:\/\/\*\/\*/);
    assert.match(
      code,
      /@updateURL\s+https:\/\/raw\.githubusercontent\.com\/mm541\/gemini-page-translator\/main\/dist\/gemini-page-translator\.user\.js/
    );
    assert.match(
      code,
      /@downloadURL\s+https:\/\/raw\.githubusercontent\.com\/mm541\/gemini-page-translator\/main\/dist\/gemini-page-translator\.user\.js/
    );
  });
});
