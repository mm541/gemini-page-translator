import { DEFAULT_KNOWN_MODELS } from './constants.js';

export class KeyModelScheduler {
  constructor(configStore, quotaStore, nowFn = () => Date.now()) {
    this.configStore = configStore;
    this.quotaStore = quotaStore;
    this.nowFn = nowFn;
    this.inFlightPairs = new Set();
    this.unavailableModels = new Set(); // session-level 404 / unsupported
  }

  markModelUnavailable(modelId) {
    this.unavailableModels.add(modelId);
  }

  acquireSlot(attemptedPairs = new Set(), rpmWaitPairs = new Set()) {
    const cfg = this.configStore.get();
    const keys = cfg.apiKeys;
    if (!keys || keys.length === 0) {
      return { error: 'NO_KEYS' };
    }

    const tiers =
      typeof this.configStore.getActiveModelTiers === 'function'
        ? this.configStore.getActiveModelTiers()
        : [{ mode: 'waterfall', poolKey: 'default', models: this.configStore.getActiveModelChain() }];
    const ptDate = this.quotaStore.ensureToday();
    const now = this.nowFn();
    let minCooldownUntil = Infinity;
    let hasAvailableModel = false;
    let hasNonInvalidKey = false;
    let hasNonRpdExhausted = false;

    for (let tierIndex = 0; tierIndex < tiers.length; tierIndex++) {
      const tier = tiers[tierIndex];
      const models = Array.isArray(tier.models) ? tier.models : [];
      if (models.length === 0) continue;

      if (tier.mode === 'alternate' && models.length > 1) {
        const startModelIdx = this.quotaStore.getModelRrIndex(tier.poolKey) % models.length;

        // Pass 1: prefer (key, model) pairs not currently inFlight so parallel batches fan across models
        for (let pass = 0; pass < 2; pass++) {
          for (let mOffset = 0; mOffset < models.length; mOffset++) {
            const modelIdx = (startModelIdx + mOffset) % models.length;
            const modelId = models[modelIdx];
            if (this.unavailableModels.has(modelId)) continue;
            hasAvailableModel = true;

            const startKeyIdx = this.quotaStore.getRrIndex(modelId) % keys.length;
            for (let kOffset = 0; kOffset < keys.length; kOffset++) {
              const idx = (startKeyIdx + kOffset) % keys.length;
              const keyObj = keys[idx];
              const pairKey = this.quotaStore.getPairKey(keyObj.id, modelId);

              const stat = this.quotaStore.getStat(keyObj.id, modelId);
              if (stat.invalid) continue;
              hasNonInvalidKey = true;

              if (stat.rpdExhaustedDate === ptDate) continue;
              hasNonRpdExhausted = true;

              if (stat.rpmCooldownUntil > now) {
                if (!attemptedPairs.has(pairKey) || rpmWaitPairs.has(pairKey)) {
                  if (stat.rpmCooldownUntil < minCooldownUntil) {
                    minCooldownUntil = stat.rpmCooldownUntil;
                  }
                }
                continue;
              }

              if (attemptedPairs.has(pairKey)) continue;

              if (pass === 0 && this.inFlightPairs.has(pairKey)) {
                continue;
              }

              this.quotaStore.setRrIndex(modelId, (idx + 1) % keys.length);
              this.quotaStore.setModelRrIndex(tier.poolKey, (modelIdx + 1) % models.length);
              this.inFlightPairs.add(pairKey);
              return { keyObj, modelId, pairKey, tierIndex, tierMode: 'alternate' };
            }
          }
        }
      } else {
        for (const modelId of models) {
          if (this.unavailableModels.has(modelId)) continue;
          hasAvailableModel = true;

          const startIdx = this.quotaStore.getRrIndex(modelId) % keys.length;

          // Pass 1: prefer keys not currently inFlight for this model; Pass 2: allow busy healthy keys
          for (let pass = 0; pass < 2; pass++) {
            for (let offset = 0; offset < keys.length; offset++) {
              const idx = (startIdx + offset) % keys.length;
              const keyObj = keys[idx];
              const pairKey = this.quotaStore.getPairKey(keyObj.id, modelId);

              const stat = this.quotaStore.getStat(keyObj.id, modelId);
              if (stat.invalid) continue;
              hasNonInvalidKey = true;

              if (stat.rpdExhaustedDate === ptDate) continue;
              hasNonRpdExhausted = true;

              if (stat.rpmCooldownUntil > now) {
                if (!attemptedPairs.has(pairKey) || rpmWaitPairs.has(pairKey)) {
                  if (stat.rpmCooldownUntil < minCooldownUntil) {
                    minCooldownUntil = stat.rpmCooldownUntil;
                  }
                }
                continue;
              }

              if (attemptedPairs.has(pairKey)) continue;

              if (pass === 0 && this.inFlightPairs.has(pairKey)) {
                continue;
              }

              this.quotaStore.setRrIndex(modelId, (idx + 1) % keys.length);
              this.inFlightPairs.add(pairKey);
              return { keyObj, modelId, pairKey, tierIndex, tierMode: 'waterfall' };
            }
          }
        }
      }
    }

    if (minCooldownUntil < Infinity) {
      return { waitMs: Math.max(500, minCooldownUntil - now) };
    }
    if (!hasAvailableModel) {
      return { error: 'ALL_UNAVAILABLE' };
    }
    if (!hasNonInvalidKey) {
      return { error: 'ALL_INVALID' };
    }
    if (!hasNonRpdExhausted) {
      return { error: 'ALL_RPD_EXHAUSTED' };
    }
    return { error: 'ALL_ATTEMPTED' };
  }

