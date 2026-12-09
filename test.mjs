import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const SCRIPT_PATH = fileURLToPath(new URL('./dist/gemini-page-translator.user.js', import.meta.url));

function readBundle() {
  return fs.readFileSync(SCRIPT_PATH, 'utf8');
}

function loadUserscriptInJsdom(
  html = '<!doctype html><html><head><title>Test Page</title></head><body></body></html>',
  opts = {}
) {
  const dom = new JSDOM(html, {
    url: opts.url || 'https://example.com/',
    runScripts: 'outside-only',
  });
  const { window } = dom;
  const { document } = window;
  const gmStore = opts.gmStore || new Map();
  let gmRequestHandler = null;
  let exported = null;

  if (!window.AbortController) {
    window.AbortController = globalThis.AbortController;
  }

  window.GM_getValue = (k, def) => (gmStore.has(k) ? gmStore.get(k) : def);
  window.GM_setValue = (k, v) => gmStore.set(k, v);
  window.GM_deleteValue = (k) => gmStore.delete(k);
  window.GM_registerMenuCommand = opts.onRegisterMenu || (() => {});
  window.GM_xmlhttpRequest = (reqOpts) => {
    if (gmRequestHandler) {
      return gmRequestHandler(reqOpts);
    }
    if (reqOpts.onerror) reqOpts.onerror({ error: 'No mock handler' });
    return { abort() {} };
  };

  if (!opts.runBootstrap) {
    window.__GPT_TEST_HOOK__ = (api) => {
      exported = api;
    };
  }

  const bundleCode = readBundle();
  window.eval(bundleCode);

  if (!opts.runBootstrap) {
    assert.ok(exported, 'Test hook should export internals');
  }

  return {
    api: exported,
    dom,
    window,
    document,
    gmStore,
    bundleCode,
    setRequestHandler: (fn) => {
      gmRequestHandler = fn;
    },
  };
}

// ============================================================================
// 0. ESM SOURCE MODULES
// ============================================================================
describe('ESM source modules', () => {
  it('imports all 11 ESM source modules in src/ cleanly with expected exports', async () => {
    const expected = {
      './src/constants.js': [
        'STORAGE_KEYS',
        'GEMINI_API_BASE',
        'NVIDIA_NIM_API_BASE',
        'DEFAULT_KNOWN_MODELS',
        'MODEL_PRESETS',
        'DEFAULT_CONFIG',
        'TARGET_LANGUAGES',
      ],
      './src/utils.js': [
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
      './src/storage.js': ['ConfigStore', 'QuotaStore', 'TranslationCache'],
      './src/providers/gemini.js': [
        'GEMINI_PROVIDER_ID',
        'geminiProvider',
        'resolveThinkingConfig',
        'SAFETY_BLOCK_REASONS',
        'extractResponseText',
        'classify429Error',
        'parseRetryDelayMs',
      ],
      './src/providers/nvidia-nim.js': [
        'NVIDIA_NIM_PROVIDER_ID',
        'extractNimResponseText',
        'nvidiaNimProvider',
      ],
      './src/providers/index.js': [
        'DEFAULT_PROVIDER_ID',
        'PROVIDERS',
        'detectKeyProvider',
        'registerProvider',
        'getProvider',
        'listProviders',
        'resolveModelProvider',
      ],
      './src/client/http.js': ['gmRequestPromise'],
      './src/client/stream-parser.js': ['SseLineDecoder', 'IncrementalTranslationScanner'],
      './src/client/scheduler.js': ['KeyModelScheduler'],
      './src/client/translation-client.js': ['TranslationClient', 'GeminiClient'],
      './src/lang-detect.js': ['shouldSkipText', 'ENGLISH_COMMON_WORDS', 'FOREIGN_LATIN_STOPWORDS'],
      './src/inline-blocks.js': [
        'serializeInlineBlock',
        'serializeBrSegments',
        'parsePlaceholderTokens',
        'applyInlineBlockTranslation',
        'restoreElementSnapshot',
        'snapshotElementTree',
        'buildBatches',
      ],
      './src/dom-translator.js': ['DomTranslator'],
      './src/ui/styles/tokens.js': ['TOKENS_CSS'],
      './src/ui/styles/pill.css.js': ['PILL_CSS'],
      './src/ui/styles/drawer.css.js': ['DRAWER_CSS'],
      './src/ui/styles/controls.css.js': ['CONTROLS_CSS'],
      './src/ui/styles/index.js': ['UI_CSS'],
      './src/ui/icons.js': ['SVG_SPECS', 'createSvgIcon'],
      './src/ui/primitives.js': [
        'wrapSelect',
        'createSwitch',
        'createSegmentedControl',
        'createGlassGroup',
      ],
      './src/ui/pill.js': ['PillController'],
      './src/ui/panels/translate-panel.js': ['createTranslatePanel'],
      './src/ui/panels/keys-panel.js': ['createKeysPanel'],
      './src/ui/panels/advanced-panel.js': ['createAdvancedPanel'],
      './src/ui/index.js': ['TranslatorUI'],
      './src/main.js': ['bootstrap'],
    };

    for (const [relPath, names] of Object.entries(expected)) {
      const mod = await import(new URL(relPath, import.meta.url).href);
      for (const name of names) {
        assert.ok(mod[name] !== undefined, `Expected export ${name} from ${relPath}`);
      }
    }
  });
});

// ============================================================================
// 1. METADATA, CONFIG, QUOTA & CACHE
// ============================================================================
describe('Metadata, Config, Quota & Cache', () => {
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

  it('parses API keys (bare, labeled, piped, comments, blank lines, dedup)', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const parsed = api.parseApiKeys(`
      # My personal accounts
      AIzaBareKey1111111111111111

      Acc2: AIzaLabeledKey2222222222
      Acc3 | AIzaPipeKey333333333333

      # Duplicate key below should be ignored
      Dup: AIzaBareKey1111111111111111
    `);
    assert.equal(parsed.length, 3);
    assert.equal(parsed[0].key, 'AIzaBareKey1111111111111111');
    assert.equal(parsed[0].label, 'Key 1');
    assert.equal(parsed[1].label, 'Acc2');
    assert.equal(parsed[1].key, 'AIzaLabeledKey2222222222');
    assert.equal(parsed[2].label, 'Acc3');
    assert.equal(parsed[2].key, 'AIzaPipeKey333333333333');
    assert.ok(parsed[0].id.startsWith('k_'));
  });

  it('computes Pacific date & resets daily quota across midnight PT', (t) => {
    const { api, gmStore, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const beforeMidnight = new Date('2026-12-08T07:59:59Z');
    const afterMidnight = new Date('2026-12-08T08:00:01Z');
    assert.equal(api.getPacificDateString(beforeMidnight), '2026-12-07');
    assert.equal(api.getPacificDateString(afterMidnight), '2026-12-08');

    let fakeNow = beforeMidnight.getTime();
    const qs = new api.QuotaStore(() => fakeNow);
    qs.recordSuccess('k_1', 'gemini-4-hydrogen');
    qs.recordRpdExhausted('k_1', 'gemini-4-hydrogen', 'Daily quota hit');
    assert.equal(qs.getStat('k_1', 'gemini-4-hydrogen').rpdExhaustedDate, '2026-12-07');
    assert.equal(qs.getStat('k_1', 'gemini-4-hydrogen').requestsToday, 1);

    fakeNow = afterMidnight.getTime();
    const qsAfter = new api.QuotaStore(() => fakeNow);
    const statAfter = qsAfter.getStat('k_1', 'gemini-4-hydrogen');
    assert.equal(statAfter.requestsToday, 0);
    assert.equal(statAfter.rpdExhaustedDate, null);
    assert.ok(gmStore.has('gpt_quota_v1'));
  });

  it('migrates v1/v2 -> v3 config while preserving user keys and preset', (t) => {
    const gmStore = new Map();
    gmStore.set('gpt_config_v1', {
      apiKeys: [{ id: 'k_abc', key: 'AIzaTestMigrated', label: 'Main' }],
      targetLang: 'English',
      batchMaxChars: 4500,
      batchMaxItems: 35,
      concurrency: 2,
      translateAttributes: true,
      modelPreset: 'quality',
    });
    const { api, dom } = loadUserscriptInJsdom(undefined, { gmStore });
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    const cfg = cfgStore.get();
    assert.equal(cfg.configVersion, 3);
    assert.equal(cfg.apiKeys.length, 1);
    assert.equal(cfg.apiKeys[0].key, 'AIzaTestMigrated');
    assert.equal(cfg.modelPreset, 'quality');
    assert.equal(cfg.batchMaxChars, 24000);
    assert.equal(cfg.batchMaxItems, 250);
    assert.equal(cfg.concurrency, 1);
    assert.equal(cfg.translateAttributes, false);
    assert.equal(cfg.observeDynamic, false);
  });

  it('migrates QuotaStore v1 -> v2 clearing stale flags & clearKeyInvalid resets key health', (t) => {
    const { api, gmStore, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const todayPt = api.getPacificDateString();
    gmStore.set('gpt_quota_v1', {
      ptDate: todayPt,
      rrIndex: { 'gemini-3.5-flash-lite': 1 },
      stats: {
        'k_abc::gemini-3.5-flash-lite': {
          requestsToday: 20,
          rpmCooldownUntil: Date.now() + 60000,
          rpdExhaustedDate: todayPt,
          invalid: true,
          consecutive429: 3,
          last429At: Date.now(),
          lastError: 'Stale error',
          lastUsedAt: Date.now(),
        },
      },
    });

    const qs = new api.QuotaStore();
    const migratedStat = qs.getStat('k_abc', 'gemini-3.5-flash-lite');
    assert.equal(migratedStat.invalid, false);
    assert.equal(migratedStat.rpdExhaustedDate, null);
    assert.equal(migratedStat.requestsToday, 0);

    qs.markKeyInvalid('k_abc', ['gemini-3.5-flash-lite'], 'Bad key');
    assert.equal(qs.getStat('k_abc', 'gemini-3.5-flash-lite').invalid, true);
    qs.clearKeyInvalid(['k_abc']);
    assert.equal(qs.getStat('k_abc', 'gemini-3.5-flash-lite').invalid, false);
    assert.equal(qs.getStat('k_abc', 'gemini-3.5-flash-lite').lastError, '');
  });

  it('handles persistent LRU cache hit/miss, lang/style isolation, and eviction', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cache = new api.TranslationCache(() => 100);
    cache.set('English', 'natural', 'Hola', 'Hello');
    assert.equal(cache.get('English', 'natural', 'Hola'), 'Hello');
    assert.equal(cache.get('English', 'literal', 'Hola'), null);
    assert.equal(cache.get('Hindi', 'natural', 'Hola'), null);

    for (let i = 0; i < 120; i++) {
      cache.set('English', 'natural', `item_${i}`, `tr_${i}`);
    }
    assert.equal(cache.size(), 100);
    assert.equal(cache.get('English', 'natural', 'item_0'), null);
    assert.equal(cache.get('English', 'natural', 'item_119'), 'tr_119');
  });

  it('round-trips Config JSON export/import', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfg1 = new api.ConfigStore();
    cfg1.save({
      apiKeys: api.parseApiKeys('Main: AIzaTest123456'),
      targetLang: 'Hindi',
      displayMode: 'bilingual',
      modelPreset: 'quality',
      autoTranslateHosts: ['news.ycombinator.com'],
    });
    const exported = cfg1.exportJson();

    const { api: api2, dom: dom2 } = loadUserscriptInJsdom();
    t.after(() => dom2.window.close());
    const cfg2 = new api2.ConfigStore();
    const imported = cfg2.importJson(exported);
    assert.equal(imported.apiKeys.length, 1);
    assert.equal(imported.apiKeys[0].key, 'AIzaTest123456');
    assert.equal(imported.targetLang, 'Hindi');
    assert.equal(imported.displayMode, 'bilingual');
    assert.equal(imported.modelPreset, 'quality');
    assert.deepEqual(
      JSON.parse(JSON.stringify(imported.autoTranslateHosts)),
      ['news.ycombinator.com']
    );
  });
});

