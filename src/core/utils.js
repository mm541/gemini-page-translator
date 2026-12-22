import { detectKeyProvider } from '../providers/index.js';

export function fnv1a32(str, seed = 0x811c9dc5) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function hashPair(str) {
  const h1 = fnv1a32(str, 0x811c9dc5).toString(36);
  const h2 = fnv1a32(str, 0x9e3779b1).toString(36);
  return `${h1}_${h2}`;
}

export function deriveKeyId(key) {
  return `k_${fnv1a32(key).toString(36)}`;
}

export function maskKey(key) {
  if (!key || key.length <= 10) return '****';
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

export function parseApiKeys(rawText) {
  if (typeof rawText !== 'string') return [];
  const lines = rawText.split(/\r?\n/);
  const seen = new Set();
  const result = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#')) continue;

    let label = '';
    let key = line;

    const pipeIdx = line.indexOf('|');
    const colonIdx = line.indexOf(':');
    if (pipeIdx > 0) {
      label = line.slice(0, pipeIdx).trim();
      key = line.slice(pipeIdx + 1).trim();
    } else if (colonIdx > 0) {
      label = line.slice(0, colonIdx).trim();
      key = line.slice(colonIdx + 1).trim();
    }

    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push({
      id: deriveKeyId(key),
      key,
      label: label || `Key ${result.length + 1}`,
      provider: detectKeyProvider(key),
    });
  }
  return result;
}

export function formatApiKeysText(apiKeys) {
  if (!Array.isArray(apiKeys) || apiKeys.length === 0) return '';
  return apiKeys
    .map((item) => (item.label ? `${item.label}: ${item.key}` : item.key))
    .join('\n');
}

let cachedPtFormatter = null;
let cachedPtFormatterFailed = false;

export function getPacificDateString(date = new Date()) {
  try {
    if (!cachedPtFormatter && !cachedPtFormatterFailed) {
      cachedPtFormatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Los_Angeles',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    }
    if (cachedPtFormatter) {
      const parts = cachedPtFormatter.formatToParts(date);
      const map = {};
      for (const p of parts) map[p.type] = p.value;
      if (map.year && map.month && map.day) {
        return `${map.year}-${map.month}-${map.day}`;
      }
      const formatted = cachedPtFormatter.format(date);
      if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) return formatted;
    }
  } catch (_) {
    cachedPtFormatterFailed = true;
    // Fallback to UTC-8 below
  }
  const utcMinus8 = new Date(date.getTime() - 8 * 60 * 60 * 1000);
  const y = utcMinus8.getUTCFullYear();
  const m = String(utcMinus8.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utcMinus8.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function escapeXmlText(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function unescapeXmlText(str) {
  return str.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

export function gmGet(key, fallback) {
  try {
    if (typeof GM_getValue === 'function') {
      const val = GM_getValue(key, undefined);
      return val === undefined ? fallback : val;
    }
  } catch (_) {
    // Ignore
  }
  return fallback;
}

export function gmSet(key, value) {
  try {
    if (typeof GM_setValue === 'function') {
      GM_setValue(key, value);
    }
  } catch (_) {
    // Ignore
  }
}

export function gmDelete(key) {
  try {
    if (typeof GM_deleteValue === 'function') {
      GM_deleteValue(key);
    }
  } catch (_) {
    // Ignore
  }
}