  releaseSlot(pairKey) {
    if (pairKey) {
      this.inFlightPairs.delete(pairKey);
    }
  }
}

export function resolveThinkingConfig(modelId, knownModels = DEFAULT_KNOWN_MODELS, sessionOverrides = {}) {
  const override = sessionOverrides[modelId];
  if (override === 'NONE') return null;
  if (override === 'LOW') return { thinkingLevel: 'LOW' };
  if (override === 'MINIMAL') return { thinkingLevel: 'MINIMAL' };

  const meta = (knownModels || []).find((m) => m.id === modelId);
  if (meta && meta.thinkingLevel) {
    if (meta.thinkingLevel === 'NONE') return null;
    if (meta.thinkingLevel === 'BUDGET_0') return { thinkingBudget: 0 };
    return { thinkingLevel: meta.thinkingLevel };
  }

  const lower = String(modelId || '').toLowerCase();
  if (lower.startsWith('gemma-4')) {
    return { thinkingLevel: 'MINIMAL' };
  }
  if (lower.startsWith('gemma-')) {
    return null;
  }
  if (lower.includes('flash-lite')) {
    return { thinkingLevel: 'MINIMAL' };
  }
  if (lower.includes('gemini-2.5')) {
    return { thinkingBudget: 0 };
  }
  if (lower.includes('gemini-3') || lower.includes('gemini-4')) {
    return { thinkingLevel: 'LOW' };
  }
  return null;
}

export const SAFETY_BLOCK_REASONS = new Set([
  'SAFETY',
  'PROHIBITED_CONTENT',
  'BLOCKLIST',
  'RECITATION',
]);

export function extractResponseText(data) {
  const candidate = data && Array.isArray(data.candidates) ? data.candidates[0] : null;
  const blockReason = data && data.promptFeedback && data.promptFeedback.blockReason;
  if (!candidate) {
    if (blockReason) {
      const e = new Error(`Blocked by Gemini safety filter (${blockReason})`);
      e.isSafetyBlock = true;
      throw e;
    }
    throw new Error('Gemini returned no candidates.');
  }
  const finishReason = candidate.finishReason || '';
  const parts = candidate.content && Array.isArray(candidate.content.parts)
    ? candidate.content.parts
    : [];

  const text = parts
    .filter((p) => p && !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('');

  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned && SAFETY_BLOCK_REASONS.has(finishReason)) {
    const e = new Error(`Blocked by Gemini filter (${finishReason})`);
    e.isSafetyBlock = true;
    throw e;
  }

  return { text: cleaned, finishReason };
}

export function classify429Error(errJson, errMsg) {
  const details = errJson && errJson.error && Array.isArray(errJson.error.details)
    ? errJson.error.details
    : [];
  let sawRpm = false;
  for (const d of details) {
    const violations = d && Array.isArray(d.violations) ? d.violations : [];
    for (const v of violations) {
      const desc = `${(v && v.quotaId) || ''} ${(v && v.quotaMetric) || ''}`;
      if (/PerDay|RequestsPerDay/i.test(desc)) return 'RPD';
      if (/PerMinute|RequestsPerMinute|TokensPerMinute/i.test(desc)) sawRpm = true;
    }
  }
  if (sawRpm) return 'RPM';

  const msg = String(errMsg || '');
  if (
    /RequestsPerDay|PerDay|daily\s+(?:limit|quota)|per\s+day/i.test(msg) &&
    !/PerMinute|per\s+minute/i.test(msg)
  ) {
    return 'RPD';
  }
  return 'RPM';
}

