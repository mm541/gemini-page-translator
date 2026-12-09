import {
  STORAGE_KEYS,
  DEFAULT_KNOWN_MODELS,
  MODEL_PRESETS,
  DEFAULT_CONFIG,
} from './constants.js';
import {
  deriveKeyId,
  getPacificDateString,
  hashPair,
  gmGet,
  gmSet,
  gmDelete,
} from './utils.js';
import { DEFAULT_PROVIDER_ID, detectKeyProvider } from './providers/index.js';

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

    const baseKnown = DEFAULT_KNOWN_MODELS.map((m) => ({ ...m }));
    const defaultIds = new Set(baseKnown.map((m) => m.id));
    const extras = Array.isArray(merged.knownModels)
      ? merged.knownModels
          .filter((m) => {
            if (!m || typeof m.id !== 'string') return false;
            const id = m.id.trim();
            return id && !defaultIds.has(id) && !id.toLowerCase().startsWith('gemma-');
          })
          .map((m) => ({
            ...m,
            id: m.id.trim(),
            provider: (m.provider && String(m.provider).trim()) || DEFAULT_PROVIDER_ID,
          }))
      : [];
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
    if (!['lite', 'nim', 'balanced', 'quality', 'single', 'custom'].includes(merged.modelPreset)) {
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

export class QuotaStore {
  constructor(nowFn = () => Date.now()) {
    this.nowFn = nowFn;
    this.state = this._loadAndRollover();
  }

  _emptyStat() {
    return {
      requestsToday: 0,
      rpmCooldownUntil: 0,
      rpdExhaustedDate: null,
      invalid: false,
      consecutive429: 0,
      last429At: 0,
      lastError: '',
      lastUsedAt: 0,
    };
  }

  _rolloverIfNeeded(state) {
    const todayPt = getPacificDateString(new Date(this.nowFn()));
    if (!state || typeof state !== 'object' || !state.quotaVersion || Number(state.quotaVersion) < 2) {
      return { quotaVersion: 2, ptDate: todayPt, rrIndex: {}, modelRrIndex: {}, stats: {} };
    }
    const next = {
      quotaVersion: 2,
      ptDate: state.ptDate || todayPt,
      rrIndex: state.rrIndex && typeof state.rrIndex === 'object' ? { ...state.rrIndex } : {},
      modelRrIndex:
        state.modelRrIndex && typeof state.modelRrIndex === 'object' ? { ...state.modelRrIndex } : {},
      stats: state.stats && typeof state.stats === 'object' ? { ...state.stats } : {},
    };

    if (next.ptDate !== todayPt) {
      next.ptDate = todayPt;
      for (const pairKey of Object.keys(next.stats)) {
        const entry = next.stats[pairKey] || {};
        next.stats[pairKey] = {
          ...this._emptyStat(),
          invalid: Boolean(entry.invalid),
          lastError: entry.invalid ? entry.lastError || '' : '',
        };
      }
    }
    return next;
  }

  _loadAndRollover() {
    const raw = gmGet(STORAGE_KEYS.QUOTA, null);
    let parsed = raw;
    if (typeof raw === 'string') {
      try {
        parsed = JSON.parse(raw);
      } catch (_) {
        parsed = null;
      }
    }
    const needsMigration = Boolean(
      parsed && typeof parsed === 'object' && (!parsed.quotaVersion || Number(parsed.quotaVersion) < 2)
    );
    const next = this._rolloverIfNeeded(parsed);
    if (needsMigration) {
      gmSet(STORAGE_KEYS.QUOTA, next);
    }
    return next;
  }

  ensureToday() {
    const todayPt = getPacificDateString(new Date(this.nowFn()));
    if (this.state.ptDate !== todayPt) {
      this.state = this._rolloverIfNeeded(this.state);
      this.save();
    }
    return todayPt;
  }

  getPairKey(keyId, modelId) {
    return `${keyId}::${modelId}`;
  }

  getStat(keyId, modelId) {
    this.ensureToday();
    const pk = this.getPairKey(keyId, modelId);
    if (!this.state.stats[pk]) {
      this.state.stats[pk] = this._emptyStat();
    }
    return this.state.stats[pk];
  }

  getRrIndex(modelId) {
    this.ensureToday();
    return Number(this.state.rrIndex[modelId]) || 0;
  }

  setRrIndex(modelId, idx) {
    this.ensureToday();
    this.state.rrIndex[modelId] = idx;
  }

  getModelRrIndex(poolKey) {
    this.ensureToday();
    return Number((this.state.modelRrIndex && this.state.modelRrIndex[poolKey]) || 0);
  }

  setModelRrIndex(poolKey, idx) {
    this.ensureToday();
    if (!this.state.modelRrIndex || typeof this.state.modelRrIndex !== 'object') {
      this.state.modelRrIndex = {};
    }
    this.state.modelRrIndex[poolKey] = idx;
  }

  recordSuccess(keyId, modelId) {
    const stat = this.getStat(keyId, modelId);
    stat.requestsToday += 1;
    stat.consecutive429 = 0;
    stat.rpmCooldownUntil = 0;
    stat.lastError = '';
    stat.lastUsedAt = this.nowFn();
    this.save();
  }

  recordRpmCooldown(keyId, modelId, cooldownMs, errMsg) {
    const now = this.nowFn();
    const stat = this.getStat(keyId, modelId);
    if (now - (stat.last429At || 0) <= 180000) {
      stat.consecutive429 = (stat.consecutive429 || 0) + 1;
    } else {
      stat.consecutive429 = 1;
    }
    stat.last429At = now;
    stat.rpmCooldownUntil = Math.max(stat.rpmCooldownUntil || 0, now + cooldownMs);
    stat.lastError = errMsg || 'Rate limit (RPM)';
    stat.lastUsedAt = now;
    this.save();
  }

  recordRpdExhausted(keyId, modelId, errMsg) {
    const ptDate = this.ensureToday();
    const stat = this.getStat(keyId, modelId);
    stat.rpdExhaustedDate = ptDate;
    stat.rpmCooldownUntil = 0;
    stat.lastError = errMsg || 'Daily quota (RPD) reached';
    stat.lastUsedAt = this.nowFn();
    this.save();
  }

  recordTransientError(keyId, modelId, cooldownMs, errMsg) {
    const now = this.nowFn();
    const stat = this.getStat(keyId, modelId);
    stat.rpmCooldownUntil = Math.max(stat.rpmCooldownUntil || 0, now + cooldownMs);
    stat.lastError = errMsg || 'Temporary error';
    stat.lastUsedAt = now;
    this.save();
  }

  markKeyInvalid(keyId, knownModelIds, errMsg) {
    this.ensureToday();
    const models = new Set(knownModelIds || []);
    for (const pk of Object.keys(this.state.stats)) {
      if (pk.startsWith(`${keyId}::`)) {
        models.add(pk.slice(keyId.length + 2));
      }
    }
    for (const modelId of models) {
      const stat = this.getStat(keyId, modelId);
      stat.invalid = true;
      stat.lastError = errMsg || 'Invalid API key';
    }
    this.save();
  }

  clearKeyInvalid(keyIds) {
    this.ensureToday();
    const activeSet = new Set(keyIds);
    for (const pk of Object.keys(this.state.stats)) {
      const sep = pk.indexOf('::');
      const keyId = sep >= 0 ? pk.slice(0, sep) : pk;
      if (!activeSet.has(keyId)) {
        delete this.state.stats[pk];
      } else {
        const stat = this.state.stats[pk];
        stat.invalid = false;
        stat.rpmCooldownUntil = 0;
        stat.rpdExhaustedDate = null;
        stat.consecutive429 = 0;
        stat.lastError = '';
      }
    }
    gmSet(STORAGE_KEYS.QUOTA, this.state);
  }

  resetAll() {
    const ptDate = getPacificDateString(new Date(this.nowFn()));
    this.state = { quotaVersion: 2, ptDate, rrIndex: {}, modelRrIndex: {}, stats: {} };
    gmSet(STORAGE_KEYS.QUOTA, this.state);
  }

  save() {
    this.ensureToday();
    const freshRaw = gmGet(STORAGE_KEYS.QUOTA, null);
    let fresh = freshRaw;
    if (typeof freshRaw === 'string') {
      try {
        fresh = JSON.parse(freshRaw);
      } catch (_) {
        fresh = null;
      }
    }
    fresh = this._rolloverIfNeeded(fresh);

    if (fresh.ptDate === this.state.ptDate) {
      const mergedStats = { ...fresh.stats };
      for (const pk of Object.keys(this.state.stats)) {
        const local = this.state.stats[pk];
        const remote = mergedStats[pk];
        if (!remote) {
          mergedStats[pk] = { ...local };
        } else {
          mergedStats[pk] = {
            requestsToday: Math.max(local.requestsToday || 0, remote.requestsToday || 0),
            rpmCooldownUntil: Math.max(local.rpmCooldownUntil || 0, remote.rpmCooldownUntil || 0),
            rpdExhaustedDate:
              local.rpdExhaustedDate === this.state.ptDate ||
              remote.rpdExhaustedDate === this.state.ptDate
                ? this.state.ptDate
                : null,
            invalid: Boolean(local.invalid || remote.invalid),
            consecutive429: Math.max(local.consecutive429 || 0, remote.consecutive429 || 0),
            last429At: Math.max(local.last429At || 0, remote.last429At || 0),
            lastError: local.lastUsedAt >= (remote.lastUsedAt || 0) ? local.lastError : remote.lastError,
            lastUsedAt: Math.max(local.lastUsedAt || 0, remote.lastUsedAt || 0),
          };
        }
      }
      this.state.stats = mergedStats;
      this.state.modelRrIndex = {
        ...(fresh.modelRrIndex && typeof fresh.modelRrIndex === 'object' ? fresh.modelRrIndex : {}),
        ...(this.state.modelRrIndex && typeof this.state.modelRrIndex === 'object'
          ? this.state.modelRrIndex
          : {}),
      };
    }

    gmSet(STORAGE_KEYS.QUOTA, this.state);
  }
}

export class TranslationCache {
  constructor(getMaxEntries) {
    this.getMaxEntries = typeof getMaxEntries === 'function' ? getMaxEntries : () => 2000;
    this.map = null;
    this.dirty = false;
    this.saveTimer = null;
  }

  _ensureLoaded() {
    if (this.map !== null) return;
    this.map = new Map();
    const raw = gmGet(STORAGE_KEYS.CACHE, null);
    let entries = raw;
    if (typeof raw === 'string') {
      try {
        entries = JSON.parse(raw);
      } catch (_) {
        entries = null;
      }
    }
    if (Array.isArray(entries)) {
      for (const pair of entries) {
        if (Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string' && typeof pair[1] === 'string') {
          this.map.set(pair[0], pair[1]);
        }
      }
    }
    this._evictIfNeeded();
  }

  _makeKey(targetLang, style, sourceText) {
    return `${targetLang}|${style}|${hashPair(sourceText)}|${sourceText.length}`;
  }

  _evictIfNeeded() {
    const max = Math.max(100, this.getMaxEntries());
    while (this.map.size > max) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey === undefined) break;
      this.map.delete(oldestKey);
    }
  }

  get(targetLang, style, sourceText) {
    this._ensureLoaded();
    const k = this._makeKey(targetLang, style, sourceText);
    if (!this.map.has(k)) return null;
    const val = this.map.get(k);
    // LRU promotion
    this.map.delete(k);
    this.map.set(k, val);
    return val;
  }

  set(targetLang, style, sourceText, translatedText) {
    this._ensureLoaded();
    const k = this._makeKey(targetLang, style, sourceText);
    if (this.map.has(k)) {
      this.map.delete(k);
    }
    this.map.set(k, translatedText);
    this._evictIfNeeded();
    this._scheduleSave();
  }

  _scheduleSave() {
    this.dirty = true;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flush();
    }, 1500);
  }

  flush() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (!this.dirty || this.map === null) return;
    this._evictIfNeeded();
    gmSet(STORAGE_KEYS.CACHE, Array.from(this.map.entries()));
    this.dirty = false;
  }

  size() {
    this._ensureLoaded();
    return this.map.size;
  }

  clear() {
    this.map = new Map();
    this.dirty = false;
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    gmDelete(STORAGE_KEYS.CACHE);
  }
}
