import { STORAGE_KEYS } from '../constants.js';
import { getPacificDateString, gmGet, gmSet } from '../utils.js';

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
      this.state.rrIndex = {
        ...(fresh.rrIndex && typeof fresh.rrIndex === 'object' ? fresh.rrIndex : {}),
        ...(this.state.rrIndex && typeof this.state.rrIndex === 'object'
          ? this.state.rrIndex
          : {}),
      };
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
