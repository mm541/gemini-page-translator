import { GEMINI_API_BASE, DEFAULT_KNOWN_MODELS } from './constants.js';
import {
  resolveThinkingConfig,
  extractResponseText,
  classify429Error,
  parseRetryDelayMs,
  gmRequestPromise,
} from './scheduler.js';

export class GeminiClient {
  constructor(configStore, quotaStore, scheduler, requestFn = gmRequestPromise) {
    this.configStore = configStore;
    this.quotaStore = quotaStore;
    this.scheduler = scheduler;
    this.requestFn = requestFn;
    this.thinkingOverrides = {};
    this.omitMaxOutputTokens = new Set();
    this.omitSafetySettings = new Set();
    this.omitSystemInstruction = new Set();
    this.omitResponseSchema = new Set();
    this.lastModelUsed = null;
    this.lastTierIndex = null;
  }

  _buildSystemInstruction(targetLang, style, customPrompt, pageTitle = '') {
    let styleDesc = 'Translate naturally, accurately, and idiomatically into the target language.';
    if (style === 'literal') {
      styleDesc = 'Translate closely and faithfully to the source wording while staying grammatically valid.';
    } else if (style === 'concise') {
      styleDesc = 'Translate concisely and clearly, keeping UI labels and prose tight.';
    }

    const lines = [
      `You are a precise webpage translator. Target language: ${targetLang}.`,
      styleDesc,
      'Rules:',
      '1. Return JSON matching the requested schema: {"translations":[{"id":<int>,"text":<string>}, ...]}. Return every input item\'s exact id once and do not invent extra items.',
      '2. Preserve numbered XML-like placeholders EXACTLY as written: <0>...</0>, <1>...</1>, and self-closing <2/>.',
      '   - Keep every opening/closing tag pair and self-closing tag intact. You may reorder <n>...</n> spans inside the sentence for natural target-language grammar.',
      '   - Never drop self-closing <n/> tags, and do not add spaces inside tag brackets (write <2/>, not <2 />).',
      '   - Keep &lt;, &gt;, and &amp; entity escaping in plain text if present.',
      '3. Keep brand names, code identifiers, URLs, numbers, and symbols accurate. Preserve leading/trailing whitespace if any.',
      '   - Preserve any LaTeX or math expressions verbatim (e.g. [latex]...[/latex], $$...$$, $...$, \\(...\\)).',
      '4. If an item is already in the target language or untranslatable, return it unchanged.',
    ];
    if (pageTitle && String(pageTitle).trim()) {
      lines.push(
        `Page context title (for context only — do NOT add it to translations): ${String(pageTitle).trim().slice(0, 140)}`
      );
    }
    if (customPrompt && customPrompt.trim()) {
      lines.push(`Additional user instruction: ${customPrompt.trim()}`);
    }
    return lines.join('\n');
  }

