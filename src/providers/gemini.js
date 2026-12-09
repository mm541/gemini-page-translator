import { GEMINI_API_BASE, DEFAULT_KNOWN_MODELS } from '../core/constants.js';

export const GEMINI_PROVIDER_ID = 'gemini';

export function resolveThinkingConfig(
  modelId,
  knownModels = DEFAULT_KNOWN_MODELS,
  sessionOverrides = {}
) {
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
  const parts =
    candidate.content && Array.isArray(candidate.content.parts) ? candidate.content.parts : [];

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
  const details =
    errJson && errJson.error && Array.isArray(errJson.error.details) ? errJson.error.details : [];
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
  const details =
    errJson && errJson.error && Array.isArray(errJson.error.details) ? errJson.error.details : [];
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

export const geminiProvider = {
  id: GEMINI_PROVIDER_ID,
  name: 'Google Gemini',
  apiBase: GEMINI_API_BASE,
  supportsBrowserCors: true,

  buildRequest({ items, modelId, keyObj, cfg, systemInstruction, state = {}, stream = false }) {
    const userPayloadText = JSON.stringify({
      items: items.map((it) => ({ id: it.id, text: it.text })),
    });

    const generationConfig = {
      temperature: 0.2,
    };

    if (!(state.omitResponseSchema && state.omitResponseSchema.has(modelId))) {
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

    if (!(state.omitMaxOutputTokens && state.omitMaxOutputTokens.has(modelId))) {
      generationConfig.maxOutputTokens = 60000;
    }

    const thinkingCfg = resolveThinkingConfig(
      modelId,
      (cfg && cfg.knownModels) || DEFAULT_KNOWN_MODELS,
      state.thinkingOverrides || {}
    );
    if (thinkingCfg) {
      generationConfig.thinkingConfig = thinkingCfg;
    }

    const omitSys = Boolean(state.omitSystemInstruction && state.omitSystemInstruction.has(modelId));
    const body = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: omitSys
                ? `${systemInstruction}\n\nTranslate this JSON payload and return ONLY valid JSON:\n${userPayloadText}`
                : userPayloadText,
            },
          ],
        },
      ],
      generationConfig,
    };

    if (!omitSys) {
      body.systemInstruction = {
        parts: [{ text: systemInstruction }],
      };
    }

    if (!(state.omitSafetySettings && state.omitSafetySettings.has(modelId))) {
      body.safetySettings = [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
      ];
    }

    return {
      url: stream
        ? `${GEMINI_API_BASE}/models/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse`
        : `${GEMINI_API_BASE}/models/${encodeURIComponent(modelId)}:generateContent`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': keyObj ? keyObj.key : '',
      },
      body,
    };
  },

  parseResponse(responseText) {
    const data = JSON.parse(responseText);
    return extractResponseText(data);
  },

  parseStreamChunk(dataStr) {
    const data = JSON.parse(dataStr);
    const blockReason = data && data.promptFeedback && data.promptFeedback.blockReason;
    const candidate = data && Array.isArray(data.candidates) ? data.candidates[0] : null;
    if (!candidate) {
      if (blockReason) {
        const e = new Error(`Blocked by Gemini safety filter (${blockReason})`);
        e.isSafetyBlock = true;
        throw e;
      }
      return { textDelta: '', finishReason: '' };
    }
    const finishReason = candidate.finishReason || '';
    const parts =
      candidate.content && Array.isArray(candidate.content.parts) ? candidate.content.parts : [];
    const textDelta = parts
      .filter((p) => p && !p.thought && typeof p.text === 'string')
      .map((p) => p.text)
      .join('');
    if (!textDelta && SAFETY_BLOCK_REASONS.has(finishReason)) {
      const e = new Error(`Blocked by Gemini filter (${finishReason})`);
      e.isSafetyBlock = true;
      throw e;
    }
    return { textDelta, finishReason };
  },

  classifyError({ status, responseText, responseHeaders, modelId, cfg, state = {} }) {
    let errJson = null;
    try {
      errJson = JSON.parse(responseText || '{}');
    } catch (_) {
      errJson = null;
    }
    const errMsg = (errJson && errJson.error && errJson.error.message) || `HTTP ${status}`;

    if (status === 429) {
      return {
        kind: 'rate_limit',
        scope: classify429Error(errJson, errMsg),
        retryMs: parseRetryDelayMs(errJson, responseHeaders || ''),
        message: errMsg,
      };
    }

    if (status === 400) {
      if (/API_KEY_INVALID|API key not valid/i.test(errMsg)) {
        return { kind: 'invalid_key', message: errMsg };
      }
      if (
        /maxOutputTokens|max_output_tokens/i.test(errMsg) &&
        state.omitMaxOutputTokens &&
        !state.omitMaxOutputTokens.has(modelId)
      ) {
        state.omitMaxOutputTokens.add(modelId);
        return { kind: 'retry_with_override', message: errMsg };
      }
      if (
        /safety|HARM_CATEGORY/i.test(errMsg) &&
        state.omitSafetySettings &&
        !state.omitSafetySettings.has(modelId)
      ) {
        state.omitSafetySettings.add(modelId);
        return { kind: 'retry_with_override', message: errMsg };
      }
      if (
        /system.?instruction|developer instruction/i.test(errMsg) &&
        state.omitSystemInstruction &&
        !state.omitSystemInstruction.has(modelId)
      ) {
        state.omitSystemInstruction.add(modelId);
        return { kind: 'retry_with_override', message: errMsg };
      }
      if (
        /response.?schema|response.?mime|json mode|structured output/i.test(errMsg) &&
        state.omitResponseSchema &&
        !state.omitResponseSchema.has(modelId)
      ) {
        state.omitResponseSchema.add(modelId);
        return { kind: 'retry_with_override', message: errMsg };
      }
      if (/thinking/i.test(errMsg) && state.thinkingOverrides) {
        const current = resolveThinkingConfig(
          modelId,
          (cfg && cfg.knownModels) || DEFAULT_KNOWN_MODELS,
          state.thinkingOverrides
        );
        if (current && current.thinkingLevel === 'MINIMAL') {
          state.thinkingOverrides[modelId] = 'LOW';
          return { kind: 'retry_with_override', message: errMsg };
        }
        if (current) {
          state.thinkingOverrides[modelId] = 'NONE';
          return { kind: 'retry_with_override', message: errMsg };
        }
      }
      return { kind: 'model_unavailable', message: errMsg };
    }

    if (status === 401 || status === 403) {
      return { kind: 'invalid_key', message: errMsg };
    }

    if (status === 404) {
      return { kind: 'model_unavailable', message: errMsg };
    }

    return {
      kind: 'transient',
      status,
      cooldownMs: status === 503 ? 30000 : 10000,
      message: errMsg,
    };
  },

  async fetchAvailableModels({ apiKey, requestFn }) {
    const res = await requestFn({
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
      if (!m.name.startsWith('models/gemini-')) continue;

      const id = m.name.slice('models/'.length);
      if (/(embedding|imagen|veo|tts|audio|aqa|robotics|computer-use)/i.test(id)) continue;

      const known = existingById.get(id);
      let thinkingLevel = known ? known.thinkingLevel : 'LOW';
      if (!known) {
        if (id.includes('flash-lite')) thinkingLevel = 'MINIMAL';
        else if (id.includes('gemini-2.5')) thinkingLevel = 'BUDGET_0';
      }

      filtered.push({
        id,
        provider: GEMINI_PROVIDER_ID,
        name: m.displayName || (known ? known.name : id),
        defaultRpd: known ? known.defaultRpd : id.includes('flash-lite') ? 500 : 20,
        thinkingLevel,
      });
    }
    return filtered;
  },
};
