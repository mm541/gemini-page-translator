import { NVIDIA_NIM_API_BASE, DEFAULT_KNOWN_MODELS } from '../core/constants.js';

export const NVIDIA_NIM_PROVIDER_ID = 'nvidia-nim';

export function extractNimResponseText(data) {
  const choice = data && Array.isArray(data.choices) ? data.choices[0] : null;
  if (!choice) {
    throw new Error('NVIDIA NIM returned no choices.');
  }

  const rawFinish = choice.finish_reason || '';
  if (rawFinish === 'content_filter') {
    const e = new Error('Blocked by NVIDIA NIM safety filter (content_filter)');
    e.isSafetyBlock = true;
    throw e;
  }

  const rawContent =
    choice.message && typeof choice.message.content === 'string'
      ? choice.message.content
      : typeof choice.text === 'string'
        ? choice.text
        : '';

  const cleaned = rawContent
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const finishReason = rawFinish === 'length' ? 'MAX_TOKENS' : rawFinish || 'STOP';
  return { text: cleaned, finishReason };
}

function parseNimRetryAfterMs(headersStr) {
  if (typeof headersStr === 'string') {
    const m = headersStr.match(/retry-after:\s*(\d+)/i);
    if (m) return Math.max(5000, parseInt(m[1], 10) * 1000 + 1000);
  }
  return 15000;
}

export const nvidiaNimProvider = {
  id: NVIDIA_NIM_PROVIDER_ID,
  name: 'NVIDIA NIM',
  apiBase: NVIDIA_NIM_API_BASE,
  supportsBrowserCors: false,

  buildRequest({ items, modelId, keyObj, systemInstruction, state = {}, stream = false }) {
    const userPayloadText = JSON.stringify({
      items: items.map((it) => ({ id: it.id, text: it.text })),
    });

    const body = {
      model: modelId,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPayloadText },
      ],
      temperature: 0.2,
    };

    if (!(state.omitMaxOutputTokens && state.omitMaxOutputTokens.has(modelId))) {
      body.max_tokens = 16384;
    }

    if (!(state.omitResponseSchema && state.omitResponseSchema.has(modelId))) {
      body.response_format = { type: 'json_object' };
    }

    if (!(state.thinkingOverrides && state.thinkingOverrides[modelId] === 'NONE')) {
      body.chat_template_kwargs = { enable_thinking: false };
    }

    if (stream) {
      body.stream = true;
    }

    return {
      url: `${NVIDIA_NIM_API_BASE}/chat/completions`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${keyObj ? keyObj.key : ''}`,
      },
      body,
    };
  },

  parseResponse(responseText) {
    const data = JSON.parse(responseText);
    return extractNimResponseText(data);
  },

  parseStreamChunk(dataStr) {
    const data = JSON.parse(dataStr);
    const choice = data && Array.isArray(data.choices) ? data.choices[0] : null;
    if (!choice) {
      return { textDelta: '', finishReason: '' };
    }
    const rawFinish = choice.finish_reason || '';
    if (rawFinish === 'content_filter') {
      const e = new Error('Blocked by NVIDIA NIM safety filter (content_filter)');
      e.isSafetyBlock = true;
      throw e;
    }
    const textDelta =
      choice.delta && typeof choice.delta.content === 'string'
        ? choice.delta.content
        : choice.message && typeof choice.message.content === 'string'
          ? choice.message.content
          : '';
    const finishReason = rawFinish === 'length' ? 'MAX_TOKENS' : rawFinish || '';
    return { textDelta, finishReason };
  },

  classifyError({ status, responseText, responseHeaders, modelId, state = {} }) {
    let errJson = null;
    try {
      errJson = JSON.parse(responseText || '{}');
    } catch (_) {
      errJson = null;
    }
    const errMsg =
      (errJson && errJson.error && errJson.error.message) ||
      (errJson && errJson.detail) ||
      (errJson && errJson.title) ||
      `HTTP ${status}`;

    if (status === 429) {
      return {
        kind: 'rate_limit',
        scope: 'RPM',
        retryMs: parseNimRetryAfterMs(responseHeaders),
        message: errMsg,
      };
    }

    if (status === 400 || status === 422) {
      if (
        /response_format|json_object|json_schema/i.test(errMsg) &&
        state.omitResponseSchema &&
        !state.omitResponseSchema.has(modelId)
      ) {
        state.omitResponseSchema.add(modelId);
        return { kind: 'retry_with_override', message: errMsg };
      }
      if (
        /chat_template_kwargs|enable_thinking|thinking/i.test(errMsg) &&
        state.thinkingOverrides &&
        state.thinkingOverrides[modelId] !== 'NONE'
      ) {
        state.thinkingOverrides[modelId] = 'NONE';
        return { kind: 'retry_with_override', message: errMsg };
      }
      if (
        /max_tokens/i.test(errMsg) &&
        state.omitMaxOutputTokens &&
        !state.omitMaxOutputTokens.has(modelId)
      ) {
        state.omitMaxOutputTokens.add(modelId);
        return { kind: 'retry_with_override', message: errMsg };
      }
      return { kind: 'model_unavailable', message: errMsg };
    }

    if (status === 401 || status === 403) {
      return { kind: 'invalid_key', message: errMsg };
    }

    if (status === 404 || status === 410) {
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
      url: `${NVIDIA_NIM_API_BASE}/models`,
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      timeout: 20000,
    });

    if (res.status < 200 || res.status >= 300) {
      let msg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(res.responseText || '{}');
        msg = (parsed && parsed.error && parsed.error.message) || parsed.detail || parsed.title || msg;
      } catch (_) {
        // Ignore
      }
      throw new Error(msg);
    }

    const data = JSON.parse(res.responseText || '{}');
    const models = Array.isArray(data.data) ? data.data : [];
    const existingById = new Map(DEFAULT_KNOWN_MODELS.map((m) => [m.id, m]));

    const filtered = [];
    for (const m of models) {
      if (!m || typeof m.id !== 'string') continue;
      const id = m.id.trim();
      if (
        !id ||
        /(embed|rerank|guard|safety|video|clip|pii|detector|starcoder|riva-translate)/i.test(id)
      ) {
        continue;
      }

      const known = existingById.get(id);
      filtered.push({
        id,
        provider: NVIDIA_NIM_PROVIDER_ID,
        name: (known && known.name) || `${id} (NIM)`,
        defaultRpd: (known && known.defaultRpd) || 2000,
        ...(known && known.contextWindow ? { contextWindow: known.contextWindow } : {}),
      });
    }
    return filtered;
  },
};
