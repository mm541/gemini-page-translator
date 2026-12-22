import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadUserscriptInJsdom } from './helpers/jsdom-env.mjs';
describe('Providers & NVIDIA NIM', () => {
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

  it('supports generic OpenAI-compatible provider (OpenRouter/Groq/Ollama), keyless local, streaming, model fetch & UI presets', async (t) => {
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><head><title>Test</title></head><body><p>Bonjour le monde</p></body></html>'
    );

    // 1. normalizeOpenAiBaseUrl & detectKeyProvider
    assert.equal(
      api.normalizeOpenAiBaseUrl('  https://openrouter.ai/api/v1/chat/completions/ '),
      'https://openrouter.ai/api/v1'
    );
    assert.equal(
      api.normalizeOpenAiBaseUrl('http://localhost:11434/v1/models'),
      'http://localhost:11434/v1'
    );
    assert.equal(api.normalizeOpenAiBaseUrl('ftp://invalid.local/v1'), '');

    const detected = api.parseApiKeys(
      'OR: sk-or-v1-abc\nGroq: gsk_xyz123\nCerebras: csk-999\nOpenAI: sk-proj-111\nNim: nvapi-222\nGem: AIza333'
    );
    assert.deepEqual(
      Array.from(detected, (k) => k.provider),
      ['openai-compat', 'openai-compat', 'openai-compat', 'openai-compat', 'nvidia-nim', 'gemini']
    );

    // 2. OpenRouter / Groq request routing, SSE streaming, no chat_template_kwargs, 400 response_format auto-downgrade
    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('OR1: sk-or-v1-testkey'),
      modelPreset: 'openai',
      openaiCompat: {
        baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
        modelId: 'deepseek/deepseek-chat-v3-0324:free',
        apiKey: '',
      },
    });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    const reqLog = [];
    let attempt = 0;
    setRequestHandler((opts) => {
      attempt += 1;
      const body = opts.data ? JSON.parse(opts.data) : null;
      reqLog.push({ method: opts.method || 'POST', url: opts.url, headers: opts.headers, body });

      if (attempt === 1) {
        setTimeout(() => {
          opts.onload({
            status: 400,
            responseText: JSON.stringify({
              error: { message: 'response_format json_object is not supported' },
            }),
          });
        }, 0);
        return { abort() {} };
      }

      const chunk1 =
        'data: ' +
        JSON.stringify({
          choices: [
            {
              delta: { content: '<think>reasoning</think>{"translations":[{"id":0,"text":"Streamed OpenRouter"}' },
              finish_reason: null,
            },
          ],
        }) +
        '\n\n';
      const chunk2 =
        'data: ' +
        JSON.stringify({
          choices: [{ delta: { content: ']}' }, finish_reason: 'stop' }],
        }) +
        '\n\ndata: [DONE]\n\n';

      setTimeout(() => {
        opts.onprogress?.({ responseText: chunk1 });
        opts.onprogress?.({ responseText: chunk1 + chunk2 });
        opts.onload({ status: 200, responseText: chunk1 + chunk2 });
      }, 0);
      return { abort() {} };
    });

    const streamedItems = [];
    const resMap = await client.translateBatch([{ id: 42, text: 'Hello OpenRouter' }], 'Title', {
      onItem: (id, text) => streamedItems.push({ id, text }),
    });
    assert.equal(resMap.get(42), 'Streamed OpenRouter');
    assert.deepEqual(streamedItems, [{ id: 42, text: 'Streamed OpenRouter' }]);
    assert.equal(reqLog.length, 2);
    assert.equal(reqLog[0].url, 'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(reqLog[0].headers.Authorization, 'Bearer sk-or-v1-testkey');
    assert.equal(reqLog[0].body.chat_template_kwargs, undefined);
    assert.equal(reqLog[0].body.response_format.type, 'json_object');
    assert.equal(reqLog[1].body.response_format, undefined);

    // 3. Keyless local Ollama: 0 vault keys + empty apiKey, no Authorization header, DomTranslator.start() succeeds
    cfgStore.save({
      apiKeys: [],
      modelPreset: 'openai',
      openaiCompat: {
        baseUrl: 'http://localhost:11434/v1',
        modelId: 'qwen2.5:14b',
        apiKey: '',
      },
    });
    const qsLocal = new api.QuotaStore();
    const schedLocal = new api.KeyModelScheduler(cfgStore, qsLocal);
    const clientLocal = new api.TranslationClient(cfgStore, qsLocal, schedLocal);

    const localReqs = [];
    setRequestHandler((opts) => {
      if (opts.url.endsWith('/models')) {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            data: [{ id: 'qwen2.5:14b' }, { id: 'nomic-embed-text' }, { id: 'llama3.3:70b' }],
          }),
        });
        return { abort() {} };
      }
      localReqs.push({ url: opts.url, headers: opts.headers, body: JSON.parse(opts.data) });
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          choices: [
            {
              finish_reason: 'stop',
              message: { content: JSON.stringify({ translations: [{ id: 0, text: 'Hello World' }] }) },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    let requiredKeysCalled = false;
    let resolveLocalDone;
    const localDonePromise = new Promise((r) => {
      resolveLocalDone = r;
    });
    const domTranslator = new api.DomTranslator(
      cfgStore,
      new api.TranslationCache(() => 100),
      clientLocal,
      {
        onStateChange: (st) => {
          if (st !== 'translating') resolveLocalDone(st);
        },
        onRequireKeys: () => {
          requiredKeysCalled = true;
          resolveLocalDone('require_keys');
        },
      }
    );
    domTranslator.start();
    await localDonePromise;
    assert.equal(requiredKeysCalled, false);
    assert.ok(localReqs.length >= 1);
    assert.equal(localReqs[0].url, 'http://localhost:11434/v1/chat/completions');
    assert.equal(localReqs[0].headers.Authorization, undefined);

    // 4. fetchAvailableModels filters embeddings/audio and keeps chat models
    const fetched = await clientLocal.fetchAvailableModels('', api.OPENAI_COMPAT_PROVIDER_ID, {
      baseUrl: 'http://localhost:11434/v1',
    });
    assert.deepEqual(
      Array.from(fetched, (m) => m.id),
      ['qwen2.5:14b', 'llama3.3:70b']
    );
    assert.equal(fetched[0].provider, 'openai-compat');

    // 5. UI Keys tab quick-preset chip (Groq) -> Save & Use -> switches modelPreset & shows Custom API chip
    const fakeTranslator = { state: 'idle', toggle: () => {}, retranslate: () => {} };
    const ui = new api.TranslatorUI(
      cfgStore,
      qsLocal,
      new api.TranslationCache(() => 100),
      clientLocal,
      fakeTranslator
    );
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    ui.openDrawer('keys');
    const sr = ui.shadow;
    const groqChip = sr.querySelector('[data-oai-preset="groq"]');
    const baseInput = sr.querySelector('[data-field="oai-base-url"]');
    const modelInput = sr.querySelector('[data-field="oai-model-id"]');
    const keyInput = sr.querySelector('[data-field="oai-api-key"]');
    const saveOaiBtn = sr.querySelector('[data-action="save-openai"]');

    groqChip.click();
    assert.equal(baseInput.value, 'https://api.groq.com/openai/v1');
    assert.equal(modelInput.value, 'llama-3.3-70b-versatile');
    keyInput.value = 'gsk_ui_test_key';
    saveOaiBtn.click();

    assert.equal(cfgStore.get().modelPreset, 'openai');
    assert.equal(cfgStore.get().openaiCompat.baseUrl, 'https://api.groq.com/openai/v1');
    assert.equal(cfgStore.get().openaiCompat.apiKey, 'gsk_ui_test_key');

    const statusChip = sr.querySelector('.gpt-status-chip');
    assert.equal(statusChip.classList.contains('warn'), false);
    assert.match(statusChip.textContent, /api\.groq\.com/);

    ui.openDrawer('translate');
    const customApiChip = Array.from(sr.querySelectorAll('.gpt-chip')).find(
      (b) => b.textContent === 'Custom API'
    );
    assert.ok(customApiChip);
    assert.notEqual(customApiChip.style.display, 'none');
    assert.equal(customApiChip.classList.contains('active'), true);
  });

  it('scopes Vault keys to matching OpenAI hosts, detects insecure remote http URLs, handles string errors, and fixes slash provider routing', async (t) => {
    const {
      doesVaultKeyMatchOpenAiHost,
      isInsecureRemoteHttpUrl,
      openaiCompatProvider,
    } = await import('../src/providers/openai-compat.js');
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    // Host-scoped Vault key matching
    assert.equal(doesVaultKeyMatchOpenAiHost('sk-proj-123', 'http://localhost:11434/v1'), false);
    assert.equal(doesVaultKeyMatchOpenAiHost('sk-or-v1-abc', 'http://127.0.0.1:1234/v1'), false);
    assert.equal(doesVaultKeyMatchOpenAiHost('gsk_abc', 'https://openrouter.ai/api/v1'), false);
    assert.equal(doesVaultKeyMatchOpenAiHost('sk-or-v1-abc', 'https://openrouter.ai/api/v1'), true);
    assert.equal(doesVaultKeyMatchOpenAiHost('gsk_abc', 'https://api.groq.com/openai/v1'), true);
    assert.equal(doesVaultKeyMatchOpenAiHost('sk-proj-123', 'https://api.openai.com/v1'), true);
    assert.equal(doesVaultKeyMatchOpenAiHost('sk-ds-123', 'https://api.deepseek.com/v1'), true);

    // Insecure remote http detection
    assert.equal(isInsecureRemoteHttpUrl('http://api.example.com/v1'), true);
    assert.equal(isInsecureRemoteHttpUrl('http://localhost:11434/v1'), false);
    assert.equal(isInsecureRemoteHttpUrl('https://openrouter.ai/api/v1'), false);

    // String errJson.error handling
    const cls = openaiCompatProvider.classifyError({
      status: 400,
      responseText: JSON.stringify({ error: 'response_format is unsupported' }),
    });
    assert.match(cls.message, /response_format is unsupported/);

    // Non-nvidia slash IDs do not misroute to nvidia-nim
    assert.equal(api.resolveModelProvider('meta-llama/llama-3.3-70b', []), 'gemini');
    assert.equal(api.resolveModelProvider('nvidia/nemotron-3.5-bolt-e4b', []), 'nvidia-nim');

    // Scheduler blocks Vault sk- key from leaking to localhost & clears unavailable models
    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('OpenAI: sk-secret-cloud-key'),
      modelPreset: 'openai',
      openaiCompat: {
        baseUrl: 'http://localhost:11434/v1',
        modelId: 'qwen2.5:14b',
        apiKey: '',
      },
    });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const localSlot = sched.acquireSlot();
    assert.equal(localSlot.keyObj.key, '', 'Must not send cloud Vault key to localhost');
    sched.releaseSlot(localSlot.pairKey);

    sched.markModelUnavailable('qwen2.5:14b');
    assert.equal(sched.acquireSlot().error, 'ALL_UNAVAILABLE');
    sched.clearUnavailableModels();
    assert.equal(sched.acquireSlot().modelId, 'qwen2.5:14b');
  });
});