// ============================================================================
// 2. SCHEDULER & GEMINI CLIENT
// ============================================================================
describe('Scheduler & GeminiClient', () => {
  it('rotates across 3 keys in round-robin & spreads concurrent in-flight slots', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('K1: key1\nK2: key2\nK3: key3'),
      modelPreset: 'balanced',
    });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);

    const s1 = sched.acquireSlot();
    const s2 = sched.acquireSlot();
    const s3 = sched.acquireSlot();
    assert.deepEqual(
      JSON.parse(JSON.stringify([s1.keyObj.key, s2.keyObj.key, s3.keyObj.key])),
      ['key1', 'key2', 'key3']
    );

    const s4 = sched.acquireSlot();
    assert.equal(s4.keyObj.key, 'key1');

    sched.releaseSlot(s1.pairKey);
    sched.releaseSlot(s2.pairKey);
    sched.releaseSlot(s3.pairKey);
    sched.releaseSlot(s4.pairKey);

    const seq = [sched.acquireSlot(), sched.acquireSlot(), sched.acquireSlot()];
    assert.equal(new Set(seq.map((s) => s.keyObj.key)).size, 3);
  });

  it('cascades model waterfall (gemini-4-hydrogen -> gemini-3.8-flash -> gemini-3.5-flash-lite)', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const now = 1_700_000_000_000;
    const cfgStore = new api.ConfigStore();
    const keys = api.parseApiKeys('K1: key1\nK2: key2');
    cfgStore.save({ apiKeys: keys, modelPreset: 'quality' });
    const qs = new api.QuotaStore(() => now);
    const sched = new api.KeyModelScheduler(cfgStore, qs, () => now);

    assert.equal(sched.acquireSlot().modelId, 'gemini-4-hydrogen');

    qs.recordRpdExhausted(keys[0].id, 'gemini-4-hydrogen', 'PerDay');
    qs.recordRpdExhausted(keys[1].id, 'gemini-4-hydrogen', 'PerDay');
    const next1 = sched.acquireSlot();
    assert.equal(next1.modelId, 'gemini-3.8-flash');
    sched.releaseSlot(next1.pairKey);

    qs.recordRpdExhausted(keys[0].id, 'gemini-3.8-flash', 'PerDay');
    qs.recordRpdExhausted(keys[1].id, 'gemini-3.8-flash', 'PerDay');
    const next2 = sched.acquireSlot();
    assert.equal(next2.modelId, 'gemini-3.5-flash-lite');
  });

  it('alternates keys strictly on every call in Duo mode & prefers idle keys under concurrency', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    // 1. 2 NVIDIA NIM keys + NIM Duo (Super <-> Bolt)
    const now = 1_700_000_000_000;
    const cfgStore = new api.ConfigStore();
    const nimKeys = api.parseApiKeys('N1: nvapi-key-one\nN2: nvapi-key-two');
    cfgStore.save({ apiKeys: nimKeys, modelPreset: 'nim' });
    const qs = new api.QuotaStore(() => now);
    const sched = new api.KeyModelScheduler(cfgStore, qs, () => now);

    const seqNim = [];
    for (let i = 0; i < 4; i++) {
      const slot = sched.acquireSlot();
      seqNim.push([slot.keyObj.label, slot.modelId]);
      sched.releaseSlot(slot.pairKey);
    }
    assert.deepEqual(seqNim, [
      ['N1', 'nvidia/nemotron-3.5-super-vl-120b-a12b'],
      ['N2', 'nvidia/nemotron-3.5-bolt-e4b'],
      ['N1', 'nvidia/nemotron-3.5-bolt-e4b'],
      ['N2', 'nvidia/nemotron-3.5-super-vl-120b-a12b'],
    ]);

    // Concurrent slots must pick different keys AND different models
    const c1 = sched.acquireSlot();
    const c2 = sched.acquireSlot();
    assert.notEqual(c1.keyObj.id, c2.keyObj.id, 'Concurrent Duo slots must use different keys');
    assert.notEqual(c1.modelId, c2.modelId, 'Concurrent Duo slots must use different models');
    sched.releaseSlot(c1.pairKey);
    sched.releaseSlot(c2.pairKey);

    // 2. 3 Gemini keys + Flash-Lite Duo (3.5 <-> 3.1) -> coprime counts hit all 6 pairs evenly
    const gemKeys = api.parseApiKeys('G1: AIzaKey1\nG2: AIzaKey2\nG3: AIzaKey3');
    cfgStore.save({ apiKeys: gemKeys, modelPreset: 'lite' });
    const seqGem = [];
    for (let i = 0; i < 6; i++) {
      const slot = sched.acquireSlot();
      seqGem.push([slot.keyObj.label, slot.modelId]);
      sched.releaseSlot(slot.pairKey);
    }
    assert.deepEqual(seqGem, [
      ['G1', 'gemini-3.5-flash-lite'],
      ['G2', 'gemini-3.1-flash-lite'],
      ['G3', 'gemini-3.5-flash-lite'],
      ['G1', 'gemini-3.1-flash-lite'],
      ['G2', 'gemini-3.5-flash-lite'],
      ['G3', 'gemini-3.1-flash-lite'],
    ]);
  });

  it('handles 401 invalid key, 400 thinkingConfig downgrade, and 429 RPD exhaustion', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    const keys = api.parseApiKeys('K1: badkey\nK2: goodkey');
    cfgStore.save({ apiKeys: keys, modelPreset: 'balanced' });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.GeminiClient(cfgStore, qs, sched);

    const calls = [];
    setRequestHandler((opts) => {
      const apiKey = opts.headers['x-goog-api-key'];
      const body = JSON.parse(opts.data);
      calls.push({ apiKey, thinking: body.generationConfig.thinkingConfig });

      if (apiKey === 'badkey') {
        opts.onload({
          status: 401,
          responseText: JSON.stringify({ error: { message: 'API_KEY_INVALID' } }),
        });
        return { abort() {} };
      }

      if (
        body.generationConfig.thinkingConfig &&
        body.generationConfig.thinkingConfig.thinkingLevel === 'MINIMAL'
      ) {
        opts.onload({
          status: 400,
          responseText: JSON.stringify({
            error: { message: 'thinkingLevel MINIMAL is not supported by this model' },
          }),
        });
        return { abort() {} };
      }

      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [
                  { thought: true, text: 'internal reasoning should be ignored' },
                  { text: '```json\n{"translations":[{"id":0,"text":"Hello"}]}\n```' },
                ],
              },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const res = await client.translateBatch([{ id: 1, text: 'Hola' }], 'Title');
    assert.equal(res.get(1), 'Hello');
    assert.equal(calls.length, 3);
    assert.equal(calls[0].apiKey, 'badkey');
    assert.equal(calls[1].thinking.thinkingLevel, 'MINIMAL');
    assert.equal(calls[2].thinking.thinkingLevel, 'LOW');
    assert.equal(qs.getStat(keys[0].id, 'gemini-3.5-flash-lite').invalid, true);
    assert.equal(qs.getStat(keys[1].id, 'gemini-3.5-flash-lite').invalid, false);

    setRequestHandler((opts) => {
      opts.onload({
        status: 429,
        responseHeaders: 'retry-after: 12',
        responseText: JSON.stringify({
          error: { message: 'Quota exceeded for quota metric GenerateContentRequestsPerDay' },
        }),
      });
      return { abort() {} };
    });
    await assert.rejects(
      () => client.translateBatch([{ id: 2, text: 'Bonjour' }], 'Title'),
      /quota|invalid/i
    );
    assert.equal(
      qs.getStat(keys[1].id, 'gemini-3.5-flash-lite').rpdExhaustedDate,
      api.getPacificDateString()
    );
  });

  it('splits batch on MAX_TOKENS and truncated JSON SyntaxError', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), modelPreset: 'balanced' });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.GeminiClient(cfgStore, qs, sched);

    setRequestHandler((opts) => {
      const reqBody = JSON.parse(opts.data);
      const items = JSON.parse(reqBody.contents[0].parts[0].text).items;
      if (items.length > 1) {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            candidates: [
              {
                finishReason: 'MAX_TOKENS',
                content: { parts: [{ text: '{"translations":[{"id":0,"text":"trun' }] },
              },
            ],
          }),
        });
        return { abort() {} };
      }
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [
                  { thought: true, text: 'thinking...' },
                  {
                    text: JSON.stringify({
                      translations: [{ id: 0, text: `EN:${items[0].text}` }],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const out = await client.translateBatch(
      [
        { id: 10, text: 'A' },
        { id: 20, text: 'B' },
      ],
      'Doc'
    );
    assert.equal(out.get(10), 'EN:A');
    assert.equal(out.get(20), 'EN:B');

    // Also verify SyntaxError with STOP finishReason splits cleanly
    setRequestHandler((opts) => {
      const reqBody = JSON.parse(opts.data);
      const items = JSON.parse(reqBody.contents[0].parts[0].text).items;
      if (items.length > 1) {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            candidates: [
              { finishReason: 'STOP', content: { parts: [{ text: '{"translations":[{"id":0,"text":"broken' }] } },
            ],
          }),
        });
        return { abort() {} };
      }
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [{ text: JSON.stringify({ translations: [{ id: 0, text: `OK:${items[0].text}` }] }) }],
              },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const out2 = await client.translateBatch(
      [
        { id: 5, text: 'Premier' },
        { id: 9, text: 'Deuxième' },
      ],
      'Title'
    );
    assert.equal(out2.get(5), 'OK:Premier');
    assert.equal(out2.get(9), 'OK:Deuxième');
  });

  it('remaps non-contiguous caller IDs to 0..N-1 & handles 1-based / positional responses', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1') });
    const quotaStore = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    let sentWireIds = [];
    setRequestHandler((opts) => {
      const reqBody = JSON.parse(opts.data);
      assert.equal(reqBody.generationConfig.maxOutputTokens, 60000);
      const items = JSON.parse(reqBody.contents[0].parts[0].text).items;
      sentWireIds = items.map((it) => it.id);
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      translations: [
                        { id: 1, text: 'Zero' },
                        { id: 2, text: 'One' },
                        { id: 3, text: 'Two' },
                      ],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const out = await client.translateBatch(
      [
        { id: 251, text: 'Zéro' },
        { id: 10, text: 'Un' },
        { id: 42, text: 'Deux' },
      ],
      'Title'
    );
    assert.deepEqual(JSON.parse(JSON.stringify(sentWireIds)), [0, 1, 2]);
    assert.equal(out.get(251), 'Zero');
    assert.equal(out.get(10), 'One');
    assert.equal(out.get(42), 'Two');
  });

  it('surfaces real non-quota API error (404) instead of fake quota message', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), modelPreset: 'balanced' });
    const quotaStore = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    setRequestHandler((opts) => {
      opts.onload({
        status: 404,
        responseText: JSON.stringify({
          error: { message: 'models/gemini-3.5-flash-lite is not found for API version v1beta' },
        }),
      });
      return { abort() {} };
    });

    await assert.rejects(
      () => client.translateBatch([{ id: 1, text: '你好' }], 'Title'),
      (err) => {
        assert.match(err.message, /404.*not found/i);
        assert.doesNotMatch(err.message, /All API keys and fallback models have reached their quota/i);
        return true;
      }
    );
  });

  it('classifies 429 RPM vs RPD via QuotaFailure details and retries RPM', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const rpmErr = {
      error: {
        message: 'Quota exceeded for quota metric',
        details: [
          {
            violations: [
              {
                quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests',
                quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier',
              },
            ],
          },
        ],
      },
    };
    assert.equal(api.classify429Error(rpmErr, rpmErr.error.message), 'RPM');

    const rpdErr = {
      error: {
        message: 'Quota exceeded for quota metric',
        details: [
          {
            violations: [
              {
                quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests',
                quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier',
              },
            ],
          },
        ],
      },
    };
    assert.equal(api.classify429Error(rpdErr, rpdErr.error.message), 'RPD');

    const cfgStore = new api.ConfigStore();
    const keys = api.parseApiKeys('K1: key1');
    cfgStore.save({ apiKeys: keys, modelPreset: 'balanced' });
    const quotaStore = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    let attempt = 0;
    setRequestHandler((opts) => {
      attempt += 1;
      if (attempt === 1) {
        opts.onload({
          status: 429,
          responseHeaders: 'retry-after: 1',
          responseText: JSON.stringify({
            error: {
              message: 'Rate limit exceeded',
              details: [
                { retryDelay: '1s' },
                { violations: [{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] },
              ],
            },
          }),
        });
        return { abort() {} };
      }
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: { parts: [{ text: JSON.stringify({ translations: [{ id: 0, text: 'Hello' }] }) }] },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const out = await client.translateBatch([{ id: 1, text: '你好' }], 'Title');
    assert.equal(attempt, 2);
    assert.equal(out.get(1), 'Hello');
    assert.equal(quotaStore.getStat(keys[0].id, 'gemini-3.5-flash-lite').rpdExhaustedDate, null);
  });

  it('sends BLOCK_NONE safetySettings and splits safety-blocked batches cleanly', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    const keys = api.parseApiKeys('K1: key1');
    cfgStore.save({ apiKeys: keys, modelPreset: 'balanced' });
    const quotaStore = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    setRequestHandler((opts) => {
      const body = JSON.parse(opts.data);
      assert.ok(Array.isArray(body.safetySettings));
      assert.equal(body.safetySettings[0].threshold, 'BLOCK_NONE');

      const items = JSON.parse(body.contents[0].parts[0].text).items;
      if (items.some((it) => it.text === 'BAD_NOVEL_LINE')) {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            promptFeedback: { blockReason: 'PROHIBITED_CONTENT' },
          }),
        });
        return { abort() {} };
      }
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      translations: items.map((it) => ({ id: it.id, text: `EN:${it.text}` })),
                    }),
                  },
                ],
              },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const out = await client.translateBatch(
      [
        { id: 1, text: '第一行' },
        { id: 2, text: 'BAD_NOVEL_LINE' },
        { id: 3, text: '第三行' },
      ],
      'Novel'
    );
    assert.equal(out.get(1), 'EN:第一行');
    assert.equal(out.has(2), false);
    assert.equal(out.get(3), 'EN:第三行');
    const st = quotaStore.getStat(keys[0].id, 'gemini-3.5-flash-lite');
    assert.equal(st.invalid, false);
    assert.equal(st.rpdExhaustedDate, null);
  });
});

