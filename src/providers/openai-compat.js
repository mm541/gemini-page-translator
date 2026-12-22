export const OPENAI_COMPAT_PROVIDER_ID = 'openai-compat';

export const OPENAI_COMPAT_PRESETS = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'deepseek/deepseek-chat-v3-0324:free',
    defaultRpd: 200,
  },
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultRpd: 1000,
  },
  {
    id: 'cerebras',
    name: 'Cerebras',
    baseUrl: 'https://api.cerebras.ai/v1',
    defaultModel: 'llama-3.3-70b',
    defaultRpd: 1000,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    defaultRpd: 2000,
  },
  {
    id: 'ollama',
    name: 'Ollama',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'qwen2.5:14b',
    defaultRpd: 10000,
    keyOptional: true,
  },
  {
    id: 'lmstudio',
    name: 'LM Studio',
    baseUrl: 'http://localhost:1234/v1',
    defaultModel: 'local-model',
    defaultRpd: 10000,
    keyOptional: true,
  },
];

export function normalizeOpenAiBaseUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  let trimmed = rawUrl.trim();
  if (!trimmed) return '';
  trimmed = trimmed.replace(/\/+$/, '');
  trimmed = trimmed.replace(/\/(chat\/completions|models)$/i, '');
  trimmed = trimmed.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(trimmed)) return '';
  return trimmed;
}

export function extractOpenAiCompatHost(rawUrl) {
  const normalized = normalizeOpenAiBaseUrl(rawUrl);
  if (!normalized) return '';
  try {
    return new URL(normalized).host || '';
  } catch (_) {
    return '';
  }
}

export function isLocalHttpUrl(rawUrl) {
  const normalized = normalizeOpenAiBaseUrl(rawUrl);
  if (!normalized) return false;
  try {
    const u = new URL(normalized);
    if (u.protocol !== 'http:') return false;
    const host = (u.hostname || '').toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
  } catch (_) {
    return false;
  }
}

export function isInsecureRemoteHttpUrl(rawUrl) {
  const normalized = normalizeOpenAiBaseUrl(rawUrl);
  if (!normalized) return false;
  return /^http:\/\//i.test(normalized) && !isLocalHttpUrl(normalized);
}

export function doesVaultKeyMatchOpenAiHost(apiKey, rawBaseUrl) {
  const key = String(apiKey || '').trim().toLowerCase();
  const host = extractOpenAiCompatHost(rawBaseUrl).toLowerCase();
  if (!key || !host) return false;
  const hostname = host.replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
  // Never leak cloud Vault keys to localhost / loopback servers
  if (isLocal) return false;
  if (key.startsWith('sk-or-')) {
    return hostname === 'openrouter.ai' || hostname.endsWith('.openrouter.ai');
  }
  if (key.startsWith('gsk_')) {
    return hostname === 'api.groq.com' || hostname.endsWith('.groq.com');
  }
  if (key.startsWith('csk-')) {
    return hostname === 'api.cerebras.ai' || hostname.endsWith('.cerebras.ai');
  }
  // Generic sk- keys only go to known OpenAI/DeepSeek hosts by default (explicit endpoint key overrides for custom proxies)
  if (key.startsWith('sk-')) {
    return (
      hostname === 'api.openai.com' ||
      hostname === 'api.deepseek.com' ||
      hostname === 'openrouter.ai' ||
      hostname.endsWith('.openai.com') ||
      hostname.endsWith('.deepseek.com')
    );
  }
  return false;
}