  _buildPayload(items, pageTitle, modelId) {
    const cfg = this.configStore.get();
    const sysText = this._buildSystemInstruction(
      cfg.targetLang,
      cfg.style,
      cfg.customPrompt,
      pageTitle
    );
    const userPayloadText = JSON.stringify({
      items: items.map((it) => ({ id: it.id, text: it.text })),
    });

    const generationConfig = {
      temperature: 0.2,
    };

    if (!this.omitResponseSchema.has(modelId)) {
      generationConfig.responseMimeType = 'application/json';
      generationConfig.responseSchema = {
        type: 'OBJECT',
        properties: {
          translations: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'INTEGER' },
                text: { type: 'STRING' },
              },
              required: ['id', 'text'],
            },
          },
        },
        required: ['translations'],
      };
    }

    if (!this.omitMaxOutputTokens.has(modelId)) {
      generationConfig.maxOutputTokens = String(modelId || '').toLowerCase().startsWith('gemma-')
        ? 16384
        : 60000;
    }

    const thinkingCfg = resolveThinkingConfig(
      modelId,
      cfg.knownModels,
      this.thinkingOverrides
    );
    if (thinkingCfg) {
      generationConfig.thinkingConfig = thinkingCfg;
    }

    const body = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: this.omitSystemInstruction.has(modelId)
                ? `${sysText}\n\nTranslate this JSON payload and return ONLY valid JSON:\n${userPayloadText}`
                : userPayloadText,
            },
          ],
        },
      ],
      generationConfig,
    };

    if (!this.omitSystemInstruction.has(modelId)) {
      body.systemInstruction = {
        parts: [{ text: sysText }],
      };
    }

    if (!this.omitSafetySettings.has(modelId)) {
      body.safetySettings = [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
      ];
    }

    return body;
  }

  _mapResponseItems(list, origIds) {
    const count = origIds.length;
    const mapped = new Map();

    // Pass 1: exact 0..N-1 match
    for (const entry of list) {
      if (!entry || entry.id === undefined || typeof entry.text !== 'string') continue;
      const idx = Number(entry.id);
      if (Number.isInteger(idx) && idx >= 0 && idx < count && !mapped.has(origIds[idx])) {
        mapped.set(origIds[idx], entry.text);
      }
    }

    // Pass 2: 1-based ID fallback (1..N) if model shifted IDs by +1
    if (mapped.size < count && list.length > 0) {
      const oneBased = new Map();
      const allOneBased = list.every((entry) => {
        const id = entry && Number(entry.id);
        return Number.isInteger(id) && id >= 1 && id <= count;
      });
      if (allOneBased) {
        for (const entry of list) {
          if (!entry || typeof entry.text !== 'string') continue;
          const idx = Number(entry.id) - 1;
          if (!oneBased.has(origIds[idx])) {
            oneBased.set(origIds[idx], entry.text);
          }
        }
        if (oneBased.size > mapped.size) return oneBased;
      }
    }

    // Pass 3: positional fallback if exact count matches
    if (mapped.size < Math.ceil(count / 2) && list.length === count) {
      const positional = new Map();
      for (let idx = 0; idx < count; idx++) {
        const entry = list[idx];
        if (entry && typeof entry.text === 'string') {
          positional.set(origIds[idx], entry.text);
        }
      }
      if (positional.size > mapped.size) return positional;
    }

    return mapped;
  }

  async translateBatch(items, pageTitle, opts = {}) {
    if (!items || items.length === 0) return new Map();

    const { signal, onModelSwitch, onStatus } = opts;
    const attemptedPairs = new Set();
    const rpmWaitPairs = new Set();
    const maxAttempts = Math.max(8, (this.configStore.get().apiKeys.length || 1) * 5);
    let attempts = 0;
    let rpmWaitCount = 0;
    let lastFailureReason = '';

    // Always send contiguous 0-based IDs to Gemini, then map back to callers' IDs
    const origIds = items.map((it) => it.id);
    const wireItems = items.map((it, idx) => ({ id: idx, text: it.text }));

    while (attempts < maxAttempts) {
      if (signal && signal.aborted) {
        const e = new Error('Aborted');
        e.isAbort = true;
        throw e;
      }

      const slot = this.scheduler.acquireSlot(attemptedPairs, rpmWaitPairs);
      if (slot.error) {
        if (slot.error === 'NO_KEYS') {
          throw new Error('No Gemini API keys configured.');
        }
        if (lastFailureReason) {
          throw new Error(lastFailureReason);
        }
        if (slot.error === 'ALL_INVALID') {
          throw new Error('All API keys are marked invalid (401/403). Check or re-save keys in Settings.');
        }
        if (slot.error === 'ALL_RPD_EXHAUSTED') {
          throw new Error('All API keys reached daily quota (RPD) — resets midnight PT.');
        }
        throw new Error('No available Gemini models/keys. Check Settings → Keys & Models.');
      }

      if (slot.waitMs) {
        if (rpmWaitCount >= 2) {
          throw new Error(lastFailureReason || 'Rate limited (RPM). Please wait a few seconds and try again.');
        }
        rpmWaitCount += 1;
        const wait = Math.min(slot.waitMs, 15000);
        if (typeof onStatus === 'function') {
          onStatus(`Rate limited (RPM) — retrying in ${Math.ceil(wait / 1000)}s...`);
        }
        await new Promise((resolve, reject) => {
          const t = setTimeout(resolve, wait);
          if (signal) {
            signal.addEventListener(
              'abort',
              () => {
                clearTimeout(t);
                const e = new Error('Aborted');
                e.isAbort = true;
                reject(e);
              },
              { once: true }
            );
          }
        });
        for (const pk of rpmWaitPairs) attemptedPairs.delete(pk);
        rpmWaitPairs.clear();
        continue;
      }

      attempts += 1;
      const { keyObj, modelId, pairKey, tierIndex = 0, tierMode = 'waterfall' } = slot;
      const totalPairs = Math.max(
        1,
        (this.configStore.get().apiKeys.length || 1) * this.configStore.getActiveModelChain().length
      );
      const hasFallback = attemptedPairs.size + 1 < totalPairs;
      const requestTimeoutMs = hasFallback ? 25000 : 45000;

      try {
        const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(modelId)}:generateContent`;
        const payload = this._buildPayload(wireItems, pageTitle, modelId);

        const res = await this.requestFn({
          method: 'POST',
          url,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': keyObj.key,
          },
          data: JSON.stringify(payload),
          timeout: requestTimeoutMs,
          signal,
        });

        if (res.status >= 200 && res.status < 300) {
          const data = JSON.parse(res.responseText);

          const splitAndRetry = async (countSuccess = true) => {
            if (countSuccess) this.quotaStore.recordSuccess(keyObj.id, modelId);
            this.scheduler.releaseSlot(pairKey);
            const mid = Math.ceil(items.length / 2);
            const leftMap = await this.translateBatch(items.slice(0, mid), pageTitle, opts);
            const rightMap = await this.translateBatch(items.slice(mid), pageTitle, opts);
            return new Map([...leftMap, ...rightMap]);
          };

          let extracted;
          try {
            extracted = extractResponseText(data);
          } catch (extractErr) {
            if (extractErr && extractErr.isSafetyBlock) {
              console.warn('[Gemini Page Translator]', extractErr.message);
              if (items.length > 1) {
                return await splitAndRetry(false);
              }
              this.scheduler.releaseSlot(pairKey);
              return new Map();
            }
            throw extractErr;
          }

          const { text, finishReason } = extracted;

          if (finishReason === 'MAX_TOKENS' && items.length > 1) {
            return await splitAndRetry(true);
          }

          let parsed;
          try {
            parsed = JSON.parse(text);
          } catch (parseErr) {
            if (items.length > 1) {
              return await splitAndRetry(true);
            }
            throw parseErr;
          }

          const list = Array.isArray(parsed && parsed.translations)
            ? parsed.translations
            : Array.isArray(parsed)
              ? parsed
              : null;

          if (!list) {
            if (items.length > 1) {
              return await splitAndRetry(true);
            }
            throw new Error('Unexpected JSON schema in Gemini response.');
          }

          const map = this._mapResponseItems(list, origIds);

          this.quotaStore.recordSuccess(keyObj.id, modelId);
          const isSameAlternateTier = tierMode === 'alternate' && this.lastTierIndex === tierIndex;
          if (
            this.lastModelUsed &&
            this.lastModelUsed !== modelId &&
            !isSameAlternateTier &&
            typeof onModelSwitch === 'function'
          ) {
            onModelSwitch(this.lastModelUsed, modelId);
          }
          this.lastModelUsed = modelId;
          this.lastTierIndex = tierIndex;
          return map;
        }

        // Non-2xx HTTP response
        let errJson = null;
        try {
          errJson = JSON.parse(res.responseText || '{}');
        } catch (_) {
          errJson = null;
        }
        const errMsg = (errJson && errJson.error && errJson.error.message) || `HTTP ${res.status}`;
        lastFailureReason = `HTTP ${res.status} (${modelId}): ${errMsg}`;
        console.error('[Gemini Page Translator]', lastFailureReason);

        if (res.status === 429) {
          attemptedPairs.add(pairKey);
          const kind429 = classify429Error(errJson, errMsg);
          const meta = (this.configStore.get().knownModels || []).find((m) => m.id === modelId);
          const expectedRpd = (meta && meta.defaultRpd) || 20;
          const stat = this.quotaStore.getStat(keyObj.id, modelId);

          if (kind429 === 'RPD') {
            this.quotaStore.recordRpdExhausted(keyObj.id, modelId, errMsg);
          } else {
            const now = Date.now();
            const recentSecond429 =
              (stat.consecutive429 || 0) >= 1 && now - (stat.last429At || 0) <= 180000;
            if (recentSecond429 && (stat.requestsToday || 0) >= Math.max(15, expectedRpd - 2)) {
              this.quotaStore.recordRpdExhausted(keyObj.id, modelId, `${errMsg} (inferred RPD)`);
            } else {
              const retryMs = parseRetryDelayMs(errJson, res.responseHeaders || '');
              rpmWaitPairs.add(pairKey);
              this.quotaStore.recordRpmCooldown(keyObj.id, modelId, retryMs, errMsg);
            }
          }
          continue;
        }

        if (res.status === 400) {
          if (/API_KEY_INVALID|API key not valid/i.test(errMsg)) {
            attemptedPairs.add(pairKey);
            const modelIds = (this.configStore.get().knownModels || []).map((m) => m.id);
            this.quotaStore.markKeyInvalid(keyObj.id, modelIds, errMsg);
            continue;
          }
          if (/maxOutputTokens|max_output_tokens/i.test(errMsg) && !this.omitMaxOutputTokens.has(modelId)) {
            this.omitMaxOutputTokens.add(modelId);
            continue;
          }
          if (/safety|HARM_CATEGORY/i.test(errMsg) && !this.omitSafetySettings.has(modelId)) {
            this.omitSafetySettings.add(modelId);
            continue;
          }
          if (
            /system.?instruction|developer instruction/i.test(errMsg) &&
            !this.omitSystemInstruction.has(modelId)
          ) {
            this.omitSystemInstruction.add(modelId);
            continue;
          }
          if (
            /response.?schema|response.?mime|json mode|structured output/i.test(errMsg) &&
            !this.omitResponseSchema.has(modelId)
          ) {
            this.omitResponseSchema.add(modelId);
            continue;
          }
          if (/thinking/i.test(errMsg)) {
            const current = resolveThinkingConfig(
              modelId,
              this.configStore.get().knownModels,
              this.thinkingOverrides
            );
            if (current && current.thinkingLevel === 'MINIMAL') {
              this.thinkingOverrides[modelId] = modelId.startsWith('gemma-') ? 'NONE' : 'LOW';
              continue;
            }
            if (current) {
              this.thinkingOverrides[modelId] = 'NONE';
              continue;
            }
          }
          attemptedPairs.add(pairKey);
          this.scheduler.markModelUnavailable(modelId);
          continue;
        }

        if (res.status === 401 || res.status === 403) {
          attemptedPairs.add(pairKey);
          const modelIds = (this.configStore.get().knownModels || []).map((m) => m.id);
          this.quotaStore.markKeyInvalid(keyObj.id, modelIds, errMsg);
          continue;
        }

        if (res.status === 404) {
          attemptedPairs.add(pairKey);
          this.scheduler.markModelUnavailable(modelId);
          continue;
        }

        // 5xx or other transient status
        attemptedPairs.add(pairKey);
        const cooldownMs = res.status === 503 ? 30000 : 10000;
        this.quotaStore.recordTransientError(keyObj.id, modelId, cooldownMs, errMsg);
        if (res.status === 503 && attemptedPairs.size < totalPairs && typeof onStatus === 'function') {
          onStatus(`${modelId} busy — switching model...`);
        }
      } catch (err) {
        if (err && err.isAbort) throw err;
        lastFailureReason = (err && err.message) || 'Request failed';
        console.error('[Gemini Page Translator]', 'Request exception:', err);
        attemptedPairs.add(pairKey);
        const isSlowOrTimeout = Boolean(err && err.isTimeout);
        const cooldownMs = isSlowOrTimeout ? 30000 : 10000;
        this.quotaStore.recordTransientError(
          keyObj.id,
          modelId,
          cooldownMs,
          lastFailureReason
        );
        if (isSlowOrTimeout && attemptedPairs.size < totalPairs && typeof onStatus === 'function') {
          onStatus(`${modelId} slow — switching model...`);
        }
      } finally {
        this.scheduler.releaseSlot(pairKey);
      }
    }

    throw new Error(lastFailureReason || 'Failed to translate batch after retrying available keys and models.');
  }

  async fetchAvailableModels(apiKey) {
    const res = await this.requestFn({
      method: 'GET',
      url: `${GEMINI_API_BASE}/models?pageSize=100`,
      headers: {
        'x-goog-api-key': apiKey,
      },
      timeout: 20000,
    });

    if (res.status < 200 || res.status >= 300) {
      let msg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(res.responseText || '{}');
        if (parsed && parsed.error && parsed.error.message) msg = parsed.error.message;
      } catch (_) {
        // Ignore
      }
      throw new Error(msg);
    }

    const data = JSON.parse(res.responseText || '{}');
    const models = Array.isArray(data.models) ? data.models : [];
    const existingById = new Map(DEFAULT_KNOWN_MODELS.map((m) => [m.id, m]));

    const filtered = [];
    for (const m of models) {
      if (!m || typeof m.name !== 'string') continue;
      const methods = Array.isArray(m.supportedGenerationMethods)
        ? m.supportedGenerationMethods
        : [];
      if (!methods.includes('generateContent')) continue;
      if (!m.name.startsWith('models/gemini-') && !m.name.startsWith('models/gemma-')) continue;

      const id = m.name.slice('models/'.length);
      if (/(embedding|imagen|veo|tts|audio|aqa|robotics|computer-use)/i.test(id)) continue;

      const known = existingById.get(id);
      const isGemma = id.startsWith('gemma-');
      let thinkingLevel = known ? known.thinkingLevel : 'LOW';
      if (!known) {
        if (id.startsWith('gemma-4')) thinkingLevel = 'MINIMAL';
        else if (isGemma) thinkingLevel = 'NONE';
        else if (id.includes('flash-lite')) thinkingLevel = 'MINIMAL';
        else if (id.includes('gemini-2.5')) thinkingLevel = 'BUDGET_0';
      }

      filtered.push({
        id,
        name: m.displayName || (known ? known.name : id),
        defaultRpd: known ? known.defaultRpd : isGemma ? 14000 : id.includes('flash-lite') ? 500 : 20,
        thinkingLevel,
      });
    }
    return filtered;
  }
}