// ============================================================================
// 3. LANGUAGE DETECTION
// ============================================================================
describe('Language detection heuristic', () => {
  it('skips English, URLs, numbers while keeping foreign scripts and Latin languages', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    assert.equal(api.shouldSkipText('   123.45 %  ', 'English', 'ja', true), true);
    assert.equal(api.shouldSkipText('https://example.com/abc', 'English', 'ja', true), true);
    assert.equal(
      api.shouldSkipText('This is a complete English sentence about settings.', 'English', 'en', true),
      true
    );
    assert.equal(api.shouldSkipText('Home', 'English', '', true), true);
    assert.equal(api.shouldSkipText('こんにちは世界', 'English', 'ja', true), false);
    assert.equal(api.shouldSkipText('यह एक परीक्षण है', 'English', 'hi', true), false);
    assert.equal(api.shouldSkipText('مرحبا بالعالم', 'English', 'ar', true), false);
    assert.equal(api.shouldSkipText('Привет мир', 'English', 'ru', true), false);
    assert.equal(api.shouldSkipText('Esta es una página de prueba para todos.', 'English', 'es', true), false);
    assert.equal(api.shouldSkipText('Bonjour tout le monde, comment ça va ?', 'English', 'fr', true), false);
    assert.equal(api.shouldSkipText('Das ist eine gute Seite für alle.', 'English', 'de', true), false);
    assert.equal(api.shouldSkipText('Ini adalah halaman untuk semua orang.', 'English', 'id', true), false);
    assert.equal(api.shouldSkipText('Home', 'English', 'fr', true), false);
    assert.equal(
      api.shouldSkipText('You can read more about this in the settings page.', 'English', 'fr', true),
      true
    );
  });
});

