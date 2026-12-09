import { shouldSkipText } from './lang-detect.js';
import {
  isExcludedElement,
  hasExcludedAncestor,
  isDisplayNone,
  isVisibilityHidden,
  hasHiddenAncestor,
  serializeInlineBlock,
  serializeBrSegments,
  applyInlineBlockTranslation,
  restoreElementSnapshot,
} from './inline-blocks.js';

export class DomTranslator {
  constructor(configStore, cache, client, hooks = {}) {
    this.configStore = configStore;
    this.cache = cache;
    this.client = client;
    this.hooks = hooks; // { onStateChange, onProgress, onToast }

    this.state = 'idle'; // 'idle' | 'translating' | 'translated' | 'original'
    this.isApplyingDomUpdate = 0;

    // Original / translated preservation
    this.blockSnapshots = new WeakMap();
    this.blockTranslations = new WeakMap();
    this.textOriginals = new WeakMap();
    this.textTranslations = new WeakMap();
    this.textRawTranslations = new WeakMap();
    this.textBilingualNodes = new WeakMap();
    this.attrOriginals = new WeakMap();
    this.attrTranslations = new WeakMap();
    this.trackedBlocks = new Set();
    this.trackedTextNodes = new Set();
    this.trackedAttrItems = []; // [{ el, attr }]
    this.originalDocTitle = null;
    this.translatedDocTitle = null;

    this.claimedBlockDescendants = new WeakSet();
    this.processedBlocks = new WeakSet();
    this.processedTextNodes = new WeakSet();
    this.processedAttrKeys = new WeakMap(); // element -> Set<attr>

    this.unitByKey = new Map();
    this.pendingQueue = [];
    this.inQueueKeys = new Set();
    this.totalDiscovered = 0;
    this.totalCompleted = 0;

    this.intersectionObserver = null;
    this.mutationObserver = null;
    this.preservationObserver = null;
    this.batchTimer = null;
    this.mutationTimer = null;
    this.restoreTimer = null;
    this.pendingMutationRoots = new Set();
    this.pendingRestoreTargets = new Set();
    this.sessionTranslations = new Map();
    this.restoreGuard = new WeakMap();
    this.activeWorkers = 0;
    this.abortController = null;
    this.isPausedHidden = false;
    this.nextUnitId = 1;
    this.pageApiCalls = 0;
    this.appliedUnitsCount = 0;
    this.hadBatchError = false;
    this.lastErrorMsg = '';
    this.bypassCacheForRun = false;
  }

  _emitState() {
    if (typeof this.hooks.onStateChange === 'function') {
      this.hooks.onStateChange(this.state);
    }
  }

  _emitProgress() {
    if (typeof this.hooks.onProgress === 'function') {
      this.hooks.onProgress({
        completed: this.totalCompleted,
        total: this.totalDiscovered,
        state: this.state,
      });
    }
  }

  _toast(msg, kind = 'info') {
    if (typeof this.hooks.onToast === 'function') {
      this.hooks.onToast(msg, kind);
    }
  }

  start(opts = {}) {
    if (this.state === 'translating') return;

    const cfg = this.configStore.get();
    if (!cfg.apiKeys || cfg.apiKeys.length === 0) {
      this._toast('Add at least one API key in Settings first.', 'warn');
      if (typeof this.hooks.onRequireKeys === 'function') {
        this.hooks.onRequireKeys();
      }
      return;
    }

    this.bypassCacheForRun = Boolean(opts && opts.bypassCache);
    this.abortController = new AbortController();
    this.state = 'translating';
    this.pageApiCalls = 0;
    this.appliedUnitsCount = 0;
    this.hadBatchError = false;
    this.lastErrorMsg = '';
    this._emitState();

    this._setupObservers();
    this._scanRoot(document.body || document.documentElement);
    this._enqueueDocumentTitle();
    this._scheduleBatchDrain();
  }

  toggle() {
    if (this.state === 'idle') {
      this.start();
    } else if (this.state === 'translating') {
      this.stopAndShowOriginal();
    } else if (this.state === 'translated') {
      this.showOriginal();
    } else if (this.state === 'original') {
      this.showTranslated();
    }
  }

  clearSession() {
    this.showOriginal();
    this._teardownObservers();
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.claimedBlockDescendants = new WeakSet();
    this.processedBlocks = new WeakSet();
    this.processedTextNodes = new WeakSet();
    this.processedAttrKeys = new WeakMap();
    this.blockTranslations = new WeakMap();
    this.textTranslations = new WeakMap();
    this.textRawTranslations = new WeakMap();
    this.textBilingualNodes = new WeakMap();
    this.attrTranslations = new WeakMap();
    this.trackedBlocks.clear();
    this.trackedTextNodes.clear();
    this.trackedAttrItems = [];
    this.translatedDocTitle = null;
    this.unitByKey.clear();
    this.sessionTranslations.clear();
    this.restoreGuard = new WeakMap();
    this.pendingQueue = [];
    this.inQueueKeys.clear();
    this.totalDiscovered = 0;
    this.totalCompleted = 0;
    this.pageApiCalls = 0;
    this.appliedUnitsCount = 0;
    this.hadBatchError = false;
    this.lastErrorMsg = '';
    this.bypassCacheForRun = false;
    this.state = 'idle';
    this._emitState();
    this._emitProgress();
  }