export function extractOpenAiCompatResponseText(data) {
  const choice = data && Array.isArray(data.choices) ? data.choices[0] : null;
  if (!choice) {
    throw new Error('OpenAI-Compatible endpoint returned no choices.');
  }

  const rawFinish = choice.finish_reason || '';
  if (rawFinish === 'content_filter') {
    const e = new Error('Blocked by endpoint safety filter (content_filter)');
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

function parseRetryAfterMs(headersStr) {
  if (typeof headersStr === 'string') {
    const m = headersStr.match(/retry-after:\s*(\d+)/i);
    if (m) return Math.max(5000, parseInt(m[1], 10) * 1000 + 1000);
  }
  return 15000;
}

export const openaiCompatProvider = {
  id: OPENAI_COMPAT_PROVIDER_ID,
  name: 'OpenAI-Compatible',
  supportsBrowserCors: false,
  allowEmptyKey: true,

  buildRequest({ items, modelId, keyObj, cfg, systemInstruction, state = {}, stream = false }) {
    const baseUrl = normalizeOpenAiBaseUrl(cfg && cfg.openaiCompat && cfg.openaiCompat.baseUrl);
    if (!baseUrl) {
      throw new Error(
        'OpenAI-Compatible Base URL is not configured. Set it in Settings → Keys & Models.'
      );
    }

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

    if (stream) {
      body.stream = true;
    }

    const headers = {
      'Content-Type': 'application/json',
    };
    const rawKey = keyObj && typeof keyObj.key === 'string' ? keyObj.key.trim() : '';
    if (rawKey) {
      headers.Authorization = `Bearer ${rawKey}`;
    }

    return {
      url: `${baseUrl}/chat/completions`,
      method: 'POST',
      headers,
      body,
    };
  },

  parseResponse(responseText) {
    const data = JSON.parse(responseText);
    return extractOpenAiCompatResponseText(data);
  },

  parseStreamChunk(dataStr) {
    const data = JSON.parse(dataStr);
    const choice = data && Array.isArray(data.choices) ? data.choices[0] : null;
    if (!choice) {
      return { textDelta: '', finishReason: '' };
    }
    const rawFinish = choice.finish_reason || '';
    if (rawFinish === 'content_filter') {
      const e = new Error('Blocked by endpoint safety filter (content_filter)');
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
      (errJson &&
        (typeof errJson.error === 'string'
          ? errJson.error
          : errJson.error && errJson.error.message)) ||
      (errJson && errJson.detail) ||
      (errJson && errJson.title) ||
      (errJson && errJson.message) ||
      `HTTP ${status}`;

    if (status === 429) {
      if (/\b(daily|per day|rpd|credit|balance|quota exceeded)\b/i.test(errMsg)) {
        return {
          kind: 'rate_limit',
          scope: 'RPD',
          message: errMsg,
        };
      }
      return {
        kind: 'rate_limit',
        scope: 'RPM',
        retryMs: parseRetryAfterMs(responseHeaders),
        message: errMsg,
      };
    }

    if (status === 402) {
      return {
        kind: 'rate_limit',
        scope: 'RPD',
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
        /max_tokens|max_completion_tokens/i.test(errMsg) &&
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

  async fetchAvailableModels({ apiKey, baseUrl, cfg, requestFn }) {
    const resolvedBase = normalizeOpenAiBaseUrl(
      baseUrl || (cfg && cfg.openaiCompat && cfg.openaiCompat.baseUrl)
    );
    if (!resolvedBase) {
      throw new Error('Enter a valid Base URL first.');
    }

    const headers = {};
    if (apiKey && String(apiKey).trim()) {
      headers.Authorization = `Bearer ${String(apiKey).trim()}`;
    }

    const res = await requestFn({
      method: 'GET',
      url: `${resolvedBase}/models`,
      headers,
      timeout: 20000,
    });

    if (res.status < 200 || res.status >= 300) {
      let msg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(res.responseText || '{}');
        msg =
          (parsed &&
            (typeof parsed.error === 'string'
              ? parsed.error
              : parsed.error && parsed.error.message)) ||
          parsed.detail ||
          parsed.title ||
          parsed.message ||
          msg;
      } catch (_) {
        // Ignore
      }
      throw new Error(msg);
    }

    const data = JSON.parse(res.responseText || '{}');
    const models = Array.isArray(data.data)
      ? data.data
      : Array.isArray(data.models)
        ? data.models
        : [];

    const filtered = [];
    const seen = new Set();
    for (const m of models) {
      const rawId = typeof m === 'string' ? m : m && (m.id || m.name);
      if (typeof rawId !== 'string') continue;
      const id = rawId.trim();
      if (
        !id ||
        seen.has(id) ||
        /(embed|rerank|whisper|tts|dall-e|moderation|audio|image-gen|guard|clip|omni-moderation)/i.test(
          id
        )
      ) {
        continue;
      }
      seen.add(id);
      filtered.push({
        id,
        provider: OPENAI_COMPAT_PROVIDER_ID,
        name: `${id} (Custom)`,
        defaultRpd: 1000,
      });
    }
    return filtered;
  },
};
