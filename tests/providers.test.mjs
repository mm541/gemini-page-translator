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
});
