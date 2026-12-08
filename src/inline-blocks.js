import { escapeXmlText, unescapeXmlText } from './utils.js';

export const SKIP_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'INPUT', 'SELECT',
  'CODE', 'PRE', 'KBD', 'SAMP', 'VAR', 'SVG', 'MATH', 'CANVAS', 'AUDIO',
  'VIDEO', 'IFRAME', 'OBJECT', 'EMBED', 'HEAD', 'META', 'LINK', 'BASE',
]);

export const PROSE_BLOCK_TAGS = new Set([
  'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE',
  'FIGCAPTION', 'DD', 'DT', 'TD', 'TH', 'CAPTION', 'SUMMARY', 'LABEL',
]);

export const INLINE_TAGS = new Set([
  'A', 'ABBR', 'B', 'BDI', 'BDO', 'BR', 'CITE', 'CODE', 'DATA', 'DEL',
  'DFN', 'EM', 'I', 'IMG', 'INS', 'KBD', 'MARK', 'Q', 'S', 'SAMP',
  'SMALL', 'SPAN', 'STRONG', 'SUB', 'SUP', 'SVG', 'TIME', 'U', 'VAR', 'WBR',
]);

export const OPAQUE_INLINE_TAGS = new Set([
  'BR', 'IMG', 'SVG', 'CODE', 'KBD', 'SAMP', 'VAR', 'MATH', 'WBR',
]);

export const BLOCK_LEVEL_TAGS = new Set([
  'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DETAILS', 'DIALOG',
  'DIV', 'DL', 'DT', 'FIELDSET', 'FIGCAPTION', 'FIGURE', 'FOOTER', 'FORM',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HEADER', 'HGROUP', 'HR', 'LI',
  'MAIN', 'NAV', 'OL', 'P', 'PRE', 'SECTION', 'TABLE', 'UL',
]);

export function isExcludedElement(el) {
  if (!el || el.nodeType !== 1) return false;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.id === 'gpt-root-host') return true;
  if (el.getAttribute && el.getAttribute('data-gpt-bilingual') === '1') return true;
  if (el.getAttribute && el.getAttribute('translate') === 'no') return true;
  if (el.classList && el.classList.contains('notranslate')) return true;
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
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      if (window.getComputedStyle(el).display === 'none') return true;
    }
  } catch (_) {
    // Ignore
  }
  return false;
}

export function isVisibilityHidden(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.style && el.style.visibility === 'hidden') return true;
  try {
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      if (window.getComputedStyle(el).visibility === 'hidden') return true;
    }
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

export function hasTranslatableTextContent(el) {
  if (!el) return false;
  const stack = [el];
  while (stack.length > 0) {
    const cur = stack.pop();
    for (let c = cur.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) {
        if (c.nodeValue && c.nodeValue.trim()) return true;
      } else if (c.nodeType === 1 && !OPAQUE_INLINE_TAGS.has(c.tagName)) {
        stack.push(c);
      }
    }
  }
  return false;
}