  retranslate() {
    this.clearSession();
    this.start({ bypassCache: true });
  }

  stopAndShowOriginal() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.pendingQueue = [];
    this.inQueueKeys.clear();
    this.showOriginal();
  }

  _removeTextBilingualSpan(textNode) {
    const existing = this.textBilingualNodes.get(textNode);
    if (existing) {
      if (existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
      this.textBilingualNodes.delete(textNode);
    }
  }

  _createTextBilingualSpan(textNode, translatedText) {
    let useInline = false;
    let cur = textNode.parentElement;
    for (let depth = 0; depth < 2 && cur; depth++) {
      const tag = (cur.tagName || '').toUpperCase();
      const cls = typeof cur.className === 'string' ? cur.className : '';
      if (
        tag === 'BUTTON' ||
        tag === 'A' ||
        tag === 'OPTION' ||
        tag === 'SUMMARY' ||
        /\b(badge|chip|tag|mark|btn|pill)\b/i.test(cls)
      ) {
        useInline = true;
        break;
      }
      cur = cur.parentElement;
    }

    const span = document.createElement('span');
    span.setAttribute('data-gpt-bilingual', '1');
    span.setAttribute(
      'style',
      useInline
        ? 'display:inline-block;margin-left:0.4em;padding-left:0.4em;border-left:2px solid rgba(110,168,255,0.75);opacity:0.88;font-size:0.92em;font-weight:normal;overflow-wrap:anywhere;'
        : 'display:block;margin-top:0.35em;padding:0.1em 0 0.1em 0.6em;border-left:2.5px solid rgba(110,168,255,0.75);opacity:0.88;font-size:0.94em;line-height:1.55;font-weight:normal;overflow-wrap:anywhere;word-break:break-word;'
    );
    span.textContent = translatedText;
    return span;
  }

  _applyTextNodeMode(node, mode) {
    this._removeTextBilingualSpan(node);
    if (mode === 'bilingual') {
      if (this.textOriginals.has(node)) {
        node.nodeValue = this.textOriginals.get(node);
      }
      const rawTrans = this.textRawTranslations.get(node);
      if (typeof rawTrans === 'string' && node.parentNode) {
        const span = this._createTextBilingualSpan(node, rawTrans.trim() || rawTrans);
        node.parentNode.insertBefore(span, node.nextSibling);
        this.textBilingualNodes.set(node, span);
      }
    } else if (this.textTranslations.has(node)) {
      node.nodeValue = this.textTranslations.get(node);
    }
  }

  showOriginal() {
    this._teardownObservers();
    this.isApplyingDomUpdate += 1;
    try {
      for (const el of Array.from(this.trackedBlocks)) {
        if (!el.isConnected) {
          this.trackedBlocks.delete(el);
          continue;
        }
        const bilingualNodes = [];
        for (let c = el.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 1 && c.getAttribute && c.getAttribute('data-gpt-bilingual') === '1') {
            bilingualNodes.push(c);
          }
        }
        for (const b of bilingualNodes) el.removeChild(b);

        const snap = this.blockSnapshots.get(el);
        if (snap) {
          restoreElementSnapshot(el, snap);
        }
      }

      for (const node of Array.from(this.trackedTextNodes)) {
        this._removeTextBilingualSpan(node);
        if (!node.isConnected) {
          this.trackedTextNodes.delete(node);
          continue;
        }
        if (this.textOriginals.has(node)) {
          node.nodeValue = this.textOriginals.get(node);
        }
      }

      this.trackedAttrItems = this.trackedAttrItems.filter(({ el }) => el && el.isConnected);
      for (const { el, attr } of this.trackedAttrItems) {
        const map = this.attrOriginals.get(el);
        if (map && map.has(attr)) {
          el.setAttribute(attr, map.get(attr));
          if (attr === 'value' && 'value' in el) el.value = map.get(attr);
        }
      }

      if (this.originalDocTitle !== null) {
        document.title = this.originalDocTitle;
      }
    } finally {
      this.isApplyingDomUpdate -= 1;
    }

    this.state = 'original';
    this._emitState();
    this._emitProgress();
  }

  showTranslated() {
    const cfg = this.configStore.get();
    this.isApplyingDomUpdate += 1;
    try {
      for (const el of Array.from(this.trackedBlocks)) {
        if (!el.isConnected) {
          this.trackedBlocks.delete(el);
          continue;
        }
        const list = this.blockTranslations.get(el);
        if (Array.isArray(list)) {
          for (const info of list) {
            applyInlineBlockTranslation(
              info.unit,
              info.translated,
              cfg.displayMode,
              document,
              this.blockSnapshots
            );
          }
        }
      }

      for (const node of Array.from(this.trackedTextNodes)) {
        if (!node.isConnected) {
          this._removeTextBilingualSpan(node);
          this.trackedTextNodes.delete(node);
          continue;
        }
        this._applyTextNodeMode(node, cfg.displayMode);
      }

      this.trackedAttrItems = this.trackedAttrItems.filter(({ el }) => el && el.isConnected);
      for (const { el, attr } of this.trackedAttrItems) {
        const map = this.attrTranslations.get(el);
        if (map && map.has(attr)) {
          el.setAttribute(attr, map.get(attr));
          if (attr === 'value' && 'value' in el) el.value = map.get(attr);
        }
      }

      if (this.translatedDocTitle !== null) {
        document.title = this.translatedDocTitle;
      }
    } finally {
      this.isApplyingDomUpdate -= 1;
    }

    this.state = 'translated';
    this._setupObservers();
    this._emitState();
    this._emitProgress();
  }

  _setupObservers() {
    const cfg = this.configStore.get();
    if (
      cfg.observeDynamic &&
      !this.mutationObserver &&
      typeof MutationObserver === 'function' &&
      document.body
    ) {
      this.mutationObserver = new MutationObserver((mutations) => {
        if (this.isApplyingDomUpdate > 0 || (this.state !== 'translating' && this.state !== 'translated')) {
          return;
        }
        for (const m of mutations) {
          if (m.type === 'childList') {
            for (const node of m.addedNodes) {
              if (
                node.nodeType === 1 &&
                !isExcludedElement(node) &&
                !hasExcludedAncestor(node) &&
                !isDisplayNone(node) &&
                !hasHiddenAncestor(node)
              ) {
                this.pendingMutationRoots.add(node);
              } else if (
                node.nodeType === 3 &&
                node.parentElement &&
                !hasExcludedAncestor(node.parentElement) &&
                !hasHiddenAncestor(node.parentElement)
              ) {
                this.pendingMutationRoots.add(node.parentElement);
              }
            }
          }
        }
        if (this.pendingMutationRoots.size > 0 && !this.mutationTimer) {
          this.mutationTimer = setTimeout(() => {
            this.mutationTimer = null;
            const roots = Array.from(this.pendingMutationRoots);
            this.pendingMutationRoots.clear();
            for (const r of roots) {
              if (document.contains(r)) {
                this._scanRoot(r);
              }
            }
            this._scheduleBatchDrain();
          }, 1500);
        }
      });

      this.mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
      });
    }

    if (!this.preservationObserver && typeof MutationObserver === 'function' && document.body) {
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

      this.preservationObserver = new MutationObserver((mutations) => {
        if (
          this.isApplyingDomUpdate > 0 ||
          (this.state !== 'translated' && this.state !== 'translating')
        ) {
          return;
        }
        for (const m of mutations) {
          if (m.type === 'characterData') {
            if (m.target && m.target.nodeType === 3 && !isUiOrBilingualNode(m.target)) {
              this.pendingRestoreTargets.add(m.target);
            }
          } else if (m.type === 'childList') {
            if (m.target && m.target.nodeType === 1 && !isUiOrBilingualNode(m.target)) {
              let needsParentCheck = this.blockTranslations.has(m.target);
              if (!needsParentCheck && m.removedNodes) {
                for (const r of m.removedNodes) {
                  if (
                    this.trackedTextNodes.has(r) ||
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
                this.pendingRestoreTargets.add(m.target);
              }
            }
            if (m.addedNodes) {
              for (const added of m.addedNodes) {
                if ((added.nodeType === 1 || added.nodeType === 3) && !isUiOrBilingualNode(added)) {
                  this.pendingRestoreTargets.add(added);
                }
              }
            }
          }
        }
        if (this.pendingRestoreTargets.size > 0 && !this.restoreTimer) {
          this.restoreTimer = setTimeout(() => {
            this.restoreTimer = null;
            this._restoreClobberedTranslations();
          }, 60);
        }
      });

      this.preservationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    if (!this._visibilityBound) {
      this._visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        this.isPausedHidden = document.hidden === true;
        if (!this.isPausedHidden && this.pendingQueue.length > 0) {
          this._scheduleBatchDrain();
        }
      });
    }
  }

  _teardownObservers() {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
    if (this.preservationObserver) {
      this.preservationObserver.disconnect();
      this.preservationObserver = null;
    }
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
    if (this.mutationTimer) {
      clearTimeout(this.mutationTimer);
      this.mutationTimer = null;
    }
    if (this.restoreTimer) {
      clearTimeout(this.restoreTimer);
      this.restoreTimer = null;
    }
    this.pendingMutationRoots.clear();
    this.pendingRestoreTargets.clear();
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

  _restoreClobberedTranslations() {
    if (
      (this.state !== 'translated' && this.state !== 'translating') ||
      this.pendingRestoreTargets.size === 0 ||
      this.sessionTranslations.size === 0
    ) {
      this.pendingRestoreTargets.clear();
      return;
    }

    const targets = Array.from(this.pendingRestoreTargets);
    this.pendingRestoreTargets.clear();
    const cfg = this.configStore.get();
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

      if (this.textTranslations.has(textNode) && this.textOriginals.has(textNode)) {
        if (cfg.displayMode === 'replace') {
          if (textNode.nodeValue === this.textTranslations.get(textNode)) return false;
        } else {
          const existingBilingual = this.textBilingualNodes.get(textNode);
          if (
            existingBilingual &&
            existingBilingual.isConnected &&
            existingBilingual === textNode.nextSibling &&
            textNode.nodeValue === this.textOriginals.get(textNode)
          ) {
            return false;
          }
        }
        const curRaw = textNode.nodeValue || '';
        const curMatch = curRaw.match(/^(\s*)([\s\S]*?)(\s*)$/);
        const curCore = curMatch ? curMatch[2] : curRaw.trim();
        if (
          curRaw === this.textOriginals.get(textNode) ||
          this.sessionTranslations.has(curCore) ||
          (cfg.displayMode === 'bilingual' && curRaw)
        ) {
          if (this.sessionTranslations.has(curCore)) {
            const newTranslated = this.sessionTranslations.get(curCore);
            this.textOriginals.set(textNode, curRaw);
            this.textRawTranslations.set(textNode, newTranslated);
            this.textTranslations.set(
              textNode,
              `${curMatch ? curMatch[1] : ''}${newTranslated}${curMatch ? curMatch[3] : ''}`
            );
          }
          if (!this._canRestoreNode(textNode)) return false;
          this._applyTextNodeMode(textNode, cfg.displayMode);
          return true;
        }
        return false;
      }

      const raw = textNode.nodeValue || '';
      const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
      const core = match ? match[2] : raw.trim();
      if (!core || !this.sessionTranslations.has(core)) return false;
      const translated = this.sessionTranslations.get(core);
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
      this.processedTextNodes.add(textNode);
      this.textOriginals.set(textNode, raw);
      this.textRawTranslations.set(textNode, translated);
      this.textTranslations.set(
        textNode,
        `${match ? match[1] : ''}${translated}${match ? match[3] : ''}`
      );
      this.trackedTextNodes.add(textNode);
      this._applyTextNodeMode(textNode, cfg.displayMode);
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
          const translated = this.sessionTranslations.get(seg.serialized);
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
          this.blockSnapshots.delete(el);
          let appliedAny = false;
          const list = [];
          for (const { seg, translated } of matched) {
            const res = applyInlineBlockTranslation(
              seg,
              translated,
              cfg.displayMode,
              document,
              this.blockSnapshots
            );
            if (res.ok) {
              appliedAny = true;
              list.push({ unit: seg, translated });
            }
          }
          if (appliedAny) {
            this.processedBlocks.add(el);
            this.trackedBlocks.add(el);
            this.blockTranslations.set(el, list);
            restoredBlockSet.add(el);
            const markWalker = document.createTreeWalker(el, NodeFilter.SHOW_ALL);
            let desc;
            while ((desc = markWalker.nextNode())) {
              this.claimedBlockDescendants.add(desc);
            }
            return true;
          }
        }
      }

      const serialized = serializeInlineBlock(el);
      if (serialized && this.sessionTranslations.has(serialized.serialized)) {
        if (cfg.displayMode === 'bilingual' && this._hasIntactBilingualSpan(el)) {
          restoredBlockSet.add(el);
          return true;
        }
        const translated = this.sessionTranslations.get(serialized.serialized);
        if (typeof translated === 'string' && translated !== serialized.serialized) {
          if (!this._canRestoreNode(el)) return false;
          this.blockSnapshots.delete(el);
          const res = applyInlineBlockTranslation(
            serialized,
            translated,
            cfg.displayMode,
            document,
            this.blockSnapshots
          );
          if (res.ok) {
            this.processedBlocks.add(el);
            this.trackedBlocks.add(el);
            this.blockTranslations.set(el, [{ unit: serialized, translated }]);
            restoredBlockSet.add(el);
            const markWalker = document.createTreeWalker(el, NodeFilter.SHOW_ALL);
            let desc;
            while ((desc = markWalker.nextNode())) {
              this.claimedBlockDescendants.add(desc);
            }
            return true;
          }
        }
      }

      return false;
    };

    const restoreSubtree = (rootEl) => {
      if (!rootEl || !rootEl.isConnected || isInsideUiOrBilingual(rootEl)) return;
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

    this.isApplyingDomUpdate += 1;
    try {
      for (const target of targets) {
        if (!target || !target.isConnected) continue;
        if (target.nodeType === 3) {
          let ancestor = target.parentElement;
          let handledByBlock = false;
          while (ancestor && ancestor !== document.body && ancestor !== document.documentElement) {
            if (this.blockTranslations.has(ancestor)) {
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
      this.isApplyingDomUpdate -= 1;
    }
  }

  _enqueueDocumentTitle() {
    const title = document.title;
    const cfg = this.configStore.get();
    const pageLang = document.documentElement ? document.documentElement.lang : '';
    if (!title || shouldSkipText(title, cfg.targetLang, pageLang, cfg.skipSameLang)) {
      return;
    }
    if (this.originalDocTitle === null) {
      this.originalDocTitle = title;
    }
    const unit = {
      id: this.nextUnitId++,
      kind: 'title',
      text: title.trim(),
      key: 'doc_title',
    };
    this.totalDiscovered += 1;
    this._enqueueUnit(unit, true);
  }

  _scanRoot(root) {
    if (
      !root ||
      isExcludedElement(root) ||
      hasExcludedAncestor(root) ||
      isDisplayNone(root) ||
      hasHiddenAncestor(root)
    ) {
      return;
    }

    const cfg = this.configStore.get();
    const pageLang = document.documentElement ? document.documentElement.lang : '';
    const deferredCacheHits = [];

    // 1. Scan prose blocks for hybrid inline placeholder serialization
    const elWalker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (el) => {
        if (isDisplayNone(el)) {
          return NodeFilter.FILTER_REJECT;
        }
        const tag = (el.tagName || '').toUpperCase();
        const isFormTextControl = tag === 'INPUT' || tag === 'TEXTAREA';
        if (!isFormTextControl && isExcludedElement(el)) {
          return NodeFilter.FILTER_REJECT;
        }
        if (
          isFormTextControl &&
          ((el.getAttribute && el.getAttribute('translate') === 'no') ||
            (el.classList && el.classList.contains('notranslate')))
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    const candidateElements = [root];
    let curEl;
    while ((curEl = elWalker.nextNode())) {
      candidateElements.push(curEl);
    }

    for (const el of candidateElements) {
      if (this.processedBlocks.has(el) || this.claimedBlockDescendants.has(el)) continue;
      if (isVisibilityHidden(el)) continue;

      const segments = serializeBrSegments(el);
      if (segments !== null) {
        this.processedBlocks.add(el);
        for (const seg of segments) {
          for (const segNode of seg.segmentNodes) {
            this.claimedBlockDescendants.add(segNode);
            if (segNode.nodeType === 1) {
              const markWalker = document.createTreeWalker(segNode, NodeFilter.SHOW_ALL);
              let desc;
              while ((desc = markWalker.nextNode())) {
                this.claimedBlockDescendants.add(desc);
              }
            }
          }
          if (shouldSkipText(seg.serialized, cfg.targetLang, pageLang, cfg.skipSameLang)) {
            continue;
          }
          const unit = {
            id: this.nextUnitId++,
            kind: 'block',
            element: el,
            blockUnit: seg,
            text: seg.serialized,
            key: `b_${el.tagName}_s${seg.segmentIndex}_${this.nextUnitId}`,
          };
          this.totalDiscovered += 1;
          this._enqueueUnit(unit, false, deferredCacheHits);
        }
        continue;
      }

      const serialized = serializeInlineBlock(el);
      if (serialized) {
        if (shouldSkipText(serialized.serialized, cfg.targetLang, pageLang, cfg.skipSameLang)) {
          continue;
        }
        this.processedBlocks.add(el);
        // Mark all descendant elements & text nodes as claimed by this block
        const markWalker = document.createTreeWalker(el, NodeFilter.SHOW_ALL);
        let desc;
        while ((desc = markWalker.nextNode())) {
          this.claimedBlockDescendants.add(desc);
        }

        const unit = {
          id: this.nextUnitId++,
          kind: 'block',
          element: el,
          blockUnit: serialized,
          text: serialized.serialized,
          key: `b_${el.tagName}_${this.nextUnitId}`,
        };
        this.totalDiscovered += 1;
        this._enqueueUnit(unit, false, deferredCacheHits);
      }
    }

    // 2. Scan remaining unclaimed text nodes
    const textWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        if (this.claimedBlockDescendants.has(node) || this.processedTextNodes.has(node)) {
          return NodeFilter.FILTER_REJECT;
        }
        if (
          hasExcludedAncestor(node.parentElement) ||
          hasHiddenAncestor(node.parentElement) ||
          isVisibilityHidden(node.parentElement)
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let textNode;
    while ((textNode = textWalker.nextNode())) {
      const raw = textNode.nodeValue || '';
      const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
      const core = match ? match[2] : raw.trim();
      if (!core || shouldSkipText(core, cfg.targetLang, pageLang, cfg.skipSameLang)) {
        continue;
      }
      this.processedTextNodes.add(textNode);
      const unit = {
        id: this.nextUnitId++,
        kind: 'text',
        node: textNode,
        leadWs: match ? match[1] : '',
        trailWs: match ? match[3] : '',
        text: core,
        key: `t_${this.nextUnitId}`,
      };
      this.totalDiscovered += 1;
      this._enqueueUnit(unit, false, deferredCacheHits);
    }

    // 3. Scan attributes if enabled
    if (cfg.translateAttributes) {
      const attrNames = ['placeholder', 'title', 'alt', 'aria-label'];
      for (const el of candidateElements) {
        let seenSet = this.processedAttrKeys.get(el);
        if (!seenSet) {
          seenSet = new Set();
          this.processedAttrKeys.set(el, seenSet);
        }

        const attrsToCheck = [...attrNames];
        if (
          (el.tagName || '').toUpperCase() === 'INPUT' &&
          (el.type === 'button' || el.type === 'submit' || el.type === 'reset')
        ) {
          attrsToCheck.push('value');
        }

        for (const attr of attrsToCheck) {
          if (seenSet.has(attr)) continue;
          const val = el.getAttribute ? el.getAttribute(attr) : null;
          if (!val || shouldSkipText(val, cfg.targetLang, pageLang, cfg.skipSameLang)) continue;

          seenSet.add(attr);
          const unit = {
            id: this.nextUnitId++,
            kind: 'attr',
            element: el,
            attr,
            text: val.trim(),
            key: `a_${attr}_${this.nextUnitId}`,
          };
          this.totalDiscovered += 1;
          this._enqueueUnit(unit, false, deferredCacheHits);
        }
      }
    }

    // Apply cached translations only after all DOM walkers complete
    for (const { unit, cached } of deferredCacheHits) {
      if (this._applyUnitTranslation(unit, cached)) {
        this.appliedUnitsCount += 1;
      }
      this.totalCompleted += 1;
    }

    this._emitProgress();
  }

  _enqueueUnit(unit, front = false, deferredCacheHits = null) {
    if (this.inQueueKeys.has(unit.key)) return;

    const cfg = this.configStore.get();
    if (cfg.enableCache && !this.bypassCacheForRun) {
      const cached = this.cache.get(cfg.targetLang, cfg.style, unit.text);
      if (cached !== null) {
        if (deferredCacheHits) {
          deferredCacheHits.push({ unit, cached });
        } else {
          if (this._applyUnitTranslation(unit, cached)) {
            this.appliedUnitsCount += 1;
          }
          this.totalCompleted += 1;
          this._emitProgress();
        }
        return;
      }
    }

    this.inQueueKeys.add(unit.key);
    if (front) {
      this.pendingQueue.unshift(unit);
    } else {
      this.pendingQueue.push(unit);
    }
  }

  _unmarkUnitForRetry(unit) {
    if (!unit) return;
    if (unit.kind === 'block' && unit.element) {
      this.processedBlocks.delete(unit.element);
      try {
        if (unit.blockUnit && unit.blockUnit.isSegment && Array.isArray(unit.blockUnit.segmentNodes)) {
          for (const segNode of unit.blockUnit.segmentNodes) {
            this.claimedBlockDescendants.delete(segNode);
            if (segNode.nodeType === 1) {
              const w = document.createTreeWalker(segNode, NodeFilter.SHOW_ALL);
              let desc;
              while ((desc = w.nextNode())) {
                this.claimedBlockDescendants.delete(desc);
              }
            }
          }
        } else {
          const w = document.createTreeWalker(unit.element, NodeFilter.SHOW_ALL);
          let desc;
          while ((desc = w.nextNode())) {
            this.claimedBlockDescendants.delete(desc);
          }
        }
      } catch (_) {
        // Ignore
      }
    } else if (unit.kind === 'text' && unit.node) {
      this.processedTextNodes.delete(unit.node);
    } else if (unit.kind === 'attr' && unit.element) {
      const s = this.processedAttrKeys.get(unit.element);
      if (s) s.delete(unit.attr);
    }
  }

  _scheduleBatchDrain() {
    if (this.batchTimer || this.isPausedHidden) return;
    this.batchTimer = setTimeout(() => {
      this.batchTimer = null;
      this._drainQueue();
    }, 120);
  }

  _finishIfDone() {
    if (this.pendingQueue.length === 0 && this.activeWorkers === 0 && this.state === 'translating') {
      this.bypassCacheForRun = false;
      const cfg = this.configStore.get();
      this.cache.flush();

      if (this.hadBatchError && this.appliedUnitsCount === 0) {
        this.state = 'idle';
        this._emitState();
        this._emitProgress();
        return;
      }

      if (this.hadBatchError && this.appliedUnitsCount > 0) {
        this.state = 'translated';
        this._emitState();
        this._emitProgress();
        this._toast(
          `Translated ${this.appliedUnitsCount} items (some failed: ${this.lastErrorMsg})`,
          'warn'
        );
        return;
      }

      if (this.appliedUnitsCount === 0) {
        this.state = 'idle';
        this._emitState();
        this._emitProgress();
        this._toast(`Nothing to translate on this page (already in ${cfg.targetLang} or empty)`, 'info');
        return;
      }

      this.state = 'translated';
      this._emitState();
      this._emitProgress();
      const modelInfo = this.pageApiCalls > 0 && this.client.lastModelUsed
        ? ` (${this.client.lastModelUsed})`
        : this.pageApiCalls === 0
          ? ' (from cache)'
          : '';
      this._toast(
        `Translated ${this.appliedUnitsCount} items in ${this.pageApiCalls} API call${this.pageApiCalls === 1 ? '' : 's'}${modelInfo}`,
        'info'
      );
    }
  }

  _drainQueue() {
    if (this.isPausedHidden || this.state === 'original' || this.state === 'idle') return;
    const cfg = this.configStore.get();

    if (this.pendingQueue.length === 0) {
      this._finishIfDone();
      return;
    }

    if (this.state !== 'translating') {
      this.state = 'translating';
      this._emitState();
    }

    // Deduplicate identical strings across pendingQueue before dispatching batches
    const groupsByText = new Map();
    const orderedGroups = [];
    for (const unit of this.pendingQueue) {
      let g = groupsByText.get(unit.text);
      if (!g) {
        g = { id: unit.id, text: unit.text, units: [] };
        groupsByText.set(unit.text, g);
        orderedGroups.push(g);
      }
      g.units.push(unit);
    }

    const tiers =
      typeof this.configStore.getActiveModelTiers === 'function'
        ? this.configStore.getActiveModelTiers()
        : [];
    const primaryPoolSize =
      tiers[0] && tiers[0].mode === 'alternate' ? Math.max(1, tiers[0].models.length) : 1;
    const maxConcurrency = Math.min(
      cfg.concurrency,
      Math.max(1, cfg.apiKeys.length * primaryPoolSize)
    );
    let groupOffset = 0;

    while (this.activeWorkers < maxConcurrency && groupOffset < orderedGroups.length) {
      const batchGroups = [];
      let chars = 0;
      while (groupOffset < orderedGroups.length && batchGroups.length < cfg.batchMaxItems) {
        const g = orderedGroups[groupOffset];
        const gLen = (g.text || '').length;
        if (batchGroups.length > 0 && chars + gLen > cfg.batchMaxChars) break;
        batchGroups.push(g);
        chars += gLen;
        groupOffset += 1;
      }
      if (batchGroups.length === 0) break;

      const dispatchedSet = new Set();
      for (const g of batchGroups) {
        for (const u of g.units) dispatchedSet.add(u);
      }
      this.pendingQueue = this.pendingQueue.filter((u) => !dispatchedSet.has(u));
      this._dispatchBatch(batchGroups);
    }
  }

  async _dispatchBatch(groupsBatch) {
    this.activeWorkers += 1;
    this.pageApiCalls += 1;
    const cfg = this.configStore.get();
    const signal = this.abortController ? this.abortController.signal : undefined;
    const groupById = new Map(groupsBatch.map((g) => [g.id, g]));
    const appliedGroupIds = new Set();
    let appliedInBatch = 0;

    const applyGroupResult = (group, translated) => {
      if (!group || appliedGroupIds.has(group.id)) return;
      appliedGroupIds.add(group.id);
      let appliedInGroup = 0;
      for (const unit of group.units) {
        this.inQueueKeys.delete(unit.key);
        if (typeof translated === 'string') {
          if (this._applyUnitTranslation(unit, translated)) {
            appliedInBatch += 1;
            appliedInGroup += 1;
            this.appliedUnitsCount += 1;
          }
        } else {
          this._unmarkUnitForRetry(unit);
        }
        this.totalCompleted += 1;
      }
      const hasBlockUnit = group.units.some((u) => u.kind === 'block');
      if (typeof translated === 'string' && cfg.enableCache && (!hasBlockUnit || appliedInGroup > 0)) {
        this.cache.set(cfg.targetLang, cfg.style, group.text, translated);
      }
      this._emitProgress();
    };

    try {
      const uniqueItems = groupsBatch.map((g) => ({ id: g.id, text: g.text }));
      const resultMap = await this.client.translateBatch(uniqueItems, document.title, {
        signal,
        onItem: (groupId, translated) => {
          if (signal && signal.aborted) return;
          const group = groupById.get(groupId);
          if (group && !appliedGroupIds.has(group.id)) {
            applyGroupResult(group, translated);
          }
        },
        onModelSwitch: (fromModel, toModel) => {
          this._toast(`Quota fallback: ${fromModel} → ${toModel}`, 'info');
        },
        onStatus: (msg) => {
          this._toast(msg, 'warn');
        },
      });

      if (signal && signal.aborted) return;

      for (const group of groupsBatch) {
        if (appliedGroupIds.has(group.id)) continue;
        applyGroupResult(group, resultMap.get(group.id));
      }

      if (appliedInBatch === 0 && groupsBatch.length > 0 && resultMap.size === 0) {
        console.warn(
          '[Gemini Page Translator]',
          'Model returned 0 matching translations for batch of',
          groupsBatch.length
        );
        this.hadBatchError = true;
        this.lastErrorMsg = 'Model returned no matching translations';
        this._toast('Translation response had no matching items.', 'warn');
      }

      this._emitProgress();
    } catch (err) {
      if (!err || !err.isAbort) {
        const msg = (err && err.message) || 'Translation error';
        console.error('[Gemini Page Translator]', 'Batch failed:', err);
        this.hadBatchError = true;
        this.lastErrorMsg = msg;
        this._toast(msg, 'error');
      }
      for (const group of groupsBatch) {
        if (appliedGroupIds.has(group.id)) continue;
        for (const unit of group.units) {
          this.inQueueKeys.delete(unit.key);
          this._unmarkUnitForRetry(unit);
        }
      }
    } finally {
      this.activeWorkers -= 1;
      this.cache.flush();
      if (!signal || !signal.aborted) {
        if (this.pendingQueue.length > 0) {
          this._scheduleBatchDrain();
        } else {
          this._finishIfDone();
        }
      }
    }
  }

  _applyUnitTranslation(unit, translated) {
    const cfg = this.configStore.get();
    const pageLang = document.documentElement ? document.documentElement.lang : '';

    this.isApplyingDomUpdate += 1;
    try {
      if (unit.kind === 'title') {
        if (this.originalDocTitle === null) this.originalDocTitle = document.title;
        this.translatedDocTitle = translated;
        document.title = translated;
        return true;
      }

      if (unit.kind === 'block') {
        const res = applyInlineBlockTranslation(
          unit.blockUnit,
          translated,
          cfg.displayMode,
          document,
          this.blockSnapshots
        );
        if (res.ok) {
          this.sessionTranslations.set(unit.text, translated);
          this.trackedBlocks.add(unit.element);
          let list = this.blockTranslations.get(unit.element);
          if (!list) {
            list = [];
            this.blockTranslations.set(unit.element, list);
          }
          const idx = list.findIndex((item) => item.unit === unit.blockUnit);
          if (idx >= 0) {
            list[idx] = { unit: unit.blockUnit, translated };
          } else {
            list.push({ unit: unit.blockUnit, translated });
          }
          return true;
        }
        if (res.fallback) {
          // Safe fallback: extract plain text nodes inside this block instead
          const tw = document.createTreeWalker(unit.element, NodeFilter.SHOW_TEXT, {
            acceptNode: (n) => {
              if (hasExcludedAncestor(n.parentElement)) return NodeFilter.FILTER_REJECT;
              return NodeFilter.FILTER_ACCEPT;
            },
          });
          let tn;
          while ((tn = tw.nextNode())) {
            const raw = tn.nodeValue || '';
            const m = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
            const core = m ? m[2] : raw.trim();
            if (!core || shouldSkipText(core, cfg.targetLang, pageLang, cfg.skipSameLang)) {
              continue;
            }
            if (this.processedTextNodes.has(tn)) continue;
            this.processedTextNodes.add(tn);
            const fallbackUnit = {
              id: this.nextUnitId++,
              kind: 'text',
              node: tn,
              leadWs: m ? m[1] : '',
              trailWs: m ? m[3] : '',
              text: core,
              key: `tf_${this.nextUnitId}`,
            };
            this.totalDiscovered += 1;
            this._enqueueUnit(fallbackUnit, true);
          }
        }
        return false;
      }

      if (unit.kind === 'text') {
        if (!this.textOriginals.has(unit.node)) {
          this.textOriginals.set(unit.node, unit.node.nodeValue);
        }
        const finalText = `${unit.leadWs || ''}${translated}${unit.trailWs || ''}`;
        this.textTranslations.set(unit.node, finalText);
        this.textRawTranslations.set(unit.node, translated);
        this.trackedTextNodes.add(unit.node);
        this.sessionTranslations.set(unit.text, translated);
        this._applyTextNodeMode(unit.node, cfg.displayMode);
        return true;
      }

      if (unit.kind === 'attr') {
        let origMap = this.attrOriginals.get(unit.element);
        if (!origMap) {
          origMap = new Map();
          this.attrOriginals.set(unit.element, origMap);
          this.trackedAttrItems.push({ el: unit.element, attr: unit.attr });
        }
        if (!origMap.has(unit.attr)) {
          origMap.set(unit.attr, unit.element.getAttribute(unit.attr) || '');
        }
        let transMap = this.attrTranslations.get(unit.element);
        if (!transMap) {
          transMap = new Map();
          this.attrTranslations.set(unit.element, transMap);
        }
        transMap.set(unit.attr, translated);
        unit.element.setAttribute(unit.attr, translated);
        if (unit.attr === 'value' && 'value' in unit.element) {
          unit.element.value = translated;
        }
        return true;
      }
      return false;
    } finally {
      this.isApplyingDomUpdate -= 1;
    }
  }
}
