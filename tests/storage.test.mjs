import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadUserscriptInJsdom } from './helpers/jsdom-env.mjs';
describe('Config, Quota & Cache', () => {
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