export function serializeInlineBlock(el) {
  if (!el || el.nodeType !== 1 || isExcludedElement(el)) return null;

  const tag = el.tagName;
  let qualifies = PROSE_BLOCK_TAGS.has(tag);

  if (!qualifies && tag === 'DIV') {
    let hasDirectText = false;
    let hasBlockChild = false;
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3 && c.nodeValue && c.nodeValue.trim()) {
        hasDirectText = true;
      } else if (c.nodeType === 1 && BLOCK_LEVEL_TAGS.has(c.tagName)) {
        hasBlockChild = true;
        break;
      }
    }
    qualifies = hasDirectText && !hasBlockChild;
  }

  if (!qualifies) return null;

  let hasInlineChild = false;
  let hasForbiddenBlockDescendant = false;
  const inspectStack = [];
  for (let c = el.firstChild; c; c = c.nextSibling) {
    if (c.nodeType === 1) inspectStack.push(c);
  }

  while (inspectStack.length > 0) {
    const node = inspectStack.pop();
    if (node.getAttribute && node.getAttribute('data-gpt-bilingual') === '1') continue;
    if (INLINE_TAGS.has(node.tagName)) {
      hasInlineChild = true;
    } else {
      hasForbiddenBlockDescendant = true;
      break;
    }
    if (!OPAQUE_INLINE_TAGS.has(node.tagName)) {
      for (let c = node.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 1) inspectStack.push(c);
      }
    }
  }

  if (!hasInlineChild || hasForbiddenBlockDescendant) return null;

  const nodeMap = new Map();
  let nextId = 0;

  function walk(parent, depth) {
    let out = '';
    for (let c = parent.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) {
        out += escapeXmlText(c.nodeValue || '');
      } else if (c.nodeType === 1) {
        if (c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') continue;

        const id = nextId++;
        const isOpaque =
          OPAQUE_INLINE_TAGS.has(c.tagName) ||
          isExcludedElement(c) ||
          depth >= 4 ||
          !hasTranslatableTextContent(c);

        if (isOpaque) {
          nodeMap.set(id, { type: 'opaque', node: c });
          out += `<${id}/>`;
        } else {
          nodeMap.set(id, { type: 'inline', node: c });
          const inner = walk(c, depth + 1);
          out += `<${id}>${inner}</${id}>`;
        }
      }
    }
    return out;
  }

  const serialized = walk(el, 0);
  if (nodeMap.size === 0 || !serialized.trim()) return null;

  // Capture leading/trailing whitespace so block padding stays tidy
  const match = serialized.match(/^(\s*)([\s\S]*?)(\s*)$/);
  return {
    element: el,
    serialized: match ? match[2] : serialized,
    leadWs: match ? match[1] : '',
    trailWs: match ? match[3] : '',
    nodeMap,
  };
}

export function parsePlaceholderTokens(text, nodeMap) {
  if (typeof text !== 'string') return null;

  const rootChildren = [];
  const stack = [{ id: null, children: rootChildren }];
  const seenOpaque = new Set();
  const tokenRe = /<(\/?)(\d+)(\/?)>/g;
  let lastIndex = 0;
  let match;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      stack[stack.length - 1].children.push({
        type: 'text',
        value: unescapeXmlText(text.slice(lastIndex, match.index)),
      });
    }
    lastIndex = tokenRe.lastIndex;

    const isClosing = match[1] === '/';
    const id = Number(match[2]);
    const isSelfClosing = match[3] === '/';
    const meta = nodeMap.get(id);

    if (!meta) return null; // Unknown tag ID
    if (isClosing && isSelfClosing) return null;

    if (isSelfClosing) {
      if (meta.type !== 'opaque') {
        // Treat empty self-closing on an inline element as valid empty element only if no children expected
        stack[stack.length - 1].children.push({ type: 'inline', id, children: [] });
      } else {
        if (seenOpaque.has(id)) return null;
        seenOpaque.add(id);
        stack[stack.length - 1].children.push({ type: 'opaque', id });
      }
    } else if (isClosing) {
      const top = stack[stack.length - 1];
      if (top.id !== id) return null; // Mismatched closing tag
      if (top.type === 'opaque') {
        if (top.children.length > 0 || seenOpaque.has(id)) return null;
        seenOpaque.add(id);
      }
      stack.pop();
    } else {
      if (meta.type === 'opaque') {
        const node = { type: 'opaque', id, children: [] };
        stack[stack.length - 1].children.push(node);
        stack.push(node);
      } else {
        const node = { type: 'inline', id, children: [] };
        stack[stack.length - 1].children.push(node);
        stack.push(node);
      }
    }
  }

  if (lastIndex < text.length) {
    stack[stack.length - 1].children.push({
      type: 'text',
      value: unescapeXmlText(text.slice(lastIndex)),
    });
  }

  if (stack.length !== 1) return null; // Unclosed tag

  // Every opaque node must appear exactly once
  for (const [id, meta] of nodeMap.entries()) {
    if (meta.type === 'opaque' && !seenOpaque.has(id)) {
      return null;
    }
  }

  return rootChildren;
}

export function snapshotElementTree(el) {
  const elementChildren = [];
  const textValues = [];

  function capture(node) {
    const children = [];
    for (let c = node.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1 && c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') {
        continue;
      }
      children.push(c);
      if (c.nodeType === 3) {
        textValues.push({ node: c, value: c.nodeValue });
      } else if (c.nodeType === 1) {
        capture(c);
      }
    }
    elementChildren.push({ element: node, children });
  }

  capture(el);
  return { elementChildren, textValues };
}

