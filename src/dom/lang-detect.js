export const ENGLISH_COMMON_WORDS = new Set([
  'a', 'about', 'after', 'all', 'also', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
  'back', 'be', 'because', 'been', 'before', 'being', 'between', 'both', 'but', 'by',
  'can', 'come', 'could', 'day', 'did', 'do', 'does', 'done', 'down', 'each', 'even',
  'find', 'first', 'for', 'from', 'get', 'give', 'go', 'good', 'great', 'had', 'has',
  'have', 'he', 'her', 'here', 'him', 'his', 'home', 'how', 'i', 'if', 'in', 'into',
  'is', 'it', 'its', 'just', 'know', 'like', 'login', 'make', 'many', 'may', 'me',
  'more', 'most', 'my', 'new', 'next', 'no', 'not', 'now', 'of', 'off', 'on', 'one',
  'only', 'or', 'other', 'our', 'out', 'over', 'page', 'people', 'read', 'right',
  'said', 'same', 'save', 'search', 'see', 'settings', 'she', 'should', 'sign',
  'since', 'so', 'some', 'still', 'such', 'take', 'than', 'that', 'the', 'their',
  'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'time', 'to',
  'too', 'two', 'under', 'up', 'us', 'use', 'very', 'want', 'was', 'way', 'we',
  'well', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'why', 'will',
  'with', 'work', 'would', 'year', 'you', 'your',
]);

export const FOREIGN_LATIN_STOPWORDS = new Set([
  // Spanish / Portuguese
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al', 'es', 'son',
  'está', 'están', 'para', 'por', 'con', 'sin', 'sobre', 'entre', 'pero', 'como',
  'más', 'qué', 'cómo', 'dónde', 'cuándo', 'quién', 'esta', 'este', 'esto', 'ese',
  'muy', 'también', 'todo', 'todos', 'aos', 'das', 'dos', 'não', 'sim', 'muito',
  'você', 'com', 'sem', 'pelo', 'pela', 'mais', 'isso', 'essa', 'esse',
  'gusta', 'nada', 'siempre', 'nunca', 'porque', 'tiene', 'tienen', 'hacer', 'puede',
  'pueden', 'desde', 'hasta', 'aquí', 'ahora', 'ainda', 'pode', 'tem', 'fazer', 'tudo',
  // French
  'le', 'les', 'des', 'une', 'est', 'sont', 'dans', 'pour', 'avec', 'sans', 'sur',
  'sous', 'entre', 'mais', 'ou', 'donc', 'ni', 'car', 'qui', 'que', 'quoi', 'dont',
  'où', 'quand', 'comment', 'pourquoi', 'cette', 'ces', 'ce', 'mon', 'ton', 'son',
  'nous', 'vous', 'ils', 'elles', 'tout', 'tous', 'très', 'plus', 'aussi', 'être',
  'avoir', 'faire', 'chez', 'pas', 'rien', 'jamais', 'toujours', 'encore', 'bien',
  'peut', 'fait',
  // German
  'der', 'die', 'das', 'ein', 'eine', 'einen', 'einem', 'einer', 'und', 'oder',
  'aber', 'nicht', 'kein', 'keine', 'ist', 'sind', 'war', 'waren', 'mit', 'für',
  'von', 'zu', 'zur', 'zum', 'auf', 'aus', 'bei', 'nach', 'über', 'unter', 'durch',
  'gegen', 'ohne', 'wie', 'was', 'wer', 'wo', 'wann', 'warum', 'auch', 'noch',
  'nur', 'sehr', 'mehr', 'alle', 'ich', 'du', 'wir', 'ihr', 'sie',
  'schon', 'immer', 'wieder', 'kann', 'wird', 'hat', 'haben',
  // Italian
  'il', 'lo', 'gli', 'un', 'uno', 'della', 'dello', 'dei', 'degli', 'delle', 'è',
  'sono', 'per', 'con', 'senza', 'su', 'tra', 'fra', 'ma', 'anche', 'come', 'più',
  'che', 'chi', 'dove', 'quando', 'questo', 'questa', 'questi', 'molto', 'tutto',
  'non', 'quello', 'sempre', 'mai', 'fatto', 'può',
  // Dutch
  'het', 'een', 'van', 'en', 'het', 'zijn', 'voor', 'met', 'zonder', 'op', 'uit',
  'maar', 'ook', 'niet', 'geen', 'dit', 'dat', 'deze', 'die', 'veel', 'alles',
  // Indonesian / Malay
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'ini', 'itu',
  'tidak', 'ada', 'juga', 'atau', 'adalah', 'akan', 'sudah', 'belum', 'bisa',
  'saya', 'kami', 'kita', 'mereka', 'anda',
  // Turkish
  've', 'bir', 'bu', 'için', 'ile', 'ama', 'fakat', 'çok', 'daha', 'gibi',
  'olarak', 'kadar', 'değil', 'ben', 'sen', 'biz', 'siz', 'onlar',
  // Swedish / Nordic
  'och', 'att', 'det', 'som', 'på', 'är', 'för', 'med', 'av', 'till', 'om', 'inte',
  'men', 'var', 'har', 'kan', 'ska', 'från', 'eller', 'ett',
]);

