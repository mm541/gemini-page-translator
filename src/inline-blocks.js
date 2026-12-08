import { escapeXmlText, unescapeXmlText } from './utils.js';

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

export function isComputedBlockDisplay(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.style && COMPUTED_BLOCK_DISPLAYS.has(el.style.display)) return true;
  try {
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const disp = window.getComputedStyle(el).display;
      if (COMPUTED_BLOCK_DISPLAYS.has(disp)) return true;
    }
  } catch (_) {
    // Ignore
  }
  return false;
}

export function isFlexOrGridContainer(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.style && FLEX_GRID_DISPLAYS.has(el.style.display)) return true;
  try {
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const disp = window.getComputedStyle(el).display;
      if (FLEX_GRID_DISPLAYS.has(disp)) return true;
    }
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

function countTranslatableTextNodes(el) {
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

function validateInlineSubtree(roots) {
  let hasInlineChild = false;
  let brCount = 0;
  const stack = [];
  for (const r of roots) {
    if (r.nodeType === 1) {
      if (r.getAttribute && r.getAttribute('data-gpt-bilingual') === '1') continue;
      stack.push(r);
    }
  }

  while (stack.length > 0) {
    const node = stack.pop();
    if (node.getAttribute && node.getAttribute('data-gpt-bilingual') === '1') continue;
    const nodeTag = tagUpper(node);
    if (!INLINE_TAGS.has(nodeTag)) {
      return { valid: false, hasInlineChild: false, brCount };
    }
    if (nodeTag !== 'BR' && !OPAQUE_INLINE_TAGS.has(nodeTag) && isComputedBlockDisplay(node)) {
      return { valid: false, hasInlineChild: false, brCount };
    }
    hasInlineChild = true;
    if (nodeTag === 'BR') brCount += 1;

    if (!OPAQUE_INLINE_TAGS.has(nodeTag)) {
      for (let c = node.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 1) stack.push(c);
      }
    }
  }

  return { valid: true, hasInlineChild, brCount };
}

function qualifiesAsBlockContainer(el) {
  if (!el || el.nodeType !== 1 || isExcludedElement(el)) return false;
  if (isFlexOrGridContainer(el)) return false;
  const tag = tagUpper(el);
  if (PROSE_BLOCK_TAGS.has(tag)) return true;

  if (tag === 'DIV') {
    let hasDirectText = false;
    let hasBlockChild = false;
    let linkChildCount = 0;
    let nonLinkElemChildCount = 0;
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3 && c.nodeValue && c.nodeValue.trim()) {
        hasDirectText = true;
      } else if (c.nodeType === 1) {
        const cTag = tagUpper(c);
        if (BLOCK_LEVEL_TAGS.has(cTag)) {
          hasBlockChild = true;
          break;
        }
        if (cTag === 'A') linkChildCount += 1;
        else nonLinkElemChildCount += 1;
      }
    }
    if (hasBlockChild) return false;
    if (!hasDirectText && linkChildCount >= 2 && nonLinkElemChildCount === 0) return false;
    return hasDirectText || countTranslatableTextNodes(el) >= 2;
  }

  return false;
}