export function parseRetryDelayMs(errJson, headersStr) {
  // 1. Check Gemini RetryInfo details
  const details = errJson && errJson.error && Array.isArray(errJson.error.details)
    ? errJson.error.details
    : [];
  for (const d of details) {
    if (d && typeof d.retryDelay === 'string') {
      const m = d.retryDelay.match(/^(\d+(?:\.\d+)?)s$/i);
      if (m) return Math.max(5000, Math.ceil(parseFloat(m[1]) * 1000) + 1000);
    }
  }
  // 2. Check Retry-After header
  if (typeof headersStr === 'string') {
    const m = headersStr.match(/retry-after:\s*(\d+)/i);
    if (m) return Math.max(5000, parseInt(m[1], 10) * 1000 + 1000);
  }
  return 62000;
}

async function fetchRequestPromise(opts) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timedOut = false;
  let aborted = false;
  const timer = setTimeout(() => {
    timedOut = true;
    if (ctrl) ctrl.abort();
  }, opts.timeout || 60000);

  const onExternalAbort = () => {
    aborted = true;
    if (ctrl) ctrl.abort();
  };
  if (opts.signal) {
    if (opts.signal.aborted) {
      clearTimeout(timer);
      const e = new Error('Aborted');
      e.isAbort = true;
      throw e;
    }
    opts.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(opts.url, {
      method: opts.method || 'POST',
      headers: opts.headers || {},
      body: opts.data,
      signal: ctrl ? ctrl.signal : undefined,
      mode: 'cors',
      credentials: 'omit',
    });
    const responseText = await res.text();
    const retryAfter = res.headers && typeof res.headers.get === 'function' ? res.headers.get('retry-after') : null;
    const responseHeaders = retryAfter ? `retry-after: ${retryAfter}` : '';
    return { status: res.status, responseText, responseHeaders };
  } catch (err) {
    if (aborted || (opts.signal && opts.signal.aborted)) {
      const e = new Error('Aborted');
      e.isAbort = true;
      throw e;
    }
    if (timedOut) {
      const e = new Error('Request timed out');
      e.isTimeout = true;
      throw e;
    }
    const e = new Error((err && err.message) || 'Network error');
    e.isNetwork = true;
    throw e;
  } finally {
    clearTimeout(timer);
    if (opts.signal) {
      opts.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function gmRequestPromise(opts) {
  const canFetchFallback =
    opts &&
    opts.allowFetchFallback !== false &&
    typeof fetch === 'function' &&
    /^https:\/\/generativelanguage\.googleapis\.com\//.test(String(opts.url || ''));

  if (typeof GM_xmlhttpRequest !== 'function') {
    if (canFetchFallback) {
      return fetchRequestPromise(opts);
    }
    return Promise.reject(new Error('GM_xmlhttpRequest is unavailable.'));
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let aborted = false;
    let watchdogTimer = null;
    let onAbort = null;
    let req = null;

    const cleanup = () => {
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (opts.signal && onAbort) {
        opts.signal.removeEventListener('abort', onAbort);
      }
    };

    const settleResolve = (val) => {
      if (settled || aborted) return;
      settled = true;
      cleanup();
      resolve(val);
    };

    const settleReject = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const tryFallbackOrReject = (err) => {
      if (settled || aborted) return;
      if (canFetchFallback) {
        settled = true;
        cleanup();
        fetchRequestPromise(opts).then(resolve, reject);
        return;
      }
      settleReject(err);
    };

    const timeoutMs = opts.timeout || 60000;

    if (opts.signal) {
      onAbort = () => {
        if (settled) return;
        aborted = true;
        try {
          if (req && typeof req.abort === 'function') req.abort();
        } catch (_) {
          // Ignore
        }
        const e = new Error('Aborted');
        e.isAbort = true;
        settleReject(e);
      };
      if (opts.signal.aborted) {
        onAbort();
        return;
      }
      opts.signal.addEventListener('abort', onAbort, { once: true });
    }

    req = GM_xmlhttpRequest({
      method: opts.method || 'POST',
      url: opts.url,
      headers: opts.headers || {},
      data: opts.data,
      timeout: timeoutMs,
      onload: (res) => {
        settleResolve(res);
      },
      onerror: (err) => {
        const e = new Error((err && err.error) || 'Network error');
        e.isNetwork = true;
        tryFallbackOrReject(e);
      },
      ontimeout: () => {
        const e = new Error('Request timed out');
        e.isTimeout = true;
        settleReject(e);
      },
    });

    if (!settled) {
      watchdogTimer = setTimeout(() => {
        if (settled) return;
        try {
          if (req && typeof req.abort === 'function') req.abort();
        } catch (_) {
          // Ignore
        }
        const e = new Error('Request timed out');
        e.isTimeout = true;
        settleReject(e);
      }, timeoutMs + 1500);
    }
  });
}
