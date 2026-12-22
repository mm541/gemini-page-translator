import { DEFAULT_PROVIDER_ID, resolveModelProvider } from '../providers/index.js';
import {
  OPENAI_COMPAT_PROVIDER_ID,
  doesVaultKeyMatchOpenAiHost,
} from '../providers/openai-compat.js';
import { deriveKeyId } from '../core/utils.js';

function gcd(a, b) {
  let x = Math.abs(a) || 1;
  let y = Math.abs(b) || 1;
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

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

  clearUnavailableModels(modelIds = null) {
    if (!modelIds) {
      this.unavailableModels.clear();
      return;
    }
    for (const id of modelIds) {
      this.unavailableModels.delete(id);
    }
  }

  acquireSlot(attemptedPairs = new Set(), rpmWaitPairs = new Set()) {
    const cfg = this.configStore.get();
    const keys = Array.isArray(cfg.apiKeys) ? cfg.apiKeys : [];
    const oaiCfg = (cfg && cfg.openaiCompat) || {};
    const hasOpenAiBase = Boolean(oaiCfg.baseUrl);
    const hasOpenAiModel = Boolean(oaiCfg.modelId);

    if (cfg.modelPreset === 'openai' && (!hasOpenAiBase || !hasOpenAiModel)) {
      return { error: 'OPENAI_NOT_CONFIGURED' };
    }
    if (keys.length === 0 && !hasOpenAiBase) {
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
    let hasMatchingKey = false;
    let hasNonInvalidKey = false;
    let hasNonRpdExhausted = false;

    const getProviderKeys = (modelId, tierProvider) => {
      const providerId = tierProvider || resolveModelProvider(modelId, cfg.knownModels);
      let matched = keys.filter((k) => (k.provider || DEFAULT_PROVIDER_ID) === providerId);
      if (providerId === OPENAI_COMPAT_PROVIDER_ID) {
        const extraRaw = typeof oaiCfg.apiKey === 'string' ? oaiCfg.apiKey : '';
        const endpointKeys = [];
        const seen = new Set();
        for (const part of extraRaw.split(/[\r\n,]+/)) {
          const clean = part.trim();
          if (clean && !seen.has(clean)) {
            seen.add(clean);
            endpointKeys.push({
              id: deriveKeyId(clean),
              key: clean,
              label: 'Custom Endpoint',
              provider: OPENAI_COMPAT_PROVIDER_ID,
            });
          }
        }
        // Only send explicit endpoint keys when provided; otherwise only send Vault keys whose prefix matches the configured host
        if (endpointKeys.length > 0) {
          matched = endpointKeys;
        } else {
          matched = matched.filter((k) => doesVaultKeyMatchOpenAiHost(k.key, oaiCfg.baseUrl));
        }
        if (matched.length === 0 && hasOpenAiBase) {
          matched.push({
            id: 'k_openai_local',
            key: '',
            label: 'Local / No-Key',
            provider: OPENAI_COMPAT_PROVIDER_ID,
          });
        }
      }
      return matched;
    };

    const isKeyInFlight = (keyId) => {
      const prefix = `${keyId}::`;
      for (const pk of this.inFlightPairs) {
        if (pk.startsWith(prefix)) return true;
      }
      return false;
    };

    for (let tierIndex = 0; tierIndex < tiers.length; tierIndex++) {
      const tier = tiers[tierIndex];
      const models = Array.isArray(tier.models) ? tier.models : [];
      if (models.length === 0) continue;

      if (tier.mode === 'alternate' && models.length > 1) {
        let keyPoolCount = 1;
        for (const m of models) {
          const pkList = getProviderKeys(m, tier.provider);
          if (pkList.length > 0) {
            keyPoolCount = pkList.length;
            break;
          }
        }
        const modelCount = models.length;
        const step = this.quotaStore.getModelRrIndex(tier.poolKey);
        const g = gcd(keyPoolCount, modelCount);
        const lcm = (keyPoolCount * modelCount) / g;
        const shift = g > 1 ? Math.floor((step % (keyPoolCount * modelCount)) / lcm) : 0;
        const startModelIdx = (step + shift) % modelCount;
        const startKeyIdx = step % keyPoolCount;

        // Pass 0: idle key & active rotation; Pass 1: idle (key, model) pair; Pass 2: any healthy pair
        for (let pass = 0; pass < 3; pass++) {
          for (let mOffset = 0; mOffset < modelCount; mOffset++) {
            const modelIdx = (startModelIdx + mOffset) % modelCount;
            const modelId = models[modelIdx];
            if (this.unavailableModels.has(modelId)) continue;
            hasAvailableModel = true;

            const providerId = tier.provider || resolveModelProvider(modelId, cfg.knownModels);
            const providerKeys = getProviderKeys(modelId, tier.provider);
            if (providerKeys.length === 0) continue;
            hasMatchingKey = true;

            const pKeyStart = startKeyIdx % providerKeys.length;
            for (let kOffset = 0; kOffset < providerKeys.length; kOffset++) {
              const idx = (pKeyStart + kOffset) % providerKeys.length;
              const keyObj = providerKeys[idx];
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

              if (pass === 0 && isKeyInFlight(keyObj.id)) continue;
              if (pass === 1 && this.inFlightPairs.has(pairKey)) continue;

              this.quotaStore.setRrIndex(modelId, (idx + 1) % providerKeys.length);
              this.quotaStore.setModelRrIndex(tier.poolKey, (step + 1) % (keyPoolCount * modelCount));
              this.inFlightPairs.add(pairKey);
              return { keyObj, modelId, providerId, pairKey, tierIndex, tierMode: 'alternate' };
            }
          }
        }
      } else {
        for (const modelId of models) {
          if (this.unavailableModels.has(modelId)) continue;
          hasAvailableModel = true;

          const providerId = tier.provider || resolveModelProvider(modelId, cfg.knownModels);
          const providerKeys = getProviderKeys(modelId, tier.provider);
          if (providerKeys.length === 0) continue;
          hasMatchingKey = true;

          const startIdx = this.quotaStore.getRrIndex(modelId) % providerKeys.length;

          // Pass 0: prefer completely idle keys; Pass 1: idle (key, model) pairs; Pass 2: allow busy healthy keys
          for (let pass = 0; pass < 3; pass++) {
            for (let offset = 0; offset < providerKeys.length; offset++) {
              const idx = (startIdx + offset) % providerKeys.length;
              const keyObj = providerKeys[idx];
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

              if (pass === 0 && isKeyInFlight(keyObj.id)) continue;
              if (pass === 1 && this.inFlightPairs.has(pairKey)) continue;

              this.quotaStore.setRrIndex(modelId, (idx + 1) % providerKeys.length);
              this.inFlightPairs.add(pairKey);
              return { keyObj, modelId, providerId, pairKey, tierIndex, tierMode: 'waterfall' };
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
    if (!hasMatchingKey) {
      return { error: 'NO_KEYS' };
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
