import {
  beginStyleCache,
  endStyleCache,
  isExcludedElement,
  hasExcludedAncestor,
  isDisplayNone,
} from './filters.js';
import {
  serializeBrSegments,
  serializeInlineBlock,
  applyInlineBlockTranslation,
} from './inline-blocks.js';

export class PreservationController {
  constructor(translator) {
    this.translator = translator;
    this.observer = null;
    this.restoreTimer = null;
    this.pendingTargets = new Set();
    this.restoreGuard = new WeakMap();
  }

  attach() {
    const t = this.translator;
    if (this.observer || typeof MutationObserver !== 'function' || !document.body) {
      return;
    }

    const isUiOrBilingualNode = (node) => {
      if (!node) return false;
      if (node.nodeType === 1) {
        if (node.id === 'gpt-root-host') return true;
        if (node.getAttribute && node.getAttribute('data-gpt-bilingual') === '1') return true;
        if (isExcludedElement(node)) return true;
      }
      const baseEl = node.nodeType === 1 ? node : node.parentElement;
      if (!baseEl) return false;
      if (
        typeof baseEl.closest === 'function' &&
        baseEl.closest('#gpt-root-host,[data-gpt-bilingual="1"]')
      ) {
        return true;
      }
      return hasExcludedAncestor(baseEl);
    };

    this.observer = new MutationObserver((mutations) => {
      if (t.isApplyingDomUpdate > 0 || (t.state !== 'translated' && t.state !== 'translating')) {
        return;
      }
      for (const m of mutations) {
        if (m.type === 'characterData') {
          if (m.target && m.target.nodeType === 3 && !isUiOrBilingualNode(m.target)) {
            this.pendingTargets.add(m.target);
          }
        } else if (m.type === 'childList') {
          if (m.target && m.target.nodeType === 1 && !isUiOrBilingualNode(m.target)) {
            let needsParentCheck = t.blockTranslations.has(m.target);
            if (!needsParentCheck && m.removedNodes) {
              for (const r of m.removedNodes) {
                if (
                  t.trackedTextNodes.has(r) ||
                  (r.nodeType === 1 &&
                    r.getAttribute &&
                    r.getAttribute('data-gpt-bilingual') === '1')
                ) {
                  needsParentCheck = true;
                  break;
                }
              }
            }
            if (needsParentCheck) {
              this.pendingTargets.add(m.target);
            }
          }
          if (m.addedNodes) {
            for (const added of m.addedNodes) {
              if ((added.nodeType === 1 || added.nodeType === 3) && !isUiOrBilingualNode(added)) {
                this.pendingTargets.add(added);
              }
            }
          }
        }
      }
      if (this.pendingTargets.size > 0 && !this.restoreTimer) {
        this.restoreTimer = setTimeout(() => {
          this.restoreTimer = null;
          this.flush();
        }, 60);
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  detach() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.restoreTimer) {
      clearTimeout(this.restoreTimer);
      this.restoreTimer = null;
    }
    this.pendingTargets.clear();
  }

  resetGuard() {
    this.restoreGuard = new WeakMap();
  }

  _canRestoreNode(node) {
    if (!node) return false;
    const now = Date.now();
    const rec = this.restoreGuard.get(node);
    if (!rec || now - rec.windowStart > 2000) {
      this.restoreGuard.set(node, { count: 1, windowStart: now });
      return true;
    }
    if (rec.count >= 6) return false;
    rec.count += 1;
    return true;
  }

  _isSnapshotConnected(el, snap) {
    if (!el || !snap || !Array.isArray(snap.elementChildren)) return false;
    const rootEntry = snap.elementChildren.find((entry) => entry.element === el);
    if (!rootEntry || !Array.isArray(rootEntry.children) || rootEntry.children.length === 0) {
      return false;
    }
    for (const child of rootEntry.children) {
      if (child && child.parentNode === el) return true;
    }
    return false;
  }

  _hasIntactBilingualSpan(el, segIndex = null) {
    if (!el) return false;
    const segStr = segIndex !== null && segIndex !== undefined ? String(segIndex) : null;
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1 && c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') {
        if (segStr === null || c.getAttribute('data-gpt-bilingual-seg') === segStr) {
          return true;
        }
      }
    }
    return false;
  }