export const ENGLISH_UI_SHORT_WORDS = new Set([
  'home', 'search', 'sign', 'in', 'login', 'logout', 'settings', 'profile',
  'account', 'menu', 'close', 'cancel', 'save', 'edit', 'delete', 'submit',
  'next', 'previous', 'back', 'help', 'about', 'contact', 'privacy', 'terms',
  'download', 'upload', 'share', 'copy', 'more', 'less', 'view', 'all', 'new',
  'read', 'open', 'filter', 'sort', 'reset', 'apply', 'ok', 'yes', 'no',
]);

export const AMBIGUOUS_SHORT_EN_WORDS = new Set([
  'a', 'an', 'am', 'as', 'at', 'do', 'in', 'me', 'no', 'on', 'or', 'so', 'to', 'us',
]);

export const NON_LATIN_REGEX =
  /[\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0900-\u0DFF\u0E00-\u0E7F\u1100-\u11FF\u3040-\u30FF\u3130-\u318F\u3400-\u9FFF\uAC00-\uD7AF]/;
export const LATIN_DIACRITIC_REGEX = /[\u00C0-\u024F\u1E00-\u1EFF]/g;

export function shouldSkipText(text, targetLang = 'English', pageLang = '', skipSameLang = true) {
  if (typeof text !== 'string') return true;
  const trimmed = text.trim();
  if (!trimmed) return true;

  // Strip inline placeholder tags like <0> or </0> or <1/> before inspecting content
  const plain = trimmed.replace(/<\/?\d+\/?>/g, ' ').trim();
  if (!plain) return true;

  // Pure numbers, punctuation, currency, symbols
  if (/^[\d\s.,:%+\-–—/\\|•·★☆✓✕×=()[\]{}<>!?@#$^&*~`'"“”‘’]+$/.test(plain)) {
    return true;
  }

  // URLs, emails, @handles
  if (/^(https?:\/\/\S+|www\.\S+|[^\s@]+@[^\s@]+\.[^\s@]+|@[A-Za-z0-9_.-]+)$/i.test(plain)) {
    return true;
  }

  // Single non-CJK ASCII char
  if (plain.length === 1 && plain.charCodeAt(0) < 128) {
    return true;
  }

  if (!skipSameLang) return false;

  const targetLower = String(targetLang || '').trim().toLowerCase();
  if (targetLower !== 'english' && targetLower !== 'en') {
    return false;
  }

  // Never skip if non-Latin script is present
  if (NON_LATIN_REGEX.test(plain)) {
    return false;
  }

  // Check diacritics (e.g. é, ü, ñ, ç)
  const diacritics = plain.match(LATIN_DIACRITIC_REGEX);
  if (diacritics && diacritics.length >= 2) {
    return false;
  }
  if (diacritics && diacritics.length === 1 && plain.length < 40) {
    return false;
  }

  const words = plain.toLowerCase().match(/[a-z]{1,24}/g);
  if (!words || words.length === 0) return true;

  let enHits = 0;
  let foreignHits = 0;
  for (const w of words) {
    if (ENGLISH_COMMON_WORDS.has(w)) enHits += 1;
    if (FOREIGN_LATIN_STOPWORDS.has(w)) foreignHits += 1;
  }

  const enRatio = enHits / words.length;
  const pageLangLower = String(pageLang || '').trim().toLowerCase();
  const isExplicitNonEnglishPage =
    Boolean(pageLangLower) && !pageLangLower.startsWith('en');

  if (foreignHits > 0 && enRatio < 0.6) {
    return false;
  }

  if (isExplicitNonEnglishPage) {
    return words.length >= 4 && enRatio >= 0.35 && foreignHits === 0;
  }

  if (words.length <= 2) {
    return words.every((w) => ENGLISH_UI_SHORT_WORDS.has(w)) && foreignHits === 0;
  }

  const hasUnambiguousEnglish = words.some(
    (w) => ENGLISH_COMMON_WORDS.has(w) && !AMBIGUOUS_SHORT_EN_WORDS.has(w)
  );
  return words.length >= 3 && enRatio >= 0.25 && (hasUnambiguousEnglish || enRatio >= 0.55);
}
