export const SKIP_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'INPUT', 'SELECT',
  'CODE', 'PRE', 'KBD', 'SAMP', 'VAR', 'SVG', 'MATH', 'CANVAS', 'AUDIO',
  'VIDEO', 'IFRAME', 'OBJECT', 'EMBED', 'HEAD', 'META', 'LINK', 'BASE',
  'RT', 'RP',
  'MJX-CONTAINER', 'MJX-ASSISTIVE-MML', 'MJX-MATH', 'ANNOTATION', 'MTEXT',
]);

export const PROSE_BLOCK_TAGS = new Set([
  'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE',
  'FIGCAPTION', 'DD', 'DT', 'TD', 'TH', 'CAPTION', 'SUMMARY', 'LABEL',
]);

export const INLINE_TAGS = new Set([
  'A', 'ABBR', 'ACRONYM', 'B', 'BDI', 'BDO', 'BIG', 'BR', 'CITE', 'CODE',
  'DATA', 'DEL', 'DFN', 'EM', 'FONT', 'I', 'IMG', 'INS', 'KBD', 'MARK',
  'METER', 'NOBR', 'OUTPUT', 'PROGRESS', 'Q', 'RP', 'RT', 'RUBY', 'S',
  'SAMP', 'SMALL', 'SPAN', 'STRIKE', 'STRONG', 'SUB', 'SUP', 'SVG', 'TIME',
  'TT', 'U', 'VAR', 'WBR',
]);

export const OPAQUE_INLINE_TAGS = new Set([
  'BR', 'IMG', 'SVG', 'CODE', 'KBD', 'SAMP', 'VAR', 'MATH', 'WBR', 'RT', 'RP',
  'MJX-CONTAINER', 'MJX-ASSISTIVE-MML', 'MJX-MATH', 'ANNOTATION', 'MTEXT',
]);

export const BLOCK_LEVEL_TAGS = new Set([
  'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DETAILS', 'DIALOG',
  'DIV', 'DL', 'DT', 'FIELDSET', 'FIGCAPTION', 'FIGURE', 'FOOTER', 'FORM',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HEADER', 'HGROUP', 'HR', 'LI',
  'MAIN', 'NAV', 'OL', 'P', 'PRE', 'SECTION', 'TABLE', 'UL',
]);

const COMPUTED_BLOCK_DISPLAYS = new Set([
  'block', 'flex', 'grid', 'table', 'table-row', 'table-cell', 'list-item', 'flow-root',
]);

const FLEX_GRID_DISPLAYS = new Set(['flex', 'inline-flex', 'grid', 'inline-grid']);

let activeStyleCache = null;
let styleCacheDepth = 0;

export function beginStyleCache() {
  if (styleCacheDepth === 0) {
    activeStyleCache = new WeakMap();
  }
  styleCacheDepth += 1;
}

export function endStyleCache() {
  if (styleCacheDepth <= 0) return;
  styleCacheDepth -= 1;
  if (styleCacheDepth === 0) {
    activeStyleCache = null;
  }
}

export function getCachedComputedStyle(el) {
  if (!el || el.nodeType !== 1) return null;
  if (activeStyleCache && activeStyleCache.has(el)) {
    return activeStyleCache.get(el);
  }
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return null;
  }
  const style = window.getComputedStyle(el);
  if (activeStyleCache) {
    activeStyleCache.set(el, style);
  }
  return style;
}

export const EXCLUDED_CLASSES = new Set([
  'notranslate', 'katex', 'katex-display', 'katex-mathml', 'katex-html',
  'MathJax', 'MathJax_Display', 'MathJax_Preview', 'mjx-container',
  'math-tex', 'tex2jax_ignore', 'hljs', 'prism-code', 'CodeMirror',
  'cm-editor', 'monaco-editor', 'ace_editor',
]);

export function tagUpper(el) {
  return el && el.tagName ? String(el.tagName).toUpperCase() : '';
}

export function isExcludedElement(el) {
  if (!el || el.nodeType !== 1) return false;
  if (SKIP_TAGS.has(tagUpper(el))) return true;
  if (el.id === 'gpt-root-host') return true;
  if (el.getAttribute && el.getAttribute('data-gpt-bilingual') === '1') return true;
  if (el.getAttribute && el.getAttribute('translate') === 'no') return true;
  if (el.classList) {
    for (const cls of EXCLUDED_CLASSES) {
      if (el.classList.contains(cls)) return true;
    }
  }
  const ce = el.getAttribute ? el.getAttribute('contenteditable') : null;
  if (ce === '' || ce === 'true' || ce === 'plaintext-only') return true;
  return false;
}

export function hasExcludedAncestor(node) {
  let cur = node && node.nodeType === 1 ? node : node && node.parentElement;
  while (cur) {
    if (isExcludedElement(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}

export function isDisplayNone(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.hidden === true) return true;
  if (el.getAttribute && el.getAttribute('hidden') !== null) return true;
  if (el.style && el.style.display === 'none') return true;
  try {
    const cs = getCachedComputedStyle(el);
    if (cs && cs.display === 'none') return true;
  } catch (_) {
    // Ignore
  }
  return false;
}

export function isVisibilityHidden(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.style && el.style.visibility === 'hidden') return true;
  try {
    const cs = getCachedComputedStyle(el);
    if (cs && cs.visibility === 'hidden') return true;
  } catch (_) {
    // Ignore
  }
  return false;
}

export function hasHiddenAncestor(node) {
  let cur = node && node.nodeType === 1 ? node : node && node.parentElement;
  while (cur) {
    if (isDisplayNone(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}

export function isComputedBlockDisplay(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.style && COMPUTED_BLOCK_DISPLAYS.has(el.style.display)) return true;
  try {
    const cs = getCachedComputedStyle(el);
    if (cs && COMPUTED_BLOCK_DISPLAYS.has(cs.display)) return true;
  } catch (_) {
    // Ignore
  }
  return false;
}

export function isFlexOrGridContainer(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.style && FLEX_GRID_DISPLAYS.has(el.style.display)) return true;
  try {
    const cs = getCachedComputedStyle(el);
    if (cs && FLEX_GRID_DISPLAYS.has(cs.display)) return true;
  } catch (_) {
    // Ignore
  }
  return false;
}

export function hasTranslatableTextContent(el) {
  if (!el) return false;
  const stack = [el];
  while (stack.length > 0) {
    const cur = stack.pop();
    for (let c = cur.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) {
        if (c.nodeValue && c.nodeValue.trim()) return true;
      } else if (
        c.nodeType === 1 &&
        !OPAQUE_INLINE_TAGS.has(tagUpper(c)) &&
        !isExcludedElement(c)
      ) {
        stack.push(c);
      }
    }
  }
  return false;
}

export function countTranslatableTextNodes(el) {
  let count = 0;
  const stack = [el];
  while (stack.length > 0) {
    const cur = stack.pop();
    for (let c = cur.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) {
        if (c.nodeValue && c.nodeValue.trim()) {
          count += 1;
          if (count >= 2) return count;
        }
      } else if (
        c.nodeType === 1 &&
        !OPAQUE_INLINE_TAGS.has(tagUpper(c)) &&
        !isExcludedElement(c) &&
        !isDisplayNone(c)
      ) {
        stack.push(c);
      }
    }
  }
  return count;
}