export function restoreElementSnapshot(el, snapshot) {
  if (!el || !snapshot) return;
  for (const { node, value } of snapshot.textValues) {
    node.nodeValue = value;
  }
  for (const { element, children } of snapshot.elementChildren) {
    while (element.firstChild) {
      element.removeChild(element.firstChild);
    }
    for (const child of children) {
      element.appendChild(child);
    }
  }
}

export function stripIdsRecursively(node) {
  if (!node || node.nodeType !== 1) return;
  if (node.removeAttribute) node.removeAttribute('id');
  for (let c = node.firstChild; c; c = c.nextSibling) {
    if (c.nodeType === 1) stripIdsRecursively(c);
  }
}

export function applyInlineBlockTranslation(blockUnit, translatedText, mode, doc = document, snapshotStore = null) {
  const el = blockUnit.element;
  const parsed = parsePlaceholderTokens(translatedText, blockUnit.nodeMap);
  if (!parsed) {
    return { ok: false, fallback: true };
  }

  if (mode === 'bilingual') {
    // Leave original element untouched; remove old bilingual span if present, append fresh one
    const existing = [];
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1 && c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') {
        existing.push(c);
      }
    }
    for (const old of existing) el.removeChild(old);

    const span = doc.createElement('span');
    span.setAttribute('data-gpt-bilingual', '1');
    span.setAttribute(
      'style',
      'display:block;margin-top:0.4em;padding:0.12em 0 0.12em 0.65em;border-left:2.5px solid rgba(110,168,255,0.75);opacity:0.88;font-size:0.94em;line-height:1.55;font-weight:normal;'
    );

    const renderClone = (tokens, parent) => {
      for (const tok of tokens) {
        if (tok.type === 'text') {
          parent.appendChild(doc.createTextNode(tok.value));
        } else if (tok.type === 'opaque') {
          const orig = blockUnit.nodeMap.get(tok.id).node;
          const clone = orig.cloneNode(true);
          stripIdsRecursively(clone);
          parent.appendChild(clone);
        } else if (tok.type === 'inline') {
          const orig = blockUnit.nodeMap.get(tok.id).node;
          const clone = orig.cloneNode(false);
          stripIdsRecursively(clone);
          renderClone(tok.children, clone);
          parent.appendChild(clone);
        }
      }
    };

    renderClone(parsed, span);
    el.appendChild(span);
    return { ok: true, fallback: false };
  }

  // Replace mode: snapshot original child tree once before mutating
  if (snapshotStore && !snapshotStore.has(el)) {
    snapshotStore.set(el, snapshotElementTree(el));
  }

  // Clear existing inline element children so reuse avoids stale siblings
  const buildNodeTree = (tokens, parent) => {
    for (const tok of tokens) {
      if (tok.type === 'text') {
        parent.appendChild(doc.createTextNode(tok.value));
      } else if (tok.type === 'opaque') {
        parent.appendChild(blockUnit.nodeMap.get(tok.id).node);
      } else if (tok.type === 'inline') {
        const orig = blockUnit.nodeMap.get(tok.id).node;
        while (orig.firstChild) orig.removeChild(orig.firstChild);
        buildNodeTree(tok.children, orig);
        parent.appendChild(orig);
      }
    }
  };

  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
  if (blockUnit.leadWs) el.appendChild(doc.createTextNode(blockUnit.leadWs));
  buildNodeTree(parsed, el);
  if (blockUnit.trailWs) el.appendChild(doc.createTextNode(blockUnit.trailWs));

  return { ok: true, fallback: false };
}

export function buildBatches(units, maxChars = 40000, maxItems = 400) {
  const batches = [];
  let current = [];
  let currentChars = 0;

  for (const unit of units) {
    const len = (unit.text || '').length;
    if (
      current.length > 0 &&
      (current.length >= maxItems || currentChars + len > maxChars)
    ) {
      batches.push(current);
      current = [];
      currentChars = 0;
    }
    current.push(unit);
    currentChars += len;
  }
  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}