function serializeChildList(nodes) {
  const nodeMap = new Map();
  let nextId = 0;

  function walkChildren(nodeList, depth) {
    let out = '';
    for (const c of nodeList) {
      if (c.nodeType === 3) {
        out += escapeXmlText(c.nodeValue || '');
      } else if (c.nodeType === 1) {
        if (c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') continue;

        const id = nextId++;
        const isOpaque =
          OPAQUE_INLINE_TAGS.has(tagUpper(c)) ||
          isExcludedElement(c) ||
          isDisplayNone(c) ||
          depth >= 4 ||
          !hasTranslatableTextContent(c);

        if (isOpaque) {
          nodeMap.set(id, { type: 'opaque', node: c });
          out += `<${id}/>`;
        } else {
          nodeMap.set(id, { type: 'inline', node: c });
          const inner = walkChildren(Array.from(c.childNodes), depth + 1);
          out += `<${id}>${inner}</${id}>`;
        }
      }
    }
    return out;
  }

  const serialized = walkChildren(nodes, 0);
  if (nodeMap.size === 0 || !serialized.trim()) return null;

  const match = serialized.match(/^(\s*)([\s\S]*?)(\s*)$/);
  return {
    serialized: match ? match[2] : serialized,
    leadWs: match ? match[1] : '',
    trailWs: match ? match[3] : '',
    nodeMap,
  };
}

export function serializeBrSegments(el) {
  if (!qualifiesAsBlockContainer(el)) return null;

  const children = [];
  let directBrCount = 0;
  for (let c = el.firstChild; c; c = c.nextSibling) {
    if (c.nodeType === 1 && c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') continue;
    children.push(c);
    if (c.nodeType === 1 && tagUpper(c) === 'BR') directBrCount += 1;
  }
  if (directBrCount < 2) return null;

  const subtreeCheck = validateInlineSubtree(children);
  if (!subtreeCheck.valid) return null;

  // Partition direct children by <br> elements (+ whitespace-only text between consecutive <br>s)
  const rawSegments = [];
  let current = [];
  for (const child of children) {
    if (child.nodeType === 1 && tagUpper(child) === 'BR') {
      if (current.some((n) => (n.nodeType === 3 && n.nodeValue.trim()) || n.nodeType === 1)) {
        rawSegments.push({ nodes: current, anchorNode: child });
      }
      current = [];
    } else {
      current.push(child);
    }
  }
  if (current.some((n) => (n.nodeType === 3 && n.nodeValue.trim()) || n.nodeType === 1)) {
    rawSegments.push({ nodes: current, anchorNode: null });
  }

  const units = [];
  let segIdx = 0;
  for (const seg of rawSegments) {
    const hasInlineEl = seg.nodes.some((n) => n.nodeType === 1);
    if (!hasInlineEl) continue; // Plain text segments are handled directly by SHOW_TEXT walker

    const res = serializeChildList(seg.nodes);
    if (!res) continue;

    units.push({
      element: el,
      isSegment: true,
      segmentIndex: segIdx++,
      segmentNodes: seg.nodes,
      anchorNode: seg.anchorNode,
      serialized: res.serialized,
      leadWs: res.leadWs,
      trailWs: res.trailWs,
      nodeMap: res.nodeMap,
    });
  }

  return units;
}

export function serializeInlineBlock(el) {
  if (!qualifiesAsBlockContainer(el)) return null;

  const children = [];
  let directBrCount = 0;
  for (let c = el.firstChild; c; c = c.nextSibling) {
    if (c.nodeType === 1 && c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') continue;
    children.push(c);
    if (c.nodeType === 1 && tagUpper(c) === 'BR') directBrCount += 1;
  }

  // Defer multi-<br> containers to serializeBrSegments
  if (directBrCount >= 2) return null;

  const subtreeCheck = validateInlineSubtree(children);
  if (!subtreeCheck.valid || !subtreeCheck.hasInlineChild) return null;

  const res = serializeChildList(children);
  if (!res) return null;

  if (subtreeCheck.brCount >= 4 && res.serialized.length > 1200) {
    return null;
  }

  return {
    element: el,
    isSegment: false,
    serialized: res.serialized,
    leadWs: res.leadWs,
    trailWs: res.trailWs,
    nodeMap: res.nodeMap,
  };
}

export function parsePlaceholderTokens(text, nodeMap) {
  if (typeof text !== 'string') return null;

  const rootChildren = [];
  const stack = [{ id: null, type: 'root', children: rootChildren }];
  const seenOpaque = new Set();
  const tokenRe = /<(\/?)\s*(\d+)\s*(\/?)>/g;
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

    if (!meta) return null;
    if (isClosing && isSelfClosing) return null;

    if (isSelfClosing) {
      if (meta.type !== 'opaque') {
        stack[stack.length - 1].children.push({ type: 'inline', id, children: [] });
      } else {
        if (seenOpaque.has(id)) return null;
        seenOpaque.add(id);
        stack[stack.length - 1].children.push({ type: 'opaque', id });
      }
    } else if (isClosing) {
      const top = stack[stack.length - 1];
      if (top.id === id) {
        if (top.type === 'opaque') {
          if (top.children.length > 0 || seenOpaque.has(id)) return null;
          seenOpaque.add(id);
        }
        stack.pop();
      } else {
        // Attempt auto-repair for crossed inline tags (e.g. <0>a <1>b</0> c</1>)
        let matchIdx = -1;
        for (let i = stack.length - 2; i >= 1; i--) {
          if (stack[i].id === id) {
            matchIdx = i;
            break;
          }
        }
        if (matchIdx === -1 || stack[matchIdx].type !== 'inline') {
          return null;
        }
        const intervening = [];
        for (let i = stack.length - 1; i > matchIdx; i--) {
          if (stack[i].type !== 'inline') return null;
          intervening.unshift(stack[i].id);
        }
        stack.length = matchIdx;
        for (const reopenedId of intervening) {
          const reopenedNode = { type: 'inline', id: reopenedId, children: [] };
          stack[stack.length - 1].children.push(reopenedNode);
          stack.push(reopenedNode);
        }
      }
    } else {
      const node = {
        type: meta.type === 'opaque' ? 'opaque' : 'inline',
        id,
        children: [],
      };
      stack[stack.length - 1].children.push(node);
      stack.push(node);
    }
  }

  if (lastIndex < text.length) {
    stack[stack.length - 1].children.push({
      type: 'text',
      value: unescapeXmlText(text.slice(lastIndex)),
    });
  }

  // Auto-close any remaining open inline tags (never auto-close opaque tags)
  while (stack.length > 1) {
    const top = stack.pop();
    if (top.type !== 'inline') return null;
  }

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

function coalesceTokens(tokens, leadWs = '', trailWs = '') {
  const out = [];
  for (const tok of tokens) {
    if (tok.type === 'text') {
      if (out.length > 0 && out[out.length - 1].type === 'text') {
        out[out.length - 1] = { type: 'text', value: out[out.length - 1].value + tok.value };
      } else {
        out.push({ type: 'text', value: tok.value });
      }
    } else {
      out.push(tok);
    }
  }
  if (leadWs) {
    if (out.length > 0 && out[0].type === 'text') {
      out[0] = { type: 'text', value: leadWs + out[0].value };
    } else {
      out.unshift({ type: 'text', value: leadWs });
    }
  }
  if (trailWs) {
    if (out.length > 0 && out[out.length - 1].type === 'text') {
      out[out.length - 1] = { type: 'text', value: out[out.length - 1].value + trailWs };
    } else {
      out.push({ type: 'text', value: trailWs });
    }
  }
  return out;
}

function tryApplyInPlace(rootChildrenNodes, tokens, nodeMap, leadWs, trailWs) {
  const textUpdates = [];
  const seenInlineIds = new Set();

  function matchLevel(domNodes, levelTokens, lWs, tWs) {
    const merged = coalesceTokens(levelTokens, lWs, tWs);
    const filteredDom = [];
    for (const n of domNodes) {
      if (n.nodeType === 1 && n.getAttribute && n.getAttribute('data-gpt-bilingual') === '1') {
        continue;
      }
      filteredDom.push(n);
    }

    if (filteredDom.length !== merged.length) return false;

    for (let i = 0; i < merged.length; i++) {
      const tok = merged[i];
      const domNode = filteredDom[i];
      if (tok.type === 'text') {
        if (domNode.nodeType !== 3) return false;
        textUpdates.push({ node: domNode, value: tok.value });
      } else if (tok.type === 'opaque') {
        if (domNode.nodeType !== 1 || domNode !== nodeMap.get(tok.id).node) return false;
      } else if (tok.type === 'inline') {
        if (domNode.nodeType !== 1 || domNode !== nodeMap.get(tok.id).node) return false;
        if (seenInlineIds.has(tok.id)) return false;
        seenInlineIds.add(tok.id);
        if (!matchLevel(Array.from(domNode.childNodes), tok.children, '', '')) {
          return false;
        }
      }
    }
    return true;
  }

  if (!matchLevel(rootChildrenNodes, tokens, leadWs, trailWs)) {
    return false;
  }

  for (const { node, value } of textUpdates) {
    node.nodeValue = value;
  }
  return true;
}

export function applyInlineBlockTranslation(blockUnit, translatedText, mode, doc = document, snapshotStore = null) {
  const el = blockUnit.element;
  const parsed = parsePlaceholderTokens(translatedText, blockUnit.nodeMap);
  if (!parsed) {
    return { ok: false, fallback: true };
  }

  if (mode === 'bilingual') {
    const segAttr = blockUnit.isSegment ? String(blockUnit.segmentIndex) : null;
    const existing = [];
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1 && c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') {
        if (segAttr === null || c.getAttribute('data-gpt-bilingual-seg') === segAttr) {
          existing.push(c);
        }
      }
    }
    for (const old of existing) el.removeChild(old);

    const span = doc.createElement('span');
    span.setAttribute('data-gpt-bilingual', '1');
    if (segAttr !== null) {
      span.setAttribute('data-gpt-bilingual-seg', segAttr);
    }
    span.setAttribute(
      'style',
      'display:block;margin-top:0.4em;padding:0.12em 0 0.12em 0.65em;border-left:2.5px solid rgba(110,168,255,0.75);opacity:0.88;font-size:0.94em;line-height:1.55;font-weight:normal;overflow-wrap:anywhere;word-break:break-word;'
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

    if (blockUnit.isSegment) {
      const anchor =
        blockUnit.anchorNode && blockUnit.anchorNode.parentNode === el
          ? blockUnit.anchorNode
          : null;
      el.insertBefore(span, anchor);
    } else {
      el.appendChild(span);
    }
    return { ok: true, fallback: false };
  }

  // Replace mode: snapshot original child tree once before mutating
  if (snapshotStore && !snapshotStore.has(el)) {
    snapshotStore.set(el, snapshotElementTree(el));
  }

  const currentNodes = blockUnit.isSegment
    ? blockUnit.activeNodes && blockUnit.activeNodes.every((n) => n.parentNode === el)
      ? blockUnit.activeNodes
      : blockUnit.segmentNodes.filter((n) => n.parentNode === el)
    : Array.from(el.childNodes);

  // Fast SPA-safe path: update existing text nodes in place when structure is unchanged
  if (tryApplyInPlace(currentNodes, parsed, blockUnit.nodeMap, blockUnit.leadWs, blockUnit.trailWs)) {
    return { ok: true, fallback: false };
  }

  // Structural rebuild when inline elements were reordered or split
  const usedInlineIds = new Set();
  const buildNodeTree = (tokens, parent) => {
    for (const tok of tokens) {
      if (tok.type === 'text') {
        parent.appendChild(doc.createTextNode(tok.value));
      } else if (tok.type === 'opaque') {
        parent.appendChild(blockUnit.nodeMap.get(tok.id).node);
      } else if (tok.type === 'inline') {
        const orig = blockUnit.nodeMap.get(tok.id).node;
        let targetEl;
        if (!usedInlineIds.has(tok.id)) {
          usedInlineIds.add(tok.id);
          while (orig.firstChild) orig.removeChild(orig.firstChild);
          targetEl = orig;
        } else {
          targetEl = orig.cloneNode(false);
          stripIdsRecursively(targetEl);
        }
        buildNodeTree(tok.children, targetEl);
        parent.appendChild(targetEl);
      }
    }
  };

  const frag = doc.createDocumentFragment();
  if (blockUnit.leadWs) frag.appendChild(doc.createTextNode(blockUnit.leadWs));
  buildNodeTree(parsed, frag);
  if (blockUnit.trailWs) frag.appendChild(doc.createTextNode(blockUnit.trailWs));

  if (blockUnit.isSegment) {
    const anchor =
      blockUnit.anchorNode && blockUnit.anchorNode.parentNode === el
        ? blockUnit.anchorNode
        : null;
    for (const oldNode of currentNodes) {
      if (oldNode.parentNode === el) el.removeChild(oldNode);
    }
    blockUnit.activeNodes = Array.from(frag.childNodes);
    el.insertBefore(frag, anchor);
  } else {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
    el.appendChild(frag);
  }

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
