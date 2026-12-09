import { DEFAULT_PROVIDER_ID, resolveModelProvider } from '../providers/index.js';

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
    let hasMatchingKey = false;
    let hasNonInvalidKey = false;
    let hasNonRpdExhausted = false;

    const getProviderKeys = (modelId) => {
      const providerId = resolveModelProvider(modelId, cfg.knownModels);
      return keys.filter((k) => (k.provider || DEFAULT_PROVIDER_ID) === providerId);
    };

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

            const providerKeys = getProviderKeys(modelId);
            if (providerKeys.length === 0) continue;
            hasMatchingKey = true;

            const startKeyIdx = this.quotaStore.getRrIndex(modelId) % providerKeys.length;
            for (let kOffset = 0; kOffset < providerKeys.length; kOffset++) {
              const idx = (startKeyIdx + kOffset) % providerKeys.length;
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

              if (pass === 0 && this.inFlightPairs.has(pairKey)) {
                continue;
              }

              this.quotaStore.setRrIndex(modelId, (idx + 1) % providerKeys.length);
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

          const providerKeys = getProviderKeys(modelId);
          if (providerKeys.length === 0) continue;
          hasMatchingKey = true;

          const startIdx = this.quotaStore.getRrIndex(modelId) % providerKeys.length;

          // Pass 1: prefer keys not currently inFlight for this model; Pass 2: allow busy healthy keys
          for (let pass = 0; pass < 2; pass++) {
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

              if (pass === 0 && this.inFlightPairs.has(pairKey)) {
                continue;
              }

              this.quotaStore.setRrIndex(modelId, (idx + 1) % providerKeys.length);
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