  flush() {
    const t = this.translator;
    if (
      (t.state !== 'translated' && t.state !== 'translating') ||
      this.pendingTargets.size === 0 ||
      t.sessionTranslations.size === 0
    ) {
      this.pendingTargets.clear();
      return;
    }

    const targets = Array.from(this.pendingTargets);
    this.pendingTargets.clear();
    const cfg = t.configStore.get();
    const restoredBlockSet = new Set();

    const isInsideUiOrBilingual = (node) => {
      if (!node) return true;
      const el = node.nodeType === 1 ? node : node.parentElement;
      if (!el) return true;
      if (
        typeof el.closest === 'function' &&
        el.closest('#gpt-root-host,[data-gpt-bilingual="1"]')
      ) {
        return true;
      }
      return isExcludedElement(el) || hasExcludedAncestor(el);
    };

    const restoreTextNode = (textNode) => {
      if (
        !textNode ||
        textNode.nodeType !== 3 ||
        !textNode.isConnected ||
        isInsideUiOrBilingual(textNode)
      ) {
        return false;
      }

      if (t.textTranslations.has(textNode) && t.textOriginals.has(textNode)) {
        if (cfg.displayMode === 'replace') {
          if (textNode.nodeValue === t.textTranslations.get(textNode)) return false;
        } else {
          const existingBilingual = t.textBilingualNodes.get(textNode);
          if (
            existingBilingual &&
            existingBilingual.isConnected &&
            existingBilingual === textNode.nextSibling &&
            textNode.nodeValue === t.textOriginals.get(textNode)
          ) {
            return false;
          }
        }
        const curRaw = textNode.nodeValue || '';
        const curMatch = curRaw.match(/^(\s*)([\s\S]*?)(\s*)$/);
        const curCore = curMatch ? curMatch[2] : curRaw.trim();
        if (
          curRaw === t.textOriginals.get(textNode) ||
          t.sessionTranslations.has(curCore) ||
          (cfg.displayMode === 'bilingual' && curRaw)
        ) {
          if (t.sessionTranslations.has(curCore)) {
            const newTranslated = t.sessionTranslations.get(curCore);
            t.textOriginals.set(textNode, curRaw);
            t.textRawTranslations.set(textNode, newTranslated);
            t.textTranslations.set(
              textNode,
              `${curMatch ? curMatch[1] : ''}${newTranslated}${curMatch ? curMatch[3] : ''}`
            );
          }
          if (!this._canRestoreNode(textNode)) return false;
          t._applyTextNodeMode(textNode, cfg.displayMode);
          return true;
        }
        return false;
      }

      const raw = textNode.nodeValue || '';
      const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
      const core = match ? match[2] : raw.trim();
      if (!core || !t.sessionTranslations.has(core)) return false;
      const translated = t.sessionTranslations.get(core);
      if (typeof translated !== 'string' || translated === core) return false;
      if (
        cfg.displayMode === 'bilingual' &&
        textNode.nextSibling &&
        textNode.nextSibling.nodeType === 1 &&
        textNode.nextSibling.getAttribute &&
        textNode.nextSibling.getAttribute('data-gpt-bilingual') === '1'
      ) {
        return false;
      }
      if (!this._canRestoreNode(textNode)) return false;
      t.processedTextNodes.add(textNode);
      t.textOriginals.set(textNode, raw);
      t.textRawTranslations.set(textNode, translated);
      t.textTranslations.set(
        textNode,
        `${match ? match[1] : ''}${translated}${match ? match[3] : ''}`
      );
      t.trackedTextNodes.add(textNode);
      t._applyTextNodeMode(textNode, cfg.displayMode);
      return true;
    };

    const restoreBlockElement = (el) => {
      if (
        !el ||
        el.nodeType !== 1 ||
        !el.isConnected ||
        isInsideUiOrBilingual(el) ||
        isDisplayNone(el)
      ) {
        return false;
      }

      const segments = serializeBrSegments(el);
      if (segments !== null) {
        const matched = [];
        for (const seg of segments) {
          const translated = t.sessionTranslations.get(seg.serialized);
          if (typeof translated === 'string' && translated !== seg.serialized) {
            if (
              cfg.displayMode === 'bilingual' &&
              this._hasIntactBilingualSpan(el, seg.segmentIndex)
            ) {
              continue;
            }
            matched.push({ seg, translated });
          }
        }
        if (matched.length > 0 && this._canRestoreNode(el)) {
          const existingSnap = t.blockSnapshots.get(el);
          if (existingSnap && !this._isSnapshotConnected(el, existingSnap)) {
            t.blockSnapshots.delete(el);
          }
          let appliedAny = false;
          const list = [];
          for (const { seg, translated } of matched) {
            const res = applyInlineBlockTranslation(
              seg,
              translated,
              cfg.displayMode,
              document,
              t.blockSnapshots
            );
            if (res.ok) {
              appliedAny = true;
              list.push({ unit: seg, translated });
            }
          }
          if (appliedAny) {
            t.processedBlocks.add(el);
            t.trackedBlocks.add(el);
            t.blockTranslations.set(el, list);
            restoredBlockSet.add(el);
            const markWalker = document.createTreeWalker(el, NodeFilter.SHOW_ALL);
            let desc;
            while ((desc = markWalker.nextNode())) {
              t.claimedBlockDescendants.add(desc);
            }
            return true;
          }
        }
      }

      const serialized = serializeInlineBlock(el);
      if (serialized && t.sessionTranslations.has(serialized.serialized)) {
        if (cfg.displayMode === 'bilingual' && this._hasIntactBilingualSpan(el)) {
          restoredBlockSet.add(el);
          return true;
        }
        const translated = t.sessionTranslations.get(serialized.serialized);
        if (typeof translated === 'string' && translated !== serialized.serialized) {
          if (!this._canRestoreNode(el)) return false;
          const existingSnap = t.blockSnapshots.get(el);
          if (existingSnap && !this._isSnapshotConnected(el, existingSnap)) {
            t.blockSnapshots.delete(el);
          }
          const res = applyInlineBlockTranslation(
            serialized,
            translated,
            cfg.displayMode,
            document,
            t.blockSnapshots
          );
          if (res.ok) {
            t.processedBlocks.add(el);
            t.trackedBlocks.add(el);
            t.blockTranslations.set(el, [{ unit: serialized, translated }]);
            restoredBlockSet.add(el);
            const markWalker = document.createTreeWalker(el, NodeFilter.SHOW_ALL);
            let desc;
            while ((desc = markWalker.nextNode())) {
              t.claimedBlockDescendants.add(desc);
            }
            return true;
          }
        }
      }

      return false;
    };

    const restoreSubtree = (rootEl) => {
      if (!rootEl || !rootEl.isConnected || isInsideUiOrBilingual(rootEl)) return;
      if (!rootEl.textContent || !rootEl.textContent.trim()) return;
      if (restoreBlockElement(rootEl)) return;

      const elWalker = document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT, {
        acceptNode: (el) => {
          if (isInsideUiOrBilingual(el) || isDisplayNone(el)) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      const candidateEls = [];
      let curEl;
      while ((curEl = elWalker.nextNode())) {
        candidateEls.push(curEl);
      }
      for (const descEl of candidateEls) {
        let p = descEl.parentElement;
        let insideRestored = false;
        while (p && p !== rootEl) {
          if (restoredBlockSet.has(p)) {
            insideRestored = true;
            break;
          }
          p = p.parentElement;
        }
        if (insideRestored) continue;
        restoreBlockElement(descEl);
      }

      const textWalker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => {
          if (isInsideUiOrBilingual(n)) return NodeFilter.FILTER_REJECT;
          let p = n.parentElement;
          while (p) {
            if (restoredBlockSet.has(p)) return NodeFilter.FILTER_REJECT;
            if (p === rootEl) break;
            p = p.parentElement;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      const candidateTexts = [];
      let tn;
      while ((tn = textWalker.nextNode())) {
        candidateTexts.push(tn);
      }
      for (const textNode of candidateTexts) {
        restoreTextNode(textNode);
      }
    };

    t.isApplyingDomUpdate += 1;
    beginStyleCache();
    try {
      for (const target of targets) {
        if (!target || !target.isConnected) continue;
        if (target.nodeType === 3) {
          let ancestor = target.parentElement;
          let handledByBlock = false;
          while (ancestor && ancestor !== document.body && ancestor !== document.documentElement) {
            if (t.blockTranslations.has(ancestor)) {
              handledByBlock = restoreBlockElement(ancestor);
              break;
            }
            ancestor = ancestor.parentElement;
          }
          if (!handledByBlock) {
            restoreTextNode(target);
          }
        } else if (target.nodeType === 1) {
          restoreSubtree(target);
        }
      }
    } finally {
      endStyleCache();
      t.isApplyingDomUpdate -= 1;
    }
  }
}