// ============================================================================
// 4. REAL JSDOM DOM TRANSLATION, CSS VISIBILITY, SHADOW DOM UI & BOOTSTRAP
// ============================================================================
describe('Real jsdom DOM translation, CSS visibility, Shadow DOM UI & bootstrap', () => {
  it('serializes inline blocks, reorders preserving DOM element references, restores snapshots, and supports bilingual & opaque fallbacks', (t) => {
    const { api, dom, document } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p id="target">Click <a href="/go" class="cta"><b>here</b></a> for <code>x()</code> &lt;more&gt;</p></body></html>'
    );
    t.after(() => dom.window.close());

    const p = document.getElementById('target');
    const a = p.querySelector('a');
    const codeEl = p.querySelector('code');

    const unit = api.serializeInlineBlock(p);
    assert.ok(unit);
    assert.equal(unit.serialized, 'Click <0><1>here</1></0> for <2/> &lt;more&gt;');

    const snapshots = new WeakMap();
    const res = api.applyInlineBlockTranslation(
      unit,
      'Para <2/> &lt;más&gt; haz clic <0><1>aquí</1></0>',
      'replace',
      document,
      snapshots
    );
    assert.equal(res.ok, true);
    assert.equal(res.fallback, false);
    assert.equal(p.contains(a), true, 'Original <a> element instance must remain in DOM');
    assert.equal(a.getAttribute('href'), '/go');
    assert.equal(p.contains(codeEl), true);
    assert.equal(p.textContent, 'Para x() <más> haz clic aquí');

    api.restoreElementSnapshot(p, snapshots.get(p));
    assert.equal(p.textContent, 'Click here for x() <more>');

    const biRes = api.applyInlineBlockTranslation(
      unit,
      'Para <2/> &lt;más&gt; haz clic <0><1>aquí</1></0>',
      'bilingual',
      document,
      snapshots
    );
    assert.equal(biRes.ok, true);
    const biSpan = p.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(biSpan);
    assert.equal(a.textContent, 'here');

    // Malformed tag / missing opaque tag must safely reject without mutating
    const childCountBefore = p.childNodes.length;
    const badRes = api.applyInlineBlockTranslation(
      unit,
      'Broken <0>tag without opaque and <99>unknown</99>',
      'replace',
      document,
      snapshots
    );
    assert.equal(badRes.ok, false);
    assert.equal(badRes.fallback, true);
    assert.equal(p.childNodes.length, childCountBefore);

    // Empty paired opaque tag <2></2> must be accepted equivalently to <2/>
    const parsedEmptyOpaque = api.parsePlaceholderTokens(
      'See <0><1>link</1></0> <2></2>',
      unit.nodeMap
    );
    assert.ok(Array.isArray(parsedEmptyOpaque));

    const rejectedNonEmptyOpaque = api.parsePlaceholderTokens(
      'See <0><1>link</1></0> <2>oops</2>',
      unit.nodeMap
    );
    assert.equal(rejectedNonEmptyOpaque, null);
  });

  it('respects batchMaxChars and batchMaxItems in buildBatches', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const units = [
      { id: 1, text: 'a'.repeat(40) },
      { id: 2, text: 'b'.repeat(40) },
      { id: 3, text: 'c'.repeat(40) },
      { id: 4, text: 'd'.repeat(10) },
      { id: 5, text: 'e'.repeat(10) },
    ];
    const byChars = api.buildBatches(units, 85, 10);
    assert.equal(byChars.length, 2);
    assert.deepEqual(
      JSON.parse(JSON.stringify(byChars.map((b) => b.map((u) => u.id)))),
      [[1, 2], [3, 4, 5]]
    );

    const byItems = api.buildBatches(units, 10000, 2);
    assert.equal(byItems.length, 3);
    assert.deepEqual(
      JSON.parse(JSON.stringify(byItems.map((b) => b.length))),
      [2, 2, 1]
    );
  });

  it('skips hidden elements via real CSS rules, inline display:none, hidden attr, and visibility:hidden', (t) => {
    const { api, dom, document } = loadUserscriptInJsdom(`
      <!doctype html>
      <html>
        <head><style>.css-hidden { display: none; }</style></head>
        <body>
          <div class="css-hidden"><p>Menu CSS caché</p></div>
          <div style="display: none"><p>Menu inline caché</p></div>
          <p hidden>Texte caché</p>
          <p style="visibility: hidden">Invisible</p>
          <p>Visible texte</p>
        </body>
      </html>
    `);
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1') });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    const translator = new api.DomTranslator(cfgStore, cache, client);

    translator._scanRoot(document.body);
    assert.equal(translator.pendingQueue.length, 1);
    assert.equal(translator.pendingQueue[0].text, 'Visible texte');
  });

  it('discovers text & attributes cleanly when translateAttributes=true', (t) => {
    const { api, dom, document } = loadUserscriptInJsdom(
      '<!doctype html><html><body><section><p>Bonjour tout le monde</p><input placeholder="Rechercher ici"></section></body></html>'
    );
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('K1: key1'),
      translateAttributes: true,
      skipSameLang: true,
    });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    const translator = new api.DomTranslator(cfgStore, cache, client);

    translator._scanRoot(document.body);
    assert.equal(translator.pendingQueue.length, 2);
    assert.equal(translator.pendingQueue[0].kind, 'text');
    assert.equal(translator.pendingQueue[0].text, 'Bonjour tout le monde');
    assert.equal(translator.pendingQueue[1].kind, 'attr');
    assert.equal(translator.pendingQueue[1].attr, 'placeholder');
    assert.equal(translator.pendingQueue[1].text, 'Rechercher ici');
  });

  it('deduplicates 60 repeating DOM nodes + title into 1 single API call', async (t) => {
    const phrases = ['Répondre', 'Partager', 'Lire la suite', 'Paramètres', 'Accueil', 'Connexion'];
    const pHtml = Array.from({ length: 60 }, (_, i) => `<p>${phrases[i % phrases.length]}</p>`).join('');
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      `<!doctype html><html><head><title>Page de test</title></head><body>${pHtml}</body></html>`
    );
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), enableCache: false });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    let doneResolve;
    const donePromise = new Promise((r) => {
      doneResolve = r;
    });
    let toastMsg = '';
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        if (st === 'translated') doneResolve();
      },
      onToast: (msg) => {
        toastMsg = msg;
      },
    });

    let apiCallCount = 0;
    let sentItemCount = 0;
    setRequestHandler((opts) => {
      apiCallCount += 1;
      const reqBody = JSON.parse(opts.data);
      const items = JSON.parse(reqBody.contents[0].parts[0].text).items;
      sentItemCount = items.length;
      const translations = items.map((it) => ({ id: it.id, text: `EN:${it.text}` }));
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            { finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } },
          ],
        }),
      });
      return { abort() {} };
    });

    translator.start();
    await donePromise;

    assert.equal(apiCallCount, 1);
    assert.equal(sentItemCount, 7);
    assert.equal(document.title, 'EN:Page de test');
    assert.equal(translator.pageApiCalls, 1);
    assert.match(toastMsg, /1 API call/);
    const allPs = Array.from(document.querySelectorAll('p'));
    assert.equal(allPs.length, 60);
    allPs.forEach((p, idx) => {
      assert.equal(p.textContent, `EN:${phrases[idx % phrases.length]}`);
    });
  });

  it('preserves error toast on failure, resets state to idle, and succeeds on retry', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><head><title>Test Page</title></head><body><p id="msg">Bonjour</p></body></html>'
    );
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), enableCache: false });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    const states = [];
    const toasts = [];
    let resolveIdle;
    const idlePromise = new Promise((r) => {
      resolveIdle = r;
    });

    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        states.push(st);
        if (states.length >= 2 && st === 'idle') resolveIdle();
      },
      onToast: (msg, kind) => {
        toasts.push({ msg, kind });
      },
    });

    setRequestHandler((opts) => {
      opts.onload({
        status: 500,
        responseText: JSON.stringify({ error: { message: 'Internal server error' } }),
      });
      return { abort() {} };
    });

    translator.start();
    await idlePromise;

    const msgEl = document.getElementById('msg');
    assert.equal(translator.state, 'idle');
    assert.equal(msgEl.textContent, 'Bonjour');
    assert.equal(toasts.length, 1);
    assert.equal(toasts[0].kind, 'error');
    assert.doesNotMatch(toasts[0].msg, /Translated in/);

    quotaStore.resetAll();
    let resolveTranslated;
    const translatedPromise = new Promise((r) => {
      resolveTranslated = r;
    });
    translator.hooks.onStateChange = (st) => {
      if (st === 'translated') resolveTranslated();
    };
    setRequestHandler((opts) => {
      const reqBody = JSON.parse(opts.data);
      const items = JSON.parse(reqBody.contents[0].parts[0].text).items;
      const translations = items.map((it) => ({
        id: it.id,
        text: it.text === 'Bonjour' ? 'Hello' : `EN:${it.text}`,
      }));
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            { finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } },
          ],
        }),
      });
      return { abort() {} };
    });

    translator.start();
    await translatedPromise;
    assert.equal(msgEl.textContent, 'Hello');
  });

  it('mounts docked edge-tab pill, expands on tap/hover, auto-tucks, fades on scroll, and drags cleanly', (t) => {
    const { api, dom, window, document } = loadUserscriptInJsdom();

    const cfgStore = new api.ConfigStore();
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    let toggleCount = 0;
    const fakeTranslator = {
      state: 'idle',
      toggle: () => {
        toggleCount += 1;
      },
      retranslate: () => {},
    };

    const ui = new api.TranslatorUI(cfgStore, quotaStore, cache, client, fakeTranslator);
    ui.mount();
    t.after(() => {
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    const captureCalls = [];
    const activeCaptures = new Set();
    ui.pill.getBoundingClientRect = () => ({ top: 200, bottom: 240, left: 320, right: 400, width: 80, height: 40 });
    ui.pill.setPointerCapture = (id) => {
      captureCalls.push(id);
      activeCaptures.add(id);
    };
    ui.pill.hasPointerCapture = (id) => activeCaptures.has(id);
    ui.pill.releasePointerCapture = (id) => activeCaptures.delete(id);

    const makePointerEvent = (type, props) => {
      const ev = new window.Event(type, { bubbles: true, cancelable: true });
      Object.assign(ev, props);
      return ev;
    };

    // 0) Starts docked flush to right edge
    assert.equal(ui.isExpanded, false);
    assert.equal(ui.pill.classList.contains('docked'), true);
    assert.equal(ui.pill.style.right, '0px');

    // Scroll event while docked adds .scrolling fade class
    window.dispatchEvent(new window.Event('scroll'));
    assert.equal(ui.pill.classList.contains('scrolling'), true);

    // 1) First touch tap expands pill without toggling translation
    ui.pillActionBtn.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch', button: 0, pointerId: 1, clientX: 390, clientY: 220 })
    );
    ui.pillActionBtn.dispatchEvent(
      makePointerEvent('pointerup', { pointerType: 'touch', button: 0, pointerId: 1, clientX: 391, clientY: 221 })
    );
    assert.equal(captureCalls.length, 0);

    ui.pillActionBtn.click();
    assert.equal(ui.isExpanded, true);
    assert.equal(ui.pill.classList.contains('expanded'), true);
    assert.equal(ui.pill.classList.contains('scrolling'), false);
    assert.equal(ui.pill.style.right, '10px');
    assert.equal(toggleCount, 0);

    // 2) Second tap on expanded pill triggers translator.toggle()
    ui.pillActionBtn.click();
    assert.equal(toggleCount, 1);

    // 3) Tapping outside on document body tucks pill back immediately
    document.body.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch', button: 0, pointerId: 3, clientX: 50, clientY: 50 })
    );
    assert.equal(ui.isExpanded, false);
    assert.equal(ui.pill.classList.contains('docked'), true);
    assert.equal(ui.pill.style.right, '0px');

    // 4) Desktop mouse hover expands pill immediately so 1 click triggers toggle()
    ui.pill.dispatchEvent(makePointerEvent('pointerenter', { pointerType: 'mouse' }));
    assert.equal(ui.isExpanded, true);
    ui.pillActionBtn.click();
    assert.equal(toggleCount, 2);

    // 5) Clicking gear opens drawer and tucks pill back
    ui.pillGearBtn.click();
    assert.equal(ui.backdrop.classList.contains('open'), true);
    assert.equal(ui.isExpanded, false);
    ui.closeDrawer();
    assert.equal(ui.backdrop.classList.contains('open'), false);

    // 6) Drag (>= 8px): captures pointer on move, moves to left edge, suppresses trailing click
    ui.pillActionBtn.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch', button: 0, pointerId: 2, clientX: 350, clientY: 220 })
    );
    ui.pill.dispatchEvent(
      makePointerEvent('pointermove', { pointerType: 'touch', pointerId: 2, clientX: 30, clientY: 160 })
    );
    assert.deepEqual(captureCalls, [2]);
    ui.pill.dispatchEvent(
      makePointerEvent('pointerup', { pointerType: 'touch', pointerId: 2, clientX: 30, clientY: 160 })
    );
    ui.pillActionBtn.click();
    assert.equal(toggleCount, 2);
  });

  it('runs full bootstrap() mounting #gpt-root-host open Shadow DOM UI on documentElement', async (t) => {
    const commands = [];
    const { dom, document } = loadUserscriptInJsdom(
      '<!doctype html><html><head><title>Bootstrap</title></head><body><p>Bonjour</p></body></html>',
      {
        runBootstrap: true,
        onRegisterMenu: (label) => commands.push(label),
      }
    );
    t.after(() => {
      document.body.dispatchEvent(new dom.window.Event('pointerdown', { bubbles: true }));
      dom.window.close();
    });

    if (document.readyState === 'loading') {
      await new Promise((resolve) => {
        document.addEventListener('DOMContentLoaded', () => setTimeout(resolve, 0), { once: true });
      });
    }

    const host = document.getElementById('gpt-root-host');
    assert.ok(host, '#gpt-root-host should be mounted');
    assert.ok(host.shadowRoot, 'Open shadowRoot should exist');
    const pill = host.shadowRoot.querySelector('.gpt-pill');
    assert.ok(pill);
    assert.equal(pill.classList.contains('docked'), true);
    assert.ok(host.shadowRoot.querySelector('.gpt-drawer'));
    assert.equal(commands.length, 3);

    // First tap expands pill, then clicking gear opens drawer
    host.shadowRoot.querySelector('.gpt-pill-btn').click();
    assert.equal(pill.classList.contains('expanded'), true);
    host.shadowRoot.querySelector('.gpt-pill-gear').click();
    assert.equal(host.shadowRoot.querySelector('.gpt-backdrop').classList.contains('open'), true);
  });

  it('renders nested Liquid Glass UI, prismatic rims, sliding indicators, hero card, switches, and swipe dismiss', async (t) => {
    const { UI_CSS } = await import('./src/ui/styles/index.js');
    assert.match(UI_CSS, /backdrop-filter:/);
    assert.match(UI_CSS, /@media\s*\(prefers-color-scheme:\s*light\)/);
    assert.match(UI_CSS, /mask-composite:\s*exclude/);
    assert.equal(UI_CSS.includes('data:image/svg+xml'), false);

    const { api, dom, window, document } = loadUserscriptInJsdom();
    const cfgStore = new api.ConfigStore();
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    const fakeTranslator = { state: 'idle', toggle: () => {}, retranslate: () => {} };

    const ui = new api.TranslatorUI(cfgStore, quotaStore, cache, client, fakeTranslator);
    ui.mount();
    t.after(() => {
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    const sr = ui.shadow;
    assert.ok(sr.querySelector('.gpt-pill-glyph svg'), 'Pill glyph should render inline SVG');
    assert.ok(sr.querySelector('.gpt-pill-gear svg'), 'Gear button should render inline SVG');
    assert.ok(sr.querySelector('.gpt-close svg'), 'Close button should render inline SVG');
    assert.ok(sr.querySelector('.gpt-brand-badge svg'), 'Brand badge should render inline SVG');
    assert.equal(sr.querySelector('.gpt-pill-gear').textContent, '');
    assert.equal(sr.querySelector('.gpt-close').textContent, '');

    // No cursor glint, hero action card & grouped glass sections exist
    assert.equal(UI_CSS.includes('--glint-x'), false);
    assert.equal(sr.querySelector('.gpt-ambient'), null);
    assert.ok(sr.querySelector('.gpt-hero-card'), 'Hero card should render');
    assert.equal(sr.querySelector('.gpt-hero-title').textContent, 'Ready to translate');
    assert.match(sr.querySelector('.gpt-hero-sub').textContent, /→ English/);
    assert.ok(sr.querySelectorAll('.gpt-group-card').length >= 3, 'Grouped glass cards should render');

    // Progress bar updates determinately & indeterminately
    ui.updateProgress({ completed: 1, total: 4, state: 'translating' });
    const progressFill = sr.querySelector('.gpt-pill-progress-fill');
    assert.equal(progressFill.style.width, '25%');
    assert.equal(progressFill.classList.contains('indeterminate'), false);

    ui.updateProgress({ completed: 0, total: 0, state: 'translating' });
    assert.equal(progressFill.classList.contains('indeterminate'), true);

    ui.updateProgress({ completed: 4, total: 4, state: 'translated' });
    assert.equal(progressFill.style.width, '0%');
    assert.equal(progressFill.classList.contains('indeterminate'), false);

    // Sliding tab indicator updates --tab-index on switchTab()
    const tabsEl = sr.querySelector('.gpt-tabs');
    assert.ok(sr.querySelector('.gpt-tab-indicator'), 'Tab indicator should exist');
    assert.equal(tabsEl.style.getPropertyValue('--tab-index'), '0');

    // Sliding segmented control updates --seg-index when clicked
    const firstSeg = sr.querySelector('.gpt-seg');
    assert.ok(firstSeg.querySelector('.gpt-seg-indicator'), 'Segmented indicator should exist');
    assert.equal(firstSeg.style.getPropertyValue('--seg-index'), '0');
    firstSeg.querySelectorAll('.gpt-seg-btn')[1].click();
    assert.equal(firstSeg.style.getPropertyValue('--seg-index'), '1');

    // Status chip reflects keys & clicking switches to Keys tab with quota progress bars
    ui.openDrawer();
    const statusChip = sr.querySelector('.gpt-status-chip');
    assert.equal(statusChip.textContent, 'No API key · Tap to add');
    assert.equal(statusChip.classList.contains('warn'), true);

    cfgStore.save({ apiKeys: api.parseApiKeys('Main: AIzaLiquidGlass123') });
    ui._renderSettingsState();
    assert.equal(statusChip.textContent, '1 key · Balanced');
    assert.equal(statusChip.classList.contains('warn'), false);

    statusChip.click();
    assert.equal(ui.activeTab, 'keys');
    assert.equal(tabsEl.style.getPropertyValue('--tab-index'), '1');
    assert.ok(sr.querySelector('.gpt-quota-bar'), 'Quota progress bar should render');
    assert.ok(sr.querySelector('.gpt-quota-fill'), 'Quota progress fill should render');

    // Switch to Advanced tab -> index 2 & custom Liquid Glass switches work
    ui.switchTab('advanced');
    assert.equal(tabsEl.style.getPropertyValue('--tab-index'), '2');
    const switchTracks = sr.querySelectorAll('.gpt-switch .gpt-toggle-track');
    assert.ok(switchTracks.length >= 4, 'Custom switch tracks should render');
    ui.uiAutoHostChk.checked = true;
    ui.uiAutoHostChk.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.equal(cfgStore.get().autoTranslateHosts.includes('example.com'), true);

    // Escape closes open drawer
    assert.equal(ui.backdrop.classList.contains('open'), true);
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(ui.backdrop.classList.contains('open'), false);

    // Swipe-down >= 72px on grabber closes open drawer
    const makePointerEvent = (type, props) => {
      const ev = new window.Event(type, { bubbles: true, cancelable: true });
      Object.assign(ev, props);
      return ev;
    };
    ui.openDrawer();
    assert.equal(ui.backdrop.classList.contains('open'), true);
    const grabberWrap = sr.querySelector('.gpt-grabber-wrap');
    grabberWrap.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch', button: 0, pointerId: 9, clientY: 100 })
    );
    ui.drawer.dispatchEvent(
      makePointerEvent('pointermove', { pointerType: 'touch', pointerId: 9, clientY: 190 })
    );
    ui.drawer.dispatchEvent(
      makePointerEvent('pointerup', { pointerType: 'touch', pointerId: 9, clientY: 190 })
    );
    assert.equal(ui.backdrop.classList.contains('open'), false);
  });

  it('hardens DIV qualification, computed block rejection, ruby/font inline tags, <br> segmentation, crossed/split tags, in-place text preservation, lang-detect, and cache safety', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(`
      <!doctype html>
      <html>
        <head><title>Hardening</title></head>
        <body>
          <div id="div-sentence"><span>彼は</span><a href="/tokyo">東京</a><span>に行きました</span></div>
          <div id="nav-blocks"><a style="display:block" href="/1">ホームへ</a><a style="display:block" href="/2">設定へ</a></div>
          <p id="ruby-p">彼は<ruby>東京<rt>とうきょう</rt></ruby>と<font color="red">京都</font>へ行った</p>
          <div id="chapter">第一行<br><br>第二行 <b>太字</b><br><br>第三行</div>
          <p id="inplace-p">Bonjour <a href="/x" id="orig-link">le monde</a> ici</p>
        </body>
      </html>
    `);
    t.after(() => dom.window.close());

    // 1. DIV without direct text node qualifies when >= 2 inline text nodes, while display:block children do not merge
    const divSentence = document.getElementById('div-sentence');
    const divUnit = api.serializeInlineBlock(divSentence);
    assert.ok(divUnit, 'Inline-wrapped DIV sentence should serialize as 1 block');
    assert.equal(divUnit.serialized, '<0>彼は</0><1>東京</1><2>に行きました</2>');

    const navBlocks = document.getElementById('nav-blocks');
    assert.equal(api.serializeInlineBlock(navBlocks), null, 'Computed block-display children must not merge');

    // 2. Ruby + <rt> opaque + <font> inline
    const rubyP = document.getElementById('ruby-p');
    const rubyUnit = api.serializeInlineBlock(rubyP);
    assert.ok(rubyUnit);
    assert.equal(rubyUnit.serialized, '彼は<0>東京<1/></0>と<2>京都</2>へ行った');

    // 3. Multi-<br> container segments cleanly & round-trips bilingual + replace + showOriginal/showTranslated
    const chapterEl = document.getElementById('chapter');
    assert.equal(api.serializeInlineBlock(chapterEl), null, 'Multi-<br> container defers to serializeBrSegments');
    const segs = api.serializeBrSegments(chapterEl);
    assert.equal(segs.length, 1);
    assert.equal(segs[0].serialized, '第二行 <0>太字</0>');

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), enableCache: true, displayMode: 'bilingual' });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    let doneResolve;
    const donePromise = new Promise((r) => {
      doneResolve = r;
    });
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        if (st === 'translated') doneResolve();
      },
    });

    setRequestHandler((opts) => {
      const items = JSON.parse(JSON.parse(opts.data).contents[0].parts[0].text).items;
      const translations = items.map((it) => {
        // Inject space inside tag (<1 />) and duplicate/split inline tag <0> to exercise hardening
        if (it.text.includes('<1/>')) {
          return { id: it.id, text: 'He went to <0>Tokyo<1 /></0> and <2>Kyoto</2>' };
        }
        return { id: it.id, text: `EN:${it.text}` };
      });
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } }],
        }),
      });
      return { abort() {} };
    });

    translator.start();
    await donePromise;

    // Ruby block preserved <rt> furigana untouched and inserted bilingual span
    assert.ok(rubyP.querySelector('rt').textContent === 'とうきょう');
    assert.ok(rubyP.querySelector('[data-gpt-bilingual="1"]').textContent.includes('Kyoto'));

    // Chapter <br> segment bilingual span placed directly before following <br>, not at end of #chapter
    const segSpan = chapterEl.querySelector('[data-gpt-bilingual="1"][data-gpt-bilingual-seg="0"]');
    assert.ok(segSpan);
    assert.equal(segSpan.nextSibling.tagName, 'BR');

    // Original plain text lines keep original text & get bilingual sibling spans cleanly
    assert.equal(chapterEl.firstChild.nodeValue, '第一行');
    assert.equal(chapterEl.firstChild.nextSibling.getAttribute('data-gpt-bilingual'), '1');
    assert.equal(chapterEl.firstChild.nextSibling.textContent, 'EN:第一行');

    // showOriginal() removes all bilingual spans (block + text) & restores plain text, showTranslated() restores both
    translator.showOriginal();
    assert.equal(chapterEl.querySelector('[data-gpt-bilingual="1"]'), null);
    assert.equal(chapterEl.firstChild.nodeValue, '第一行');
    translator.showTranslated();
    assert.ok(chapterEl.querySelector('[data-gpt-bilingual="1"][data-gpt-bilingual-seg="0"]'));
    assert.equal(chapterEl.firstChild.nextSibling.getAttribute('data-gpt-bilingual'), '1');

    // 4. Forgiving parsePlaceholderTokens (<2 />, crossed tags, unclosed inline tag) & strict opaque rejection
    translator.showOriginal();
    const inplaceP = document.getElementById('inplace-p');
    const inplaceUnit = api.serializeInlineBlock(inplaceP);
    const origLink = document.getElementById('orig-link');
    const origFirstTextNode = inplaceP.firstChild;

    // 5. Unchanged structure applies in-place without replacing Text node instances
    const inPlaceRes = api.applyInlineBlockTranslation(
      inplaceUnit,
      'Hello <0>world</0> here',
      'replace',
      document,
      new WeakMap()
    );
    assert.equal(inPlaceRes.ok, true);
    assert.equal(inplaceP.firstChild, origFirstTextNode, 'Text node instance should be reused in-place');
    assert.equal(inplaceP.textContent, 'Hello world here');

    // 6. Split/duplicate inline tags preserve both halves cleanly
    const splitSnapshots = new WeakMap();
    const splitRes = api.applyInlineBlockTranslation(
      inplaceUnit,
      '<0>Hello</0> everyone <0>here</0>',
      'replace',
      document,
      splitSnapshots
    );
    assert.equal(splitRes.ok, true);
    assert.equal(inplaceP.contains(origLink), true);
    assert.equal(inplaceP.textContent, 'Hello everyone here');
    api.restoreElementSnapshot(inplaceP, splitSnapshots.get(inplaceP));
    assert.equal(inplaceP.textContent, 'Hello world here');

    // Crossed inline tags & unclosed inline tags auto-repair on a 2-inline block
    const crossNodeMap = new Map([
      [0, { type: 'inline', node: origLink }],
      [1, { type: 'inline', node: document.createElement('b') }],
    ]);
    const crossed = api.parsePlaceholderTokens('<0>a <1>b</0> c</1>', crossNodeMap);
    assert.ok(Array.isArray(crossed));
    const unclosed = api.parsePlaceholderTokens('Hi <0>there', crossNodeMap);
    assert.ok(Array.isArray(unclosed));

    // Opaque tag cannot be auto-closed if non-empty/missing
    const badOpaque = api.parsePlaceholderTokens('He went <0>Tokyo</0> <2>Kyoto</2>', rubyUnit.nodeMap);
    assert.equal(badOpaque, null);

    // 7. Ambiguous Spanish/Portuguese phrases must not be skipped as English
    assert.equal(api.shouldSkipText('No me gusta nada', 'English', '', true), false);
    assert.equal(api.shouldSkipText('Do que a gente', 'English', '', true), false);

    // 8. Malformed block response via _dispatchBatch does not poison cache
    cfgStore.save({ style: 'concise', enableCache: true });
    cache.clear();
    setRequestHandler((opts) => {
      const items = JSON.parse(JSON.parse(opts.data).contents[0].parts[0].text).items;
      const translations = items.map((it) => ({ id: it.id, text: 'Broken <99/>' }));
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } }],
        }),
      });
      return { abort() {} };
    });
    const badTranslator = new api.DomTranslator(cfgStore, cache, client);
    badTranslator.state = 'translating';
    const dummyBlock = {
      id: 99,
      kind: 'block',
      element: rubyP,
      blockUnit: rubyUnit,
      text: rubyUnit.serialized,
      key: 'bad_cache_test',
    };
    await badTranslator._dispatchBatch([{ id: 99, text: rubyUnit.serialized, units: [dummyBlock] }]);
    assert.equal(cache.get('English', 'concise', rubyUnit.serialized), null);
  });

  it('excludes lowercase math/svg & KaTeX/MathJax/code trees, isolates flex/grid rows, and hardens cross-device mounting', async (t) => {
    const { UI_CSS } = await import('./src/ui/styles/index.js');
    assert.match(UI_CSS, /--gpt-css-ready:\s*1/);
    assert.match(UI_CSS, /100dvh/);

    const { api, dom, window, document } = loadUserscriptInJsdom(`
      <!doctype html>
      <html>
        <head><style>.flex-opt { display: flex; }</style></head>
        <body>
          <div class="pp-nav-dropdown">
            <a href="/a">模擬試験</a>
            <a href="/b">トピック別</a>
          </div>
          <ul>
            <li class="flex-opt"><span class="pp-opt-mark">A</span><span class="pp-opt-text">正しい出力は9です</span></li>
          </ul>
          <span class="katex"><span class="katex-mathml"><math><semantics><mrow><mi>x</mi><mo>≥</mo><mn>10</mn></mrow><annotation>(j=9!) \\wedge (i \\geq 10)</annotation></semantics></math></span></span>
          <mjx-container><math><mtext>合計</mtext></math></mjx-container>
          <pre><code class="hljs">int a = 6;</code></pre>
          <p id="prose">次の文は翻訳されるべきです</p>
        </body>
      </html>
    `);

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), targetLang: 'English', skipSameLang: true });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    const translator = new api.DomTranslator(cfgStore, cache, client);

    translator._scanRoot(document.body);
    const texts = translator.pendingQueue.map((u) => u.text);

    // 0 math / code / MathJax / KaTeX units extracted
    assert.equal(texts.some((x) => x.includes('wedge') || x.includes('合計') || x.includes('int a')), false);
    // Link dropdown & flex row must NOT merge into 1 block unit; child text translates individually
    assert.equal(texts.some((x) => x.includes('<0>A</0>')), false);
    assert.equal(texts.some((x) => x.includes('<0>模擬試験</0>')), false);
    assert.ok(texts.includes('模擬試験'));
    assert.ok(texts.includes('正しい出力は9です'));
    assert.ok(texts.includes('次の文は翻訳されるべきです'));

    // Cross-device host resilience, custom tag, and CSS sentinel fallback
    const ui = new api.TranslatorUI(cfgStore, quotaStore, cache, client, translator);
    // Simulate cross-realm adoptedStyleSheets silently failing to apply --gpt-css-ready
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    assert.equal(ui.host.tagName.toLowerCase(), 'gpt-translator-host');
    assert.ok(ui.shadow.querySelector('style[data-gpt-style="1"]'), 'Fallback style tag must ensure styles load');

    // Detach host -> ensureMounted restores it cleanly
    ui.host.remove();
    assert.equal(ui.host.isConnected, false);
    ui.ensureMounted();
    assert.equal(ui.host.isConnected, true);

    // Viewport vars sync on visualViewport/resize
    window.dispatchEvent(new window.Event('resize'));
    assert.ok(ui.host.style.getPropertyValue('--gpt-vvh'));
  });

  it('supports plain-text bilingual toggle, sandbox tap guard, and fetch() fallback on GM_xmlhttpRequest error', async (t) => {
    const { api, dom, window, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p id="plain">Bonjour monde</p><button id="btn">Envoyer</button></body></html>'
    );

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), displayMode: 'bilingual', enableCache: false });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    let translatedResolve;
    const translatedPromise = new Promise((r) => {
      translatedResolve = r;
    });
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        if (st === 'translated') translatedResolve();
      },
    });

    setRequestHandler((opts) => {
      const items = JSON.parse(JSON.parse(opts.data).contents[0].parts[0].text).items;
      const translations = items.map((it) => ({
        id: it.id,
        text: it.text === 'Bonjour monde' ? 'Hello world' : 'Submit',
      }));
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } }],
        }),
      });
      return { abort() {} };
    });

    translator.start();
    await translatedPromise;

    const p = document.getElementById('plain');
    const btn = document.getElementById('btn');
    assert.equal(p.firstChild.nodeValue, 'Bonjour monde');
    const pBi = p.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(pBi);
    assert.equal(pBi.textContent, 'Hello world');
    assert.match(pBi.getAttribute('style'), /display:block/);

    const btnBi = btn.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(btnBi);
    assert.equal(btnBi.textContent, 'Submit');
    assert.match(btnBi.getAttribute('style'), /display:inline-block/);

    // Toggle to replace mode via showOriginal -> showTranslated
    cfgStore.save({ displayMode: 'replace' });
    translator.showOriginal();
    assert.equal(p.querySelector('[data-gpt-bilingual="1"]'), null);
    translator.showTranslated();
    assert.equal(p.querySelector('[data-gpt-bilingual="1"]'), null);
    assert.equal(p.textContent, 'Hello world');
    assert.equal(btn.textContent, 'Submit');

    // Sandbox tap guard: pointerdown inside pill followed immediately by mismatched document pointerdown keeps pill expanded
    const ui = new api.TranslatorUI(cfgStore, quotaStore, cache, client, translator);
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    ui.expandPill(0);
    assert.equal(ui.isExpanded, true);
    const pdInside = new window.Event('pointerdown', { bubbles: true, cancelable: true });
    pdInside.pointerType = 'touch';
    pdInside.pointerId = 1;
    ui.pillGearBtn.dispatchEvent(pdInside);

    const pdProxy = new window.Event('pointerdown', { bubbles: false, cancelable: true });
    pdProxy.pointerType = 'touch';
    pdProxy.composedPath = () => [];
    document.dispatchEvent(pdProxy);
    assert.equal(ui.isExpanded, true, 'Sandbox proxy pointerdown within 150ms must not self-dock pill');

    // GM_xmlhttpRequest onerror automatically falls back to CORS fetch() for Gemini API URLs
    const { gmRequestPromise } = await import('./src/client/http.js');
    const prevGM = globalThis.GM_xmlhttpRequest;
    const prevFetch = globalThis.fetch;
    globalThis.GM_xmlhttpRequest = (opts) => {
      setTimeout(() => opts.onerror && opts.onerror({ error: 'MV3 worker asleep' }), 0);
      return { abort() {} };
    };
    let fetchCalled = 0;
    globalThis.fetch = async () => {
      fetchCalled += 1;
      return {
        status: 200,
        headers: { get: () => null },
        text: async () => '{"ok":true}',
      };
    };
    try {
      const fbRes = await gmRequestPromise({
        url: 'https://generativelanguage.googleapis.com/v1beta/models',
        method: 'GET',
        headers: {},
      });
      assert.equal(fetchCalled, 1);
      assert.equal(fbRes.status, 200);
      assert.equal(fbRes.responseText, '{"ok":true}');
    } finally {
      globalThis.GM_xmlhttpRequest = prevGM;
      globalThis.fetch = prevFetch;
    }
  });

  it('creates Flash-Lite Duo (3.5/3.1 alternating) with persistence & fallback, migrates legacy Gemma configs, and provides 1-tap model picker', async (t) => {
    const { api, dom, window, setRequestHandler } = loadUserscriptInJsdom();

    // 1. DEFAULT_KNOWN_MODELS includes 3.5 & 3.1 Flash-Lite (500 RPD each) and zero gemma models
    const knownById = new Map(api.DEFAULT_KNOWN_MODELS.map((m) => [m.id, m]));
    assert.equal(
      api.DEFAULT_KNOWN_MODELS.some((m) => m.id.startsWith('gemma-')),
      false
    );
    assert.deepEqual(
      { rpd: knownById.get('gemini-3.5-flash-lite').defaultRpd, think: knownById.get('gemini-3.5-flash-lite').thinkingLevel },
      { rpd: 500, think: 'MINIMAL' }
    );
    assert.deepEqual(
      { rpd: knownById.get('gemini-3.1-flash-lite').defaultRpd, think: knownById.get('gemini-3.1-flash-lite').thinkingLevel },
      { rpd: 500, think: 'MINIMAL' }
    );

    // 2. Legacy saved config with Gemma preset/models migrates to Flash-Lite Duo & strips gemma-* entries
    window.GM_setValue('gpt_config_v1', {
      configVersion: 3,
      apiKeys: [],
      modelPreset: 'gemma',
      selectedModel: 'gemma-4-31b-it',
      customModelChain: ['gemma-4-31b-it', 'gemini-3.8-flash'],
      knownModels: [
        { id: 'gemma-4-31b-it', name: 'Gemma 4 31B', defaultRpd: 14000, thinkingLevel: 'MINIMAL' },
        { id: 'gemini-3.5-flash-lite', name: 'Old Lite', defaultRpd: 500, thinkingLevel: 'MINIMAL' },
        { id: 'custom-experimental-model', name: 'Custom Exp', defaultRpd: 50, thinkingLevel: 'LOW' },
      ],
    });
    const cfgStore = new api.ConfigStore();
    assert.equal(cfgStore.get().modelPreset, 'lite');
    assert.equal(cfgStore.get().selectedModel, 'gemini-3.5-flash-lite');
    assert.deepEqual(Array.from(cfgStore.get().customModelChain), ['gemini-3.8-flash']);
    const mergedIds = cfgStore.get().knownModels.map((m) => m.id);
    assert.equal(mergedIds.some((id) => id.startsWith('gemma-')), false);
    assert.ok(mergedIds.includes('gemini-3.5-flash-lite'));
    assert.ok(mergedIds.includes('gemini-3.1-flash-lite'));
    assert.ok(mergedIds.includes('custom-experimental-model'));

    // 3. Flash-Lite Duo alternates 3.5 <-> 3.1 across requests, persists across QuotaStore reload, suppresses intra-tier switch toasts, and falls back to 3.1 on 429 RPD
    const keys = api.parseApiKeys('Main: AIzaLiteDuoTestKey1');
    cfgStore.save({ apiKeys: keys, modelPreset: 'lite' });
    let qs = new api.QuotaStore();
    let sched = new api.KeyModelScheduler(cfgStore, qs);
    let client = new api.GeminiClient(cfgStore, qs, sched);

    const usedModels = [];
    const switchEvents = [];
    let sentThinkingConfigs = [];
    setRequestHandler((opts) => {
      const m = opts.url.match(/\/models\/([^:]+):generateContent/);
      const modelId = decodeURIComponent(m[1]);
      usedModels.push(modelId);
      const reqBody = JSON.parse(opts.data);
      sentThinkingConfigs.push(reqBody.generationConfig.thinkingConfig || null);
      assert.equal(reqBody.generationConfig.responseMimeType, 'application/json');
      assert.equal(reqBody.generationConfig.maxOutputTokens, 60000);
      assert.equal('pageTitle' in JSON.parse(reqBody.contents[0].parts[0].text), false);
      assert.match(reqBody.systemInstruction.parts[0].text, /Page context title.*T/);
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: { parts: [{ text: JSON.stringify({ translations: [{ id: 0, text: `OK:${modelId}` }] }) }] },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    await client.translateBatch([{ id: 1, text: 'Uno' }], 'T', {
      onModelSwitch: (from, to) => switchEvents.push([from, to]),
    });
    await client.translateBatch([{ id: 2, text: 'Dos' }], 'T', {
      onModelSwitch: (from, to) => switchEvents.push([from, to]),
    });

    // Simulate reload with a fresh QuotaStore & Scheduler reading persisted state
    qs = new api.QuotaStore();
    sched = new api.KeyModelScheduler(cfgStore, qs);
    client = new api.GeminiClient(cfgStore, qs, sched);
    client.lastModelUsed = usedModels[usedModels.length - 1];
    client.lastTierIndex = 0;

    await client.translateBatch([{ id: 3, text: 'Tres' }], 'T', {
      onModelSwitch: (from, to) => switchEvents.push([from, to]),
    });

    assert.deepEqual(usedModels, [
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-3.5-flash-lite',
    ]);
    assert.deepEqual(
      sentThinkingConfigs.map((c) => c && c.thinkingLevel),
      ['MINIMAL', 'MINIMAL', 'MINIMAL']
    );
    assert.equal(switchEvents.length, 0, 'Alternating within Flash-Lite Duo must not emit fallback toast');

    // Exhaust 3.5 Flash-Lite with 429 RPD -> automatically continues on 3.1 Flash-Lite
    setRequestHandler((opts) => {
      const m = opts.url.match(/\/models\/([^:]+):generateContent/);
      const modelId = decodeURIComponent(m[1]);
      if (modelId === 'gemini-3.5-flash-lite') {
        opts.onload({
          status: 429,
          responseText: JSON.stringify({
            error: { message: 'Quota exceeded for quota metric GenerateRequestsPerDay' },
          }),
        });
        return { abort() {} };
      }
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: { parts: [{ text: JSON.stringify({ translations: [{ id: 0, text: `FB:${modelId}` }] }) }] },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const fbRes = await client.translateBatch([{ id: 4, text: 'Cuatro' }], 'T', {
      onModelSwitch: (from, to) => switchEvents.push([from, to]),
    });
    assert.equal(fbRes.get(4), 'FB:gemini-3.1-flash-lite');

    // 4. Custom chain with modelRotation: 'alternate' rotates evenly
    cfgStore.save({
      modelPreset: 'custom',
      modelRotation: 'alternate',
      customModelChain: ['gemini-3.8-flash', 'gemini-3.1-flash-lite'],
    });
    const customPicked = [];
    for (let i = 0; i < 3; i++) {
      const slot = sched.acquireSlot();
      customPicked.push(slot.modelId);
      sched.releaseSlot(slot.pairKey);
    }
    assert.deepEqual(customPicked, ['gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-3.8-flash']);

    // 5. fetchAvailableModels includes models/gemini-* and excludes models/gemma-*
    setRequestHandler((opts) => {
      assert.match(opts.url, /\/v1beta\/models/);
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          models: [
            {
              name: 'models/gemma-4-31b-it',
              displayName: 'Gemma 4 31B',
              supportedGenerationMethods: ['generateContent'],
            },
            {
              name: 'models/gemini-3.1-flash-lite',
              displayName: 'Gemini 3.1 Flash-Lite',
              supportedGenerationMethods: ['generateContent'],
            },
          ],
        }),
      });
      return { abort() {} };
    });
    const fetched = await client.fetchAvailableModels(keys[0].key);
    assert.equal(fetched.some((m) => m.id.startsWith('gemma-')), false);
    assert.ok(fetched.some((m) => m.id === 'gemini-3.1-flash-lite' && m.defaultRpd === 500 && m.thinkingLevel === 'MINIMAL'));

    // 6. Translate panel 1-tap chips (Lite Duo / 3.5 Lite / 3.1 Lite / Quality) & Model dropdown update preset, selectedModel, and status chip
    const fakeTranslator = { state: 'idle', toggle: () => {}, retranslate: () => {} };
    const ui = new api.TranslatorUI(cfgStore, qs, new api.TranslationCache(() => 100), client, fakeTranslator);
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    ui.openDrawer('translate');
    const sr = ui.shadow;
    const statusChip = sr.querySelector('.gpt-status-chip');

    // Click "Lite Duo" chip
    const liteDuoChip = Array.from(sr.querySelectorAll('.gpt-chip')).find((b) => b.textContent === 'Lite Duo');
    liteDuoChip.click();
    assert.equal(cfgStore.get().modelPreset, 'lite');
    assert.equal(statusChip.textContent, '1 key · Lite Duo');
    assert.equal(ui.uiModelSelect.value, 'preset:lite');

    // Click "3.1 Lite" chip
    const lite31Chip = Array.from(sr.querySelectorAll('.gpt-chip')).find((b) => b.textContent === '3.1 Lite');
    lite31Chip.click();
    assert.equal(cfgStore.get().modelPreset, 'single');
    assert.equal(cfgStore.get().selectedModel, 'gemini-3.1-flash-lite');
    assert.equal(statusChip.textContent, '1 key · Gemini 3.1 Flash-Lite');
    assert.equal(ui.uiModelSelect.value, 'model:gemini-3.1-flash-lite');

    // Change Model dropdown to Quality Cascade
    ui.uiModelSelect.value = 'preset:quality';
    ui.uiModelSelect.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.equal(cfgStore.get().modelPreset, 'quality');
    assert.equal(statusChip.textContent, '1 key · Quality');
  });

  it('prevents infinite hang via gmRequestPromise JS watchdog and handles 503 failover cleanly inside Flash-Lite Duo', async (t) => {
    const { gmRequestPromise } = await import('./src/client/http.js');
    const prevGM = globalThis.GM_xmlhttpRequest;
    const prevFetch = globalThis.fetch;

    let abortedMock = false;
    let fetchCalls = 0;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      return { status: 200, headers: { get: () => null }, text: async () => '{}' };
    };

    try {
      // 1. JS watchdog catches hung GM_xmlhttpRequest that never fires any callback
      globalThis.GM_xmlhttpRequest = () => ({
        abort() {
          abortedMock = true;
        },
      });
      await assert.rejects(
        () =>
          gmRequestPromise({
            url: 'https://generativelanguage.googleapis.com/v1beta/models',
            method: 'GET',
            headers: {},
            timeout: 20,
          }),
        (err) => err.isTimeout === true
      );
      assert.equal(abortedMock, true);
      assert.equal(fetchCalls, 0);

      // 2. ontimeout does NOT double-wait by calling fetch()
      globalThis.GM_xmlhttpRequest = (opts) => {
        setTimeout(() => opts.ontimeout && opts.ontimeout(), 0);
        return { abort() {} };
      };
      await assert.rejects(
        () =>
          gmRequestPromise({
            url: 'https://generativelanguage.googleapis.com/v1beta/models',
            method: 'POST',
            headers: {},
            timeout: 1000,
          }),
        (err) => err.isTimeout === true
      );
      assert.equal(fetchCalls, 0);
    } finally {
      globalThis.GM_xmlhttpRequest = prevGM;
      globalThis.fetch = prevFetch;
    }

    // 3. 503 busy on 3.5 Flash-Lite fails over immediately to 3.1 Flash-Lite with status notice
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    const keys = api.parseApiKeys('Main: AIzaFailoverKey1');
    cfgStore.save({ apiKeys: keys, modelPreset: 'lite' });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.GeminiClient(cfgStore, qs, sched);

    const statuses = [];
    const seen = [];
    setRequestHandler((opts) => {
      const m = opts.url.match(/\/models\/([^:]+):generateContent/);
      const modelId = decodeURIComponent(m[1]);
      seen.push(modelId);

      if (modelId === 'gemini-3.5-flash-lite') {
        assert.equal(opts.timeout, 25000);
        opts.onload({
          status: 503,
          responseText: JSON.stringify({ error: { message: 'High demand.' } }),
        });
        return { abort() {} };
      }
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: { parts: [{ text: JSON.stringify({ translations: [{ id: 0, text: 'Recovered' }] }) }] },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const out = await client.translateBatch([{ id: 1, text: 'Hola' }], 'Title', {
      onStatus: (msg) => statuses.push(msg),
    });
    assert.equal(out.get(1), 'Recovered');
    assert.deepEqual(seen, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
    assert.ok(statuses.some((s) => /gemini-3\.5-flash-lite busy/i.test(s)));
    assert.ok(qs.getStat(keys[0].id, 'gemini-3.5-flash-lite').rpmCooldownUntil > Date.now() + 20000);
  });

  it('adds 1-tap Flush Cache button in Translate tab and makes retranslate() bypass stale cache', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p id="msg">Bonjour tout le monde</p></body></html>'
    );

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('Main: AIzaFlushKey1'), enableCache: true, targetLang: 'English' });
    const qs = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.GeminiClient(cfgStore, qs, sched);

    // Pre-populate stale cached value
    cache.set('English', 'natural', 'Bonjour tout le monde', 'Stale Cached Value');
    assert.equal(cache.size(), 1);

    let apiCalls = 0;
    setRequestHandler((opts) => {
      apiCalls += 1;
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: { parts: [{ text: JSON.stringify({ translations: [{ id: 0, text: 'Fresh Hello Everyone' }] }) }] },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    let doneResolve;
    let donePromise = new Promise((r) => {
      doneResolve = r;
    });
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        if (st === 'translated') doneResolve();
      },
    });

    const ui = new api.TranslatorUI(cfgStore, qs, cache, client, translator);
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    // 1. Flush Cache button in Translate tab shows count & clears cache immediately
    ui.openDrawer('translate');
    assert.equal(ui.uiFlushCacheBtn.textContent, 'Flush Cache (1)');
    ui.uiFlushCacheBtn.click();
    assert.equal(cache.size(), 0);
    assert.equal(ui.uiFlushCacheBtn.textContent, 'Flush Cache');

    // 2. retranslate() bypasses cache even if a stale entry exists
    cache.set('English', 'natural', 'Bonjour tout le monde', 'Stale Second Entry');
    translator.state = 'translated';
    translator.trackedTextNodes.add(document.getElementById('msg').firstChild);
    translator.textOriginals.set(document.getElementById('msg').firstChild, 'Bonjour tout le monde');

    translator.retranslate();
    await donePromise;

    assert.equal(apiCalls, 1);
    assert.equal(document.getElementById('msg').textContent, 'Fresh Hello Everyone');
    assert.equal(cache.get('English', 'natural', 'Bonjour tout le monde'), 'Fresh Hello Everyone');
    assert.equal(translator.bypassCacheForRun, false);
  });

  it('routes custom registered providers independently with provider-scoped API keys', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    api.registerProvider({
      id: 'mock-openai',
      name: 'Mock OpenAI',
      buildRequest({ items, modelId, keyObj }) {
        return {
          url: `https://mock.example.com/v1/chat/completions`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${keyObj ? keyObj.key : ''}`,
          },
          body: { model: modelId, items },
        };
      },
      parseResponse(responseText) {
        const data = JSON.parse(responseText);
        return { text: data.choices[0].message.content, finishReason: 'STOP' };
      },
      classifyError({ status }) {
        return { kind: status === 401 ? 'invalid_key' : 'transient', message: `HTTP ${status}` };
      },
    });

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: [
        { id: 'k_gem', key: 'AIzaGeminiOnlyKey', label: 'Gem', provider: 'gemini' },
        { id: 'k_mock', key: 'sk-mock-only-key', label: 'Mock', provider: 'mock-openai' },
      ],
      knownModels: [
        { id: 'mock-fast', provider: 'mock-openai', name: 'Mock Fast', defaultRpd: 1000 },
      ],
      modelPreset: 'custom',
      customModelChain: ['mock-fast', 'gemini-3.5-flash-lite'],
    });

    assert.equal(api.resolveModelProvider('mock-fast', cfgStore.get().knownModels), 'mock-openai');
    assert.equal(api.resolveModelProvider('gemini-3.5-flash-lite', cfgStore.get().knownModels), 'gemini');

    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    const reqLog = [];
    setRequestHandler((opts) => {
      reqLog.push({ url: opts.url, headers: opts.headers, body: JSON.parse(opts.data) });
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ translations: [{ id: 0, text: 'Bonjour' }] }) } }],
        }),
      });
      return { abort() {} };
    });

    const res = await client.translateBatch([{ id: 10, text: 'Hello' }], 'Title');
    assert.equal(res.get(10), 'Bonjour');
    assert.equal(reqLog.length, 1);
    assert.equal(reqLog[0].url, 'https://mock.example.com/v1/chat/completions');
    assert.equal(reqLog[0].headers.Authorization, 'Bearer sk-mock-only-key');
    assert.equal(reqLog[0].body.model, 'mock-fast');
  });

  it('supports NVIDIA NIM Nemotron 3.5 Super/Bolt Duo, Ultra 550B fallback, nvapi key detection, user-controlled NIM batches & UI chips', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();

    // 1. Key provider auto-detection (nvapi- -> nvidia-nim, AIza -> gemini)
    const keys = api.parseApiKeys('Gem1: AIzaFakeGemKey1\nNim1: nvapi-FakeNimKey1');
    assert.equal(keys[0].provider, 'gemini');
    assert.equal(keys[1].provider, 'nvidia-nim');

    // Verify DEFAULT_KNOWN_MODELS contextWindow & provider
    const knownById = new Map(api.DEFAULT_KNOWN_MODELS.map((m) => [m.id, m]));
    assert.equal(knownById.get('nvidia/nemotron-3.5-super-vl-120b-a12b').contextWindow, 1000000);
    assert.equal(knownById.get('nvidia/nemotron-3.5-bolt-e4b').contextWindow, 64000);
    assert.equal(knownById.get('nvidia/nemotron-3-ultra-550b-a55b').contextWindow, 1000000);

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: keys, modelPreset: 'nim' });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    const reqLog = [];
    setRequestHandler((opts) => {
      const body = JSON.parse(opts.data);
      reqLog.push({ url: opts.url, headers: opts.headers, body });
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          choices: [
            {
              finish_reason: 'stop',
              message: {
                content: `<think>brief internal thought</think>\`\`\`json\n{"translations":[{"id":0,"text":"नमस्ते:${body.model}"}]}\n\`\`\``,
              },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    const r1 = await client.translateBatch([{ id: 1, text: 'Hello' }], 'Site');
    const r2 = await client.translateBatch([{ id: 2, text: 'World' }], 'Site');
    assert.equal(r1.get(1), 'नमस्ते:nvidia/nemotron-3.5-super-vl-120b-a12b');
    assert.equal(r2.get(2), 'नमस्ते:nvidia/nemotron-3.5-bolt-e4b');

    assert.equal(reqLog[0].url, 'https://integrate.api.nvidia.com/v1/chat/completions');
    assert.equal(reqLog[0].headers.Authorization, 'Bearer nvapi-FakeNimKey1');
    assert.equal(reqLog[0].body.response_format.type, 'json_object');
    assert.equal(reqLog[0].body.chat_template_kwargs.enable_thinking, false);

    // 2. Fallback to nvidia/nemotron-3-ultra-550b-a55b on 410/503
    setRequestHandler((opts) => {
      const body = JSON.parse(opts.data);
      if (body.model !== 'nvidia/nemotron-3-ultra-550b-a55b') {
        opts.onload({
          status: 503,
          responseText: JSON.stringify({ title: 'Overloaded' }),
        });
        return { abort() {} };
      }
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          choices: [
            {
              finish_reason: 'stop',
              message: { content: JSON.stringify({ translations: [{ id: 0, text: 'अल्ट्रा' }] }) },
            },
          ],
        }),
      });
      return { abort() {} };
    });
    const r3 = await client.translateBatch([{ id: 3, text: 'Fallback' }], 'Site');
    assert.equal(r3.get(3), 'अल्ट्रा');

    // 3. DomTranslator respects user's exact batchMaxItems & batchMaxChars without hidden NIM clamps
    const makeItems = () =>
      Array.from({ length: 80 }, (_, i) => ({
        id: i + 1,
        kind: 'text',
        key: `n_${i}`,
        text: `Line ${i + 1}`,
      }));

    const nimTranslator = new api.DomTranslator(
      cfgStore,
      new api.TranslationCache(() => 100),
      client
    );
    nimTranslator.state = 'translating';
    nimTranslator.pendingQueue = makeItems();
    const defaultSizes = [];
    nimTranslator._dispatchBatch = (batchGroups) => {
      defaultSizes.push(batchGroups.length);
      nimTranslator.activeWorkers = 0;
    };
    while (nimTranslator.pendingQueue.length > 0) {
      nimTranslator._drainQueue();
    }
    assert.deepEqual(defaultSizes, [80]);

    cfgStore.save({ batchMaxItems: 30 });
    nimTranslator.pendingQueue = makeItems();
    const customSizes = [];
    nimTranslator._dispatchBatch = (batchGroups) => {
      customSizes.push(batchGroups.length);
      nimTranslator.activeWorkers = 0;
    };
    while (nimTranslator.pendingQueue.length > 0) {
      nimTranslator._drainQueue();
    }
    assert.deepEqual(customSizes, [30, 30, 20]);
    cfgStore.save({ batchMaxItems: 250 });

    // 4. UI 1-tap NIM Duo / NIM Ultra chips & Keys Vault NIM badges
    const fakeTranslator = { state: 'idle', toggle: () => {}, retranslate: () => {} };
    const ui = new api.TranslatorUI(cfgStore, qs, new api.TranslationCache(() => 100), client, fakeTranslator);
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    ui.openDrawer('translate');
    const sr = ui.shadow;
    const statusChip = sr.querySelector('.gpt-status-chip');
    const nimDuoChip = Array.from(sr.querySelectorAll('.gpt-chip')).find((b) => b.textContent === 'NIM Duo');
    nimDuoChip.click();
    assert.equal(cfgStore.get().modelPreset, 'nim');
    assert.equal(statusChip.textContent, '2 keys · NIM Duo');
    assert.equal(ui.uiModelSelect.value, 'preset:nim');

    const nimUltraChip = Array.from(sr.querySelectorAll('.gpt-chip')).find((b) => b.textContent === 'NIM Ultra');
    nimUltraChip.click();
    assert.equal(cfgStore.get().modelPreset, 'single');
    assert.equal(cfgStore.get().selectedModel, 'nvidia/nemotron-3-ultra-550b-a55b');
    assert.equal(statusChip.textContent, '2 keys · Nemotron 3 Ultra 550B (NIM)');
  });

  it('streams SSE incrementally for both Gemini and NVIDIA NIM, updates DOM live, survives truncation & resets idle watchdog', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p id="p1">First sentence</p><p id="p2">Second sentence</p></body></html>'
    );
    t.after(() => dom.window.close());

    // 1. SseLineDecoder + IncrementalTranslationScanner edge cases (split CRLF, escaped quotes, LaTeX braces, <think>)
    const sse = new api.SseLineDecoder();
    const d1 = sse.push('data: {"a":1}\r\n\r\n: keepalive\n');
    const d2 = sse.push('data: {"b":2}\ndata: [DO');
    const d3 = sse.push('NE]\n');
    assert.deepEqual(Array.from(d1), ['{"a":1}']);
    assert.deepEqual(Array.from(d2), ['{"b":2}']);
    assert.deepEqual(Array.from(d3), []);

    const scanner = new api.IncrementalTranslationScanner();
    const s1 = scanner.push('<think>reasoning {not json}</think>\n```json\n{"translations":[{"id":0,"text":"Hi \\"brace\\""');
    assert.equal(s1.length, 0);
    const s2 = scanner.push(',"extra":{"nested":1}},{"id":1,"text":"$a_{1}$"}');
    assert.equal(s2.length, 2);
    assert.equal(s2[0].text, 'Hi "brace"');
    assert.equal(s2[1].text, '$a_{1}$');

    // 2. gmRequestPromise ReadableStream SSE via fetch() + idle-timer reset across delayed chunks
    const { gmRequestPromise } = await import('./src/client/http.js');
    const prevGM = globalThis.GM_xmlhttpRequest;
    const prevFetch = globalThis.fetch;
    try {
      const chunks = [];
      const encoder = new TextEncoder();
      globalThis.fetch = async () => ({
        status: 200,
        headers: { get: () => null },
        body: {
          getReader() {
            const parts = [
              'data: {"c":1}\n\n',
              'data: {"c":2}\n\n',
              'data: {"c":3}\n\n',
            ];
            let idx = 0;
            return {
              async read() {
                if (idx >= parts.length) return { done: true, value: undefined };
                await new Promise((r) => setTimeout(r, 20));
                return { done: false, value: encoder.encode(parts[idx++]) };
              },
            };
          },
        },
      });
      const res = await gmRequestPromise({
        url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse',
        method: 'POST',
        headers: {},
        data: '{}',
        timeout: 45, // Total > 60ms across 3 chunks, succeeds because idle timer resets per chunk
        preferFetchStream: true,
        onChunk: (c) => chunks.push(c),
      });
      assert.equal(res.status, 200);
      assert.equal(chunks.length, 3);
    } finally {
      globalThis.GM_xmlhttpRequest = prevGM;
      globalThis.fetch = prevFetch;
    }

    // 3. Gemini DomTranslator updates #p1 BEFORE #p2 finishes arriving over SSE onprogress
    const cfgStore = new api.ConfigStore();
    const keys = api.parseApiKeys('Gem1: AIzaStreamGem1\nNim1: nvapi-StreamNim1');
    cfgStore.save({ apiKeys: keys, modelPreset: 'lite', enableCache: true, targetLang: 'Hindi' });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    let doneResolve;
    const donePromise = new Promise((r) => {
      doneResolve = r;
    });
    const translator = new api.DomTranslator(cfgStore, new api.TranslationCache(() => 100), client, {
      onStateChange: (st) => {
        if (st === 'translated') doneResolve();
      },
    });

    let sawP1BeforeFinish = false;
    let gemStreamUrl = '';
    setRequestHandler((opts) => {
      gemStreamUrl = opts.url;
      let acc = '';
      setTimeout(() => {
        acc +=
          'data: ' +
          JSON.stringify({
            candidates: [
              { content: { parts: [{ text: '{"translations":[{"id":0,"text":"पहला वाक्य"}' }] } },
            ],
          }) +
          '\n\n';
        opts.onprogress({ responseText: acc });
        // #p1 should already be updated live before #p2 is even sent!
        setTimeout(() => {
          sawP1BeforeFinish = document.getElementById('p1').textContent === 'पहला वाक्य';
          assert.equal(document.getElementById('p2').textContent, 'Second sentence');
          acc +=
            'data: ' +
            JSON.stringify({
              candidates: [
                {
                  finishReason: 'STOP',
                  content: { parts: [{ text: ',{"id":1,"text":"दूसरा वाक्य"}]}' }] },
                },
              ],
            }) +
            '\n\n';
          opts.onprogress({ responseText: acc });
          opts.onload({ status: 200, responseText: acc });
        }, 5);
      }, 5);
      return { abort() {} };
    });

    translator.start();
    await donePromise;
    assert.match(gemStreamUrl, /:streamGenerateContent\?alt=sse$/);
    assert.equal(sawP1BeforeFinish, true);
    assert.equal(document.getElementById('p1').textContent, 'पहला वाक्य');
    assert.equal(document.getElementById('p2').textContent, 'दूसरा वाक्य');

    // 4. NVIDIA NIM SSE streaming + truncation survival (keeps streamed item 0 and retries ONLY item 1)
    cfgStore.save({ modelPreset: 'nim' });
    const nimRequests = [];
    setRequestHandler((opts) => {
      const body = JSON.parse(opts.data);
      const sentItems = JSON.parse(body.messages[1].content).items;
      nimRequests.push({ model: body.model, stream: body.stream, itemCount: sentItems.length });
      if (sentItems.length === 2) {
        let acc =
          'data: ' +
          JSON.stringify({
            choices: [{ delta: { content: '{"translations":[{"id":0,"text":"NIM-0"}' }, finish_reason: null }],
          }) +
          '\n\n' +
          'data: ' +
          JSON.stringify({
            choices: [{ delta: { content: ',{"id":1,"text":"cut' }, finish_reason: 'length' }],
          }) +
          '\n\n';
        setTimeout(() => {
          opts.onprogress({ responseText: acc });
          opts.onload({ status: 200, responseText: acc });
        }, 0);
        return { abort() {} };
      }
      const acc =
        'data: ' +
        JSON.stringify({
          choices: [
            { delta: { content: '{"translations":[{"id":0,"text":"NIM-1"}]}' }, finish_reason: 'stop' },
          ],
        }) +
        '\n\ndata: [DONE]\n\n';
      setTimeout(() => {
        opts.onprogress({ responseText: acc });
        opts.onload({ status: 200, responseText: acc });
      }, 0);
      return { abort() {} };
    });

    const streamedItems = [];
    const nimOut = await client.translateBatch(
      [
        { id: 101, text: 'One' },
        { id: 102, text: 'Two' },
      ],
      'Title',
      {
        onItem: (id, txt) => streamedItems.push([id, txt]),
      }
    );
    assert.equal(nimOut.get(101), 'NIM-0');
    assert.equal(nimOut.get(102), 'NIM-1');
    assert.equal(nimRequests.length, 2);
    assert.equal(nimRequests[0].stream, true);
    assert.equal(nimRequests[0].itemCount, 2);
    assert.equal(nimRequests[1].itemCount, 1, 'Truncation retry must request ONLY missing item');
    assert.deepEqual(streamedItems, [
      [101, 'NIM-0'],
      [102, 'NIM-1'],
    ]);
  });

  it('gmRequestPromise uses responseType: "stream" + onloadstart getReader() for live MV3 SSE chunks', async (t) => {
    const encoder = new TextEncoder();
    const { api, dom, window, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p>Hello</p></body></html>'
    );
    t.after(() => dom.window.close());
    window.GM_xmlhttpRequest.RESPONSE_TYPE_STREAM = 'stream';

    const seenGmOpts = [];
    const emittedItemsBeforeEnd = [];
    let resolvedEarly = false;

    setRequestHandler((opts) => {
      seenGmOpts.push(opts);
      const sseChunks = [
        'data: {"choices":[{"delta":{"content":"{\\"translations\\":[{\\"id\\":0,\\"text\\":\\"NIM-live-0\\"},"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"{\\"id\\":1,\\"text\\":\\"NIM-live-1\\"}]}"}}]}\n\n',
        'data: [DONE]\n\n',
      ];
      let idx = 0;
      let finishStream = null;

      const pullChunk = () =>
        new Promise((resolve) => {
          if (idx < sseChunks.length) {
            const value = encoder.encode(sseChunks[idx++]);
            setTimeout(() => resolve({ done: false, value }), 5);
          } else {
            finishStream = resolve;
          }
        });

      setTimeout(() => {
        opts.onloadstart?.({
          status: 200,
          responseHeaders: 'content-type: text/event-stream',
          response: {
            getReader() {
              return {
                read: pullChunk,
                cancel: async () => {},
              };
            },
          },
        });

        // Simulate a premature onload firing mid-stream: must be ignored until EOF / grace
        setTimeout(() => {
          opts.onload?.({
            status: 200,
            responseText: '',
          });
        }, 12);

        // Close ReadableStream after item 0 has had time to stream live
        setTimeout(() => {
          if (finishStream) finishStream({ done: true, value: undefined });
        }, 55);
      }, 5);

      return { abort() {} };
    });

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('Nim1: nvapi-test-stream-key'),
      modelPreset: 'nim',
      targetLang: 'English',
      style: 'Natural',
    });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    let finished = false;
    const reqPromise = client
      .translateBatch(
        [
          { id: 201, text: 'Source 0' },
          { id: 202, text: 'Source 1' },
        ],
        'Title',
        {
          onItem(id, text) {
            if (!finished) emittedItemsBeforeEnd.push([id, text]);
          },
        }
      )
      .then((res) => {
        finished = true;
        return res;
      });

    // Past first chunk (5ms + 5ms) and premature onload (5ms + 12ms), well before stream done (5ms + 55ms)
    await new Promise((r) => setTimeout(r, 28));
    resolvedEarly = emittedItemsBeforeEnd.length >= 1 && !finished;

    const result = await reqPromise;

    assert.equal(seenGmOpts.length, 1);
    assert.equal(seenGmOpts[0].responseType, 'stream');
    assert.equal(
      resolvedEarly,
      true,
      'First item must emit live from onloadstart reader before stream completes or onload fires'
    );
    assert.equal(result.get(201), 'NIM-live-0');
    assert.equal(result.get(202), 'NIM-live-1');
    assert.deepEqual(emittedItemsBeforeEnd, [
      [201, 'NIM-live-0'],
      [202, 'NIM-live-1'],
    ]);
  });

  it('gmRequestPromise handles missing RESPONSE_TYPE_STREAM, status:0 onloadstart -> onreadystatechange, stalled MV3 stream fallback, unclosed EOF grace, and onabort', async () => {
    const { gmRequestPromise } = await import('./src/client/http.js');
    const prevGM = globalThis.GM_xmlhttpRequest;
    const encoder = new TextEncoder();

    try {
      // 1. Missing RESPONSE_TYPE_STREAM (Violentmonkey/older manager): never sends responseType: 'stream'
      gmRequestPromise.resetStreamSupport();
      const optsNoStream = [];
      const chunks1 = [];
      globalThis.GM_xmlhttpRequest = (opts) => {
        optsNoStream.push(opts);
        setTimeout(() => {
          opts.onprogress?.({ responseText: 'chunk-a ' });
          opts.onload?.({ status: 200, responseText: 'chunk-a chunk-b' });
        }, 5);
        return { abort() {} };
      };
      const r1 = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        onChunk: (c) => chunks1.push(c),
      });
      assert.equal(optsNoStream[0].responseType, undefined);
      assert.equal(r1.responseText, 'chunk-a chunk-b');
      assert.deepEqual(chunks1, ['chunk-a ', 'chunk-b']);

      // 2. status: 0 at onloadstart -> onreadystatechange readyState 2 with status 200 exposes stream
      gmRequestPromise.resetStreamSupport();
      const chunks2 = [];
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          setTimeout(() => {
            opts.onloadstart?.({ status: 0, response: null });
          }, 2);
          setTimeout(() => {
            let i = 0;
            const parts = ['part-1|', 'part-2'];
            opts.onreadystatechange?.({
              readyState: 2,
              status: 200,
              responseHeaders: 'content-type: text/event-stream',
              response: {
                getReader() {
                  return {
                    async read() {
                      if (i < parts.length) {
                        return { done: false, value: encoder.encode(parts[i++]) };
                      }
                      return { done: true, value: undefined };
                    },
                    cancel: async () => {},
                  };
                },
              },
            });
          }, 6);
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );
      const r2 = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        onChunk: (c) => chunks2.push(c),
      });
      assert.equal(r2.status, 200);
      assert.equal(r2.responseText, 'part-1|part-2');
      assert.deepEqual(chunks2, ['part-1|', 'part-2']);

      // 3. Stalled MV3 stream (0 bytes after onloadstart) auto-falls back to plain GM_xmlhttpRequest and caches gmStreamBroken
      gmRequestPromise.resetStreamSupport();
      const seenResponseTypes = [];
      let readerCancelled = false;
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          seenResponseTypes.push(opts.responseType);
          if (opts.responseType === 'stream') {
            setTimeout(() => {
              opts.onloadstart?.({
                status: 200,
                response: {
                  getReader() {
                    return {
                      read: () => new Promise(() => {}),
                      cancel: async () => {
                        readerCancelled = true;
                      },
                    };
                  },
                },
              });
            }, 3);
          } else {
            setTimeout(() => {
              opts.onload?.({ status: 200, responseText: 'plain-fallback-ok' });
            }, 5);
          }
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );
      const r3 = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        streamStartTimeoutMs: 30,
        timeout: 500,
        onChunk: () => {},
      });
      assert.equal(r3.responseText, 'plain-fallback-ok');
      assert.equal(readerCancelled, true);
      assert.deepEqual(seenResponseTypes, ['stream', undefined]);

      // Subsequent call remembers gmStreamBroken and skips responseType: 'stream' immediately
      const r3b = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        onChunk: () => {},
      });
      assert.equal(r3b.responseText, 'plain-fallback-ok');
      assert.deepEqual(seenResponseTypes, ['stream', undefined, undefined]);

      // 4. Unclosed EOF after onload (reader.read never returns done: true) finishes via streamEofGraceMs
      gmRequestPromise.resetStreamSupport();
      const chunks4 = [];
      let eofCancelled = false;
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          let readCount = 0;
          setTimeout(() => {
            opts.onloadstart?.({
              status: 200,
              response: {
                getReader() {
                  return {
                    read() {
                      if (readCount++ === 0) {
                        return Promise.resolve({ done: false, value: encoder.encode('hello-eof') });
                      }
                      return new Promise(() => {});
                    },
                    cancel: async () => {
                      eofCancelled = true;
                    },
                  };
                },
              },
            });
            setTimeout(() => {
              opts.onload?.({ status: 200, responseText: '' });
            }, 8);
          }, 2);
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );
      const r4 = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        streamEofGraceMs: 25,
        timeout: 5000,
        onChunk: (c) => chunks4.push(c),
      });
      assert.equal(r4.status, 200);
      assert.equal(r4.responseText, 'hello-eof');
      assert.equal(eofCancelled, true);
      assert.deepEqual(chunks4, ['hello-eof']);

      // 5. Unexpected onabort rejects promptly instead of hanging until watchdog timeout
      gmRequestPromise.resetStreamSupport();
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          setTimeout(() => {
            opts.onabort?.();
          }, 5);
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );
      await assert.rejects(
        () =>
          gmRequestPromise({
            url: 'https://integrate.api.nvidia.com/v1/chat/completions',
            method: 'POST',
            data: '{}',
            timeout: 10000,
            onChunk: () => {},
          }),
        /Request aborted/
      );
    } finally {
      gmRequestPromise.resetStreamSupport();
      globalThis.GM_xmlhttpRequest = prevGM;
    }
  });

  it('preserves translated text when Chinese novel comment popups re-render DOM (0 extra API calls)', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><div id="chapter"><p id="p0">第一段话</p><p id="p1">第二段话 <span class="comment-btn">12</span></p></div></body></html>'
    );
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('K1: AIzaPreserveTestKey1'),
      targetLang: 'English',
      observeDynamic: false,
      enableCache: false,
    });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    let apiCallCount = 0;
    let doneResolve;
    const donePromise = new Promise((r) => {
      doneResolve = r;
    });

    const cache = new api.TranslationCache(() => 100);
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (s) => {
        if (s === 'translated') doneResolve();
      },
    });
    t.after(() => translator.showOriginal());

    setRequestHandler((opts) => {
      apiCallCount += 1;
      const body = JSON.parse(opts.data);
      const sent = JSON.parse(body.contents[0].parts[0].text).items;
      const translations = sent.map((it) => ({
        id: it.id,
        text: it.text.includes('第一段话')
          ? 'First paragraph'
          : it.text.replace('第二段话', 'Second paragraph'),
      }));
      setTimeout(() => {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            candidates: [
              { content: { parts: [{ text: JSON.stringify({ translations }) }] }, finishReason: 'STOP' },
            ],
          }),
        });
      }, 5);
      return { abort() {} };
    });

    translator.start();
    await donePromise;

    assert.equal(apiCallCount, 1);
    assert.equal(document.getElementById('p0').textContent, 'First paragraph');
    assert.equal(document.getElementById('p1').firstChild.nodeValue.trim(), 'Second paragraph');

    // 1. In-place characterData revert on plain paragraph text node
    const p0 = document.getElementById('p0');
    p0.firstChild.nodeValue = '第一段话';
    await new Promise((r) => setTimeout(r, 95));
    assert.equal(p0.textContent, 'First paragraph');
    assert.equal(apiCallCount, 1);

    // 2. Framework re-renders p1 children when clicking paragraph comment icon (preserving live listener)
    const p1 = document.getElementById('p1');
    p1.textContent = '';
    p1.appendChild(document.createTextNode('第二段话 '));
    const liveBadge = document.createElement('span');
    liveBadge.className = 'comment-btn active';
    liveBadge.textContent = '12';
    let badgeClicked = 0;
    liveBadge.addEventListener('click', () => {
      badgeClicked += 1;
    });
    p1.appendChild(liveBadge);

    await new Promise((r) => setTimeout(r, 95));
    assert.equal(p1.firstChild.nodeValue.trim(), 'Second paragraph');
    assert.equal(p1.contains(liveBadge), true, 'Re-rendered inline badge element must stay live');
    liveBadge.click();
    assert.equal(badgeClicked, 1);
    assert.equal(apiCallCount, 1);

    // 3. Brand-new <p> replacement + newly mounted comment modal quoting the Chinese line
    const chapter = document.getElementById('chapter');
    const replacementP = document.createElement('p');
    replacementP.id = 'p0-rerendered';
    replacementP.textContent = '第一段话';
    chapter.replaceChild(replacementP, p0);

    const commentPopup = document.createElement('div');
    commentPopup.className = 'comment-popup';
    commentPopup.innerHTML = '<p class="quoted">第一段话</p><div class="comment">Good chapter!</div>';
    document.body.appendChild(commentPopup);

    await new Promise((r) => setTimeout(r, 95));
    assert.equal(replacementP.textContent, 'First paragraph');
    assert.equal(commentPopup.querySelector('.quoted').textContent, 'First paragraph');
    assert.equal(apiCallCount, 1, 'Restoring re-rendered & quoted Chinese text must use 0 extra API calls');

    // 4. Bilingual mode: removing data-gpt-bilingual span restores it; Flush Cache vs Clear Page stay independent
    cfgStore.save({ displayMode: 'bilingual' });
    translator.showOriginal();
    translator.showTranslated();
    const biSpan = p1.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(biSpan);
    biSpan.remove();

    await new Promise((r) => setTimeout(r, 95));
    const restoredBiSpan = p1.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(restoredBiSpan, 'Stripped bilingual translation span must auto-restore');
    assert.equal(apiCallCount, 1);

    const ui = new api.TranslatorUI(cfgStore, qs, cache, client, translator);
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
    });
    ui.openDrawer('translate');

    cache.set('English', 'natural', 'cached-chapter-line', 'Translated cached line');
    assert.equal(cache.size(), 1);
    const flushBtn = ui.shadow.querySelector('[data-action="flush-cache"]');
    const clearPageBtn = ui.shadow.querySelector('[data-action="clear-session"]');
    assert.ok(flushBtn);
    assert.ok(clearPageBtn);

    flushBtn.click();
    assert.equal(cache.size(), 0, 'Flush Cache must wipe persistent cache only');
    assert.ok(translator.sessionTranslations.size > 0, 'Flush Cache must keep active page session intact');
    assert.ok(p1.querySelector('[data-gpt-bilingual="1"]'), 'Flush Cache must not revert translated page');

    cache.set('English', 'natural', 'cached-chapter-line', 'Translated cached line');
    clearPageBtn.click();
    await new Promise((r) => setTimeout(r, 95));
    assert.equal(translator.sessionTranslations.size, 0, 'Clear Page must clear in-memory session');
    assert.equal(translator.state, 'idle', 'Clear Page must reset translator state to idle');
    assert.equal(cache.size(), 1, 'Clear Page must not wipe persistent disk cache');
    assert.equal(p1.querySelector('[data-gpt-bilingual="1"]'), null);
    assert.equal(p1.firstChild.nodeValue.trim(), '第二段话');
    assert.equal(replacementP.textContent, '第一段话');
  });
});
