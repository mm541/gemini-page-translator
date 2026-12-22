import {
  STORAGE_KEYS,
  DEFAULT_KNOWN_MODELS,
  MODEL_PRESETS,
  DEFAULT_CONFIG,
} from '../constants.js';
import { deriveKeyId, gmGet, gmSet } from '../utils.js';
import { DEFAULT_PROVIDER_ID, detectKeyProvider } from '../../providers/index.js';
import {
  OPENAI_COMPAT_PROVIDER_ID,
  normalizeOpenAiBaseUrl,
} from '../../providers/openai-compat.js';

export class ConfigStore {
  constructor() {
    this.config = this.load();
  }

  _normalize(raw) {
    const hasRaw = Boolean(raw && typeof raw === 'object');
    const rawVer = hasRaw ? Number(raw.configVersion) || 0 : 0;
    const isV1 = hasRaw && rawVer < 2;
    const isV2 = hasRaw && rawVer === 2;
    const merged = {
      ...DEFAULT_CONFIG,
      ...(hasRaw ? raw : {}),
    };
    if (isV1) {
      if (raw.batchMaxChars === undefined || Number(raw.batchMaxChars) <= 4500) {
        merged.batchMaxChars = DEFAULT_CONFIG.batchMaxChars;
      }
      if (raw.batchMaxItems === undefined || Number(raw.batchMaxItems) <= 35) {
        merged.batchMaxItems = DEFAULT_CONFIG.batchMaxItems;
      }
      if (raw.concurrency === undefined || Number(raw.concurrency) === 2) {
        merged.concurrency = DEFAULT_CONFIG.concurrency;
      }
      merged.translateAttributes = false;
      merged.observeDynamic = false;
    } else if (isV2) {
      if (Number(raw.batchMaxChars) === 40000) {
        merged.batchMaxChars = DEFAULT_CONFIG.batchMaxChars;
      }
      if (Number(raw.batchMaxItems) === 400) {
        merged.batchMaxItems = DEFAULT_CONFIG.batchMaxItems;
      }
    }
    merged.configVersion = 3;
    if (!Array.isArray(merged.apiKeys)) merged.apiKeys = [];
    merged.apiKeys = merged.apiKeys
      .filter((k) => k && typeof k.key === 'string' && k.key.trim())
      .map((k, idx) => {
        const cleanKey = k.key.trim();
        return {
          id: k.id || deriveKeyId(cleanKey),
          key: cleanKey,
          label: (k.label && String(k.label).trim()) || `Key ${idx + 1}`,
          provider: (k.provider && String(k.provider).trim()) || detectKeyProvider(cleanKey),
        };
      });

    const rawOai =
      merged.openaiCompat && typeof merged.openaiCompat === 'object' ? merged.openaiCompat : {};
    const prevOaiModelSet = new Set(
      (this.config && this.config.openaiCompat && typeof this.config.openaiCompat.modelId === 'string'
        ? this.config.openaiCompat.modelId
        : ''
      )
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
    merged.openaiCompat = {
      baseUrl: normalizeOpenAiBaseUrl(rawOai.baseUrl || ''),
      modelId: typeof rawOai.modelId === 'string' ? rawOai.modelId.trim() : '',
      apiKey: typeof rawOai.apiKey === 'string' ? rawOai.apiKey.trim() : '',
    };
    const oaiModelIds = merged.openaiCompat.modelId
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const nextOaiModelSet = new Set(oaiModelIds);
    const pinnedModels = new Set(
      Array.isArray(merged.customModelChain)
        ? merged.customModelChain.filter((id) => typeof id === 'string').map((id) => id.trim())
        : []
    );
    if (typeof merged.selectedModel === 'string' && merged.selectedModel.trim()) {
      pinnedModels.add(merged.selectedModel.trim());
    }

    const baseKnown = DEFAULT_KNOWN_MODELS.map((m) => ({ ...m }));
    const defaultIds = new Set(baseKnown.map((m) => m.id));
    const extras = Array.isArray(merged.knownModels)
      ? merged.knownModels
          .filter((m) => {
            if (!m || typeof m.id !== 'string') return false;
            const id = m.id.trim();
            if (!id || defaultIds.has(id) || id.toLowerCase().startsWith('gemma-')) return false;
            // Prune auto-added OpenAI-Compatible entries removed from openaiCompat.modelId unless pinned
            if (
              m.autoAddedOai &&
              prevOaiModelSet.has(id) &&
              !nextOaiModelSet.has(id) &&
              !pinnedModels.has(id)
            ) {
              return false;
            }
            return true;
          })
          .map((m) => ({
            ...m,
            id: m.id.trim(),
            provider: (m.provider && String(m.provider).trim()) || DEFAULT_PROVIDER_ID,
          }))
      : [];
    const seenIds = new Set([...defaultIds, ...extras.map((m) => m.id)]);
    for (const oaiId of oaiModelIds) {
      if (!seenIds.has(oaiId)) {
        seenIds.add(oaiId);
        extras.push({
          id: oaiId,
          provider: OPENAI_COMPAT_PROVIDER_ID,
          name: `${oaiId} (Custom)`,
          defaultRpd: 1000,
          autoAddedOai: true,
        });
      }
    }
    merged.knownModels = [...baseKnown, ...extras];
    if (!Array.isArray(merged.customModelChain)) {
      merged.customModelChain = [...DEFAULT_CONFIG.customModelChain];
    } else {
      merged.customModelChain = merged.customModelChain
        .filter((id) => typeof id === 'string' && id.trim() && !id.trim().toLowerCase().startsWith('gemma-'))
        .map((id) => id.trim());
      if (merged.customModelChain.length === 0) {
        merged.customModelChain = [...DEFAULT_CONFIG.customModelChain];
      }
    }
    if (!['replace', 'bilingual'].includes(merged.displayMode)) {
      merged.displayMode = 'replace';
    }
    if (merged.modelPreset === 'gemma') {
      merged.modelPreset = 'lite';
    }
    if (
      !['lite', 'nim', 'openai', 'balanced', 'quality', 'single', 'custom'].includes(
        merged.modelPreset
      )
    ) {
      merged.modelPreset = 'balanced';
    }
    if (
      !merged.selectedModel ||
      typeof merged.selectedModel !== 'string' ||
      !merged.selectedModel.trim() ||
      merged.selectedModel.trim().toLowerCase().startsWith('gemma-')
    ) {
      merged.selectedModel = DEFAULT_CONFIG.selectedModel;
    } else {
      merged.selectedModel = merged.selectedModel.trim();
    }
    merged.modelRotation = merged.modelRotation === 'alternate' ? 'alternate' : 'waterfall';
    if (!['natural', 'literal', 'concise'].includes(merged.style)) {
      merged.style = 'natural';
    }
    const parsedMaxChars = Math.floor(Number(merged.batchMaxChars));
    merged.batchMaxChars = Number.isFinite(parsedMaxChars) && parsedMaxChars >= 1 ? parsedMaxChars : 24000;
    const parsedMaxItems = Math.floor(Number(merged.batchMaxItems));
    merged.batchMaxItems = Number.isFinite(parsedMaxItems) && parsedMaxItems >= 1 ? parsedMaxItems : 250;
    merged.concurrency = Math.max(1, Math.min(4, Number(merged.concurrency) || 1));
    merged.observeDynamic = Boolean(merged.observeDynamic);
    merged.translateAttributes = Boolean(merged.translateAttributes);
    merged.cacheMaxEntries = Math.max(100, Math.min(10000, Number(merged.cacheMaxEntries) || 2000));
    merged.pillTopPct = Math.max(6, Math.min(90, Number(merged.pillTopPct) || 72));
    merged.pillSide = merged.pillSide === 'left' ? 'left' : 'right';
    if (!Array.isArray(merged.autoTranslateHosts)) merged.autoTranslateHosts = [];
    if (!Array.isArray(merged.hiddenPillHosts)) merged.hiddenPillHosts = [];
    if (!merged.targetLang || typeof merged.targetLang !== 'string') {
      merged.targetLang = 'English';
    } else {
      merged.targetLang =
        merged.targetLang.replace(/[\r\n\t\0-\x1F\x7F]+/g, ' ').trim().slice(0, 60) || 'English';
    }
    return merged;
  }

  load() {
    const raw = gmGet(STORAGE_KEYS.CONFIG, null);
    let parsed = raw;
    if (typeof raw === 'string') {
      try {
        parsed = JSON.parse(raw);
      } catch (_) {
        parsed = null;
      }
    }
    const needsMigration = Boolean(
      parsed && typeof parsed === 'object' && (!parsed.configVersion || Number(parsed.configVersion) < 3)
    );
    const normalized = this._normalize(parsed);
    if (needsMigration) {
      gmSet(STORAGE_KEYS.CONFIG, normalized);
    }
    return normalized;
  }

  get() {
    return this.config;
  }

  save(partial) {
    this.config = this._normalize({ ...this.config, ...(partial || {}) });
    gmSet(STORAGE_KEYS.CONFIG, this.config);
    return this.config;
  }

  getOpenAiModelIds() {
    const raw =
      this.config.openaiCompat && typeof this.config.openaiCompat.modelId === 'string'
        ? this.config.openaiCompat.modelId
        : '';
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  hasConfiguredCredentials() {
    if (Array.isArray(this.config.apiKeys) && this.config.apiKeys.length > 0) {
      return true;
    }
    return Boolean(this.config.openaiCompat && this.config.openaiCompat.baseUrl);
  }

  getActiveModelTiers() {
    if (this.config.modelPreset === 'lite') {
      return [
        {
          mode: 'alternate',
          poolKey: 'preset:lite:primary',
          models: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'],
        },
      ];
    }
    if (this.config.modelPreset === 'nim') {
      return [
        {
          mode: 'alternate',
          poolKey: 'preset:nim:primary',
          models: ['nvidia/nemotron-3.5-super-vl-120b-a12b', 'nvidia/nemotron-3.5-bolt-e4b'],
        },
        {
          mode: 'waterfall',
          poolKey: 'preset:nim:fallback',
          models: ['nvidia/nemotron-3-ultra-550b-a55b'],
        },
      ];
    }
    if (this.config.modelPreset === 'openai') {
      return [
        {
          mode: 'waterfall',
          poolKey: 'preset:openai',
          provider: OPENAI_COMPAT_PROVIDER_ID,
          models: this.getOpenAiModelIds(),
        },
      ];
    }
    if (this.config.modelPreset === 'balanced') {
      return [
        {
          mode: 'waterfall',
          poolKey: 'preset:balanced',
          models: [...MODEL_PRESETS.balanced],
        },
      ];
    }
    if (this.config.modelPreset === 'quality') {
      return [
        {
          mode: 'waterfall',
          poolKey: 'preset:quality',
          models: [...MODEL_PRESETS.quality],
        },
      ];
    }
    if (this.config.modelPreset === 'single') {
      return [
        {
          mode: 'waterfall',
          poolKey: 'preset:single',
          models: [this.config.selectedModel || DEFAULT_CONFIG.selectedModel],
        },
      ];
    }
    return [
      {
        mode: this.config.modelRotation === 'alternate' ? 'alternate' : 'waterfall',
        poolKey: 'custom',
        models:
          this.config.customModelChain.length > 0
            ? [...this.config.customModelChain]
            : [...MODEL_PRESETS.balanced],
      },
    ];
  }

  getActiveModelChain() {
    const out = [];
    const seen = new Set();
    for (const tier of this.getActiveModelTiers()) {
      for (const m of tier.models) {
        if (!seen.has(m)) {
          seen.add(m);
          out.push(m);
        }
      }
    }
    return out;
  }

  exportJson() {
    return JSON.stringify(this.config, null, 2);
  }

  importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid config JSON object.');
    }
    this.config = this._normalize(parsed);
    gmSet(STORAGE_KEYS.CONFIG, this.config);
    return this.config;
  }
}
