import { DEFAULT_KNOWN_MODELS, TARGET_LANGUAGES } from './constants.js';
import { maskKey, parseApiKeys, formatApiKeysText } from './utils.js';
import { UI_CSS } from './ui-styles.js';

export class TranslatorUI {
  constructor(configStore, quotaStore, cache, client, translator) {
    this.configStore = configStore;
    this.quotaStore = quotaStore;
    this.cache = cache;
    this.client = client;
    this.translator = translator;

    this.host = null;
    this.shadow = null;
    this.pill = null;
    this.backdrop = null;
    this.toastEl = null;
    this.toastTimer = null;
    this.activeTab = 'translate';
    this.progress = { completed: 0, total: 0, state: 'idle' };
    this.isExpanded = false;
    this.autoDockTimer = null;
    this.scrollFadeTimer = null;
  }

  mount() {
    if (this.host) return;
    const rootTarget = document.documentElement || document.body;
    if (!rootTarget) return;

    this.host = document.createElement('div');
    this.host.id = 'gpt-root-host';
    this.host.style.setProperty('position', 'fixed', 'important');
    this.host.style.setProperty('top', '0', 'important');
    this.host.style.setProperty('left', '0', 'important');
    this.host.style.setProperty('width', '0', 'important');
    this.host.style.setProperty('height', '0', 'important');
    this.host.style.setProperty('z-index', '2147483647', 'important');
    this.host.style.setProperty('pointer-events', 'none', 'important');
    this.host.style.setProperty('display', 'block', 'important');
    this.host.style.setProperty('visibility', 'visible', 'important');
    this.host.style.setProperty('opacity', '1', 'important');
    this.shadow = this.host.attachShadow({ mode: 'open' });

    let appliedSheet = false;
    try {
      if (typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in this.shadow) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(UI_CSS);
        this.shadow.adoptedStyleSheets = [sheet];
        appliedSheet = true;
      }
    } catch (_) {
      appliedSheet = false;
    }
    if (!appliedSheet) {
      const styleEl = document.createElement('style');
      styleEl.textContent = UI_CSS;
      this.shadow.appendChild(styleEl);
    }

    this._buildDOM();
    rootTarget.appendChild(this.host);
    this._positionPill();
    this._syncPillVisibility();
    this._registerMenuCommands();

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => this._positionPill());
    }
  }

  _buildDOM() {
    // Floating Pill (starts docked flush to screen edge)
    this.pill = document.createElement('div');
    this.pill.className = 'gpt-pill docked side-right';

    this.pillActionBtn = document.createElement('button');
    this.pillActionBtn.type = 'button';
    this.pillActionBtn.className = 'gpt-pill-btn';
    this.pillDot = document.createElement('span');
    this.pillDot.className = 'gpt-dot';
    this.pillGlyph = document.createElement('span');
    this.pillGlyph.className = 'gpt-pill-glyph';
    this.pillGlyph.textContent = '文';
    this.pillLabel = document.createElement('span');
    this.pillLabel.className = 'gpt-pill-label';
    this.pillLabel.textContent = 'Translate';
    this.pillActionBtn.append(this.pillDot, this.pillGlyph, this.pillLabel);

    this.pillGearBtn = document.createElement('button');
    this.pillGearBtn.type = 'button';
    this.pillGearBtn.className = 'gpt-pill-gear';
    this.pillGearBtn.setAttribute('aria-label', 'Translator Settings');
    this.pillGearBtn.textContent = '⚙';

    this.pill.append(this.pillActionBtn, this.pillGearBtn);

    // Drawer Backdrop
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'gpt-backdrop';

    this.drawer = document.createElement('div');
    this.drawer.className = 'gpt-drawer';

    const header = document.createElement('div');
    header.className = 'gpt-header';
    const title = document.createElement('div');
    title.className = 'gpt-title';
    title.textContent = 'Gemini Page Translator';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'gpt-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.closeDrawer());
    header.append(title, closeBtn);

    // Tabs
    const tabs = document.createElement('div');
    tabs.className = 'gpt-tabs';
    this.tabButtons = {};
    for (const [id, label] of [
      ['translate', 'Translate'],
      ['keys', 'Keys & Models'],
      ['advanced', 'Advanced'],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gpt-tab';
      b.textContent = label;
      b.addEventListener('click', () => this.switchTab(id));
      this.tabButtons[id] = b;
      tabs.appendChild(b);
    }

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'gpt-body';

    this.panels = {
      translate: this._buildTranslatePanel(),
      keys: this._buildKeysPanel(),
      advanced: this._buildAdvancedPanel(),
    };
    this.bodyEl.append(this.panels.translate, this.panels.keys, this.panels.advanced);

    this.drawer.append(header, tabs, this.bodyEl);
    this.backdrop.appendChild(this.drawer);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'gpt-toast';

    this.shadow.append(this.pill, this.backdrop, this.toastEl);

    this._bindPillInteractions();
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.closeDrawer();
    });

    this.switchTab('translate');
  }

  _scheduleAutoDock(delayMs = 4500) {
    if (this.autoDockTimer) {
      clearTimeout(this.autoDockTimer);
      this.autoDockTimer = null;
    }
    if (delayMs > 0) {
      this.autoDockTimer = setTimeout(() => {
        this.autoDockTimer = null;
        this.dockPill();
      }, delayMs);
    }
  }

  expandPill(autoDockMs = 4500) {
    if (!this.pill) return;
    this.isExpanded = true;
    this.pill.classList.remove('docked', 'scrolling');
    this.pill.classList.add('expanded');
    this._positionPill();
    this._scheduleAutoDock(autoDockMs);
  }

  dockPill() {
    if (this.autoDockTimer) {
      clearTimeout(this.autoDockTimer);
      this.autoDockTimer = null;
    }
    this.isExpanded = false;
    if (!this.pill) return;
    this.pill.classList.remove('expanded');
    this.pill.classList.add('docked');
    this._positionPill();
  }

  _bindPillInteractions() {
    let dragging = false;
    let moved = false;
    let activePointerId = null;
    let suppressClickUntil = 0;
    let startX = 0;
    let startY = 0;
    let startTopPx = 0;

    this.pill.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      moved = false;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      const rect = this.pill.getBoundingClientRect();
      startTopPx = rect.top;
    });

    this.pill.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved) {
        if (Math.hypot(dx, dy) < 8) return;
        moved = true;
        if (this.autoDockTimer) {
          clearTimeout(this.autoDockTimer);
          this.autoDockTimer = null;
        }
        try {
          if (typeof this.pill.setPointerCapture === 'function') {
            this.pill.setPointerCapture(e.pointerId);
          }
        } catch (_) {
          // Ignore
        }
      }

      const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 800;
      const nextTop = Math.max(16, Math.min(vh - 64, startTopPx + dy));
      const offset = this.isExpanded ? '10px' : '0px';
      this.pill.style.top = `${nextTop}px`;
      if (e.clientX < window.innerWidth / 2) {
        this.pill.classList.add('side-left');
        this.pill.classList.remove('side-right');
        this.pill.style.left = offset;
        this.pill.style.right = 'auto';
      } else {
        this.pill.classList.add('side-right');
        this.pill.classList.remove('side-left');
        this.pill.style.right = offset;
        this.pill.style.left = 'auto';
      }
    });

    const finishDrag = (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      try {
        if (
          typeof this.pill.hasPointerCapture === 'function' &&
          this.pill.hasPointerCapture(e.pointerId)
        ) {
          this.pill.releasePointerCapture(e.pointerId);
        }
      } catch (_) {
        // Ignore
      }

      if (moved) {
        moved = false;
        suppressClickUntil = Date.now() + 350;
        const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 800;
        const rect = this.pill.getBoundingClientRect();
        const side = rect.left + rect.width / 2 < window.innerWidth / 2 ? 'left' : 'right';
        const topPct = Math.round((rect.top / vh) * 100);
        this.configStore.save({ pillSide: side, pillTopPct: topPct });
        this._positionPill();
        if (this.isExpanded) {
          this._scheduleAutoDock(4500);
        }
      }
    };

    this.pill.addEventListener('pointerup', finishDrag);
    this.pill.addEventListener('pointercancel', finishDrag);

    // Desktop hover: pop out immediately so 1 click triggers translate
    this.pill.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') {
        this.expandPill(0);
      }
    });
    this.pill.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && this.isExpanded) {
        this._scheduleAutoDock(650);
      }
    });

    this.pillActionBtn.addEventListener('click', (e) => {
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        return;
      }
      if (!this.isExpanded) {
        this.expandPill(4500);
        return;
      }
      this.translator.toggle();
      this._scheduleAutoDock(3500);
    });

    this.pillGearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        return;
      }
      this.dockPill();
      this.openDrawer();
    });

    // Tap anywhere outside the pill on page to tuck it back immediately
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.isExpanded) return;
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        if (!path.includes(this.pill) && e.target !== this.host) {
          this.dockPill();
        }
      },
      { passive: true }
    );

    // Fade docked handle further while scrolling
    window.addEventListener(
      'scroll',
      () => {
        if (!this.pill || this.isExpanded) return;
        this.pill.classList.add('scrolling');
        if (this.scrollFadeTimer) clearTimeout(this.scrollFadeTimer);
        this.scrollFadeTimer = setTimeout(() => {
          this.scrollFadeTimer = null;
          if (this.pill) this.pill.classList.remove('scrolling');
        }, 650);
      },
      { passive: true }
    );
  }

  _positionPill() {
    if (!this.pill) return;
    const cfg = this.configStore.get();
    const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 800;
    const topPx = Math.max(16, Math.min(vh - 64, Math.round((cfg.pillTopPct / 100) * vh)));
    const offset = this.isExpanded ? '10px' : '0px';
    this.pill.style.top = `${topPx}px`;
    if (cfg.pillSide === 'left') {
      this.pill.classList.add('side-left');
      this.pill.classList.remove('side-right');
      this.pill.style.left = offset;
      this.pill.style.right = 'auto';
    } else {
      this.pill.classList.add('side-right');
      this.pill.classList.remove('side-left');
      this.pill.style.right = offset;
      this.pill.style.left = 'auto';
    }
  }

  _syncPillVisibility() {
    if (!this.pill) return;
    const host = location.hostname;
    const hidden = this.configStore.get().hiddenPillHosts.includes(host);
    this.pill.classList.toggle('hidden', hidden);
  }

  _buildTranslatePanel() {
    const panel = document.createElement('div');
    panel.className = 'gpt-panel';

    // Primary actions
    const actionRow = document.createElement('div');
    actionRow.className = 'gpt-btn-row';
    this.uiPrimaryBtn = document.createElement('button');
    this.uiPrimaryBtn.type = 'button';
    this.uiPrimaryBtn.className = 'gpt-btn primary';
    this.uiPrimaryBtn.textContent = 'Translate Page';
    this.uiPrimaryBtn.addEventListener('click', () => {
      this.closeDrawer();
      this.translator.toggle();
    });

    this.uiRetranslateBtn = document.createElement('button');
    this.uiRetranslateBtn.type = 'button';
    this.uiRetranslateBtn.className = 'gpt-btn';
    this.uiRetranslateBtn.textContent = 'Re-translate';
    this.uiRetranslateBtn.addEventListener('click', () => {
      this.closeDrawer();
      this.translator.retranslate();
    });
    actionRow.append(this.uiPrimaryBtn, this.uiRetranslateBtn);

    // Target Language
    const langRow = document.createElement('div');
    langRow.className = 'gpt-row';
    const langLabel = document.createElement('div');
    langLabel.className = 'gpt-label';
    langLabel.textContent = 'Target Language';
    this.uiLangSelect = document.createElement('select');
    this.uiLangSelect.className = 'gpt-select';
    for (const l of TARGET_LANGUAGES) {
      const opt = document.createElement('option');
      opt.value = l;
      opt.textContent = l;
      this.uiLangSelect.appendChild(opt);
    }
    this.uiCustomLang = document.createElement('input');
    this.uiCustomLang.type = 'text';
    this.uiCustomLang.className = 'gpt-input';
    this.uiCustomLang.placeholder = 'Enter custom language (e.g. Bengali)';
    this.uiCustomLang.style.display = 'none';

    this.uiLangSelect.addEventListener('change', () => {
      if (this.uiLangSelect.value === 'Custom') {
        this.uiCustomLang.style.display = 'block';
        this.uiCustomLang.focus();
      } else {
        this.uiCustomLang.style.display = 'none';
        this.configStore.save({ targetLang: this.uiLangSelect.value });
      }
    });
    this.uiCustomLang.addEventListener('change', () => {
      const v = this.uiCustomLang.value.trim();
      if (v) this.configStore.save({ targetLang: v });
    });
    langRow.append(langLabel, this.uiLangSelect, this.uiCustomLang);

    // Display Mode
    const modeRow = document.createElement('div');
    modeRow.className = 'gpt-row';
    const modeLabel = document.createElement('div');
    modeLabel.className = 'gpt-label';
    modeLabel.textContent = 'Display Mode';
    const modeSeg = document.createElement('div');
    modeSeg.className = 'gpt-seg';
    this.uiModeBtns = {};
    for (const [val, txt] of [
      ['replace', 'Replace In-Place'],
      ['bilingual', 'Bilingual'],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gpt-seg-btn';
      b.textContent = txt;
      b.addEventListener('click', () => {
        this.configStore.save({ displayMode: val });
        this._renderSettingsState();
        if (this.translator.state === 'translated') {
          this.translator.showOriginal();
          this.translator.showTranslated();
        }
      });
      this.uiModeBtns[val] = b;
      modeSeg.appendChild(b);
    }
    modeRow.append(modeLabel, modeSeg);

    // Model Preset
    const presetRow = document.createElement('div');
    presetRow.className = 'gpt-row';
    const presetLabel = document.createElement('div');
    presetLabel.className = 'gpt-label';
    presetLabel.textContent = 'Model Strategy';
    const presetSeg = document.createElement('div');
    presetSeg.className = 'gpt-seg';
    this.uiPresetBtns = {};
    for (const [val, txt] of [
      ['balanced', 'Balanced (500 RPD)'],
      ['quality', 'Quality Cascade'],
      ['custom', 'Custom Chain'],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gpt-seg-btn';
      b.textContent = txt;
      b.addEventListener('click', () => {
        this.configStore.save({ modelPreset: val });
        this._renderSettingsState();
      });
      this.uiPresetBtns[val] = b;
      presetSeg.appendChild(b);
    }
    this.uiPresetHint = document.createElement('div');
    this.uiPresetHint.className = 'gpt-hint';
    presetRow.append(presetLabel, presetSeg, this.uiPresetHint);

    // Style
    const styleRow = document.createElement('div');
    styleRow.className = 'gpt-row';
    const styleLabel = document.createElement('div');
    styleLabel.className = 'gpt-label';
    styleLabel.textContent = 'Translation Style';
    const styleSeg = document.createElement('div');
    styleSeg.className = 'gpt-seg';
    this.uiStyleBtns = {};
    for (const [val, txt] of [
      ['natural', 'Natural'],
      ['literal', 'Literal'],
      ['concise', 'Concise'],
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gpt-seg-btn';
      b.textContent = txt;
      b.addEventListener('click', () => {
        this.configStore.save({ style: val });
        this._renderSettingsState();
      });
      this.uiStyleBtns[val] = b;
      styleSeg.appendChild(b);
    }
    this.uiCustomPrompt = document.createElement('input');
    this.uiCustomPrompt.type = 'text';
    this.uiCustomPrompt.className = 'gpt-input';
    this.uiCustomPrompt.placeholder = 'Optional note (e.g. Keep anime honorifics)';
    this.uiCustomPrompt.addEventListener('change', () => {
      this.configStore.save({ customPrompt: this.uiCustomPrompt.value.trim() });
    });
    styleRow.append(styleLabel, styleSeg, this.uiCustomPrompt);

    // Per-site toggles
    this.uiAutoHostChk = document.createElement('input');
    this.uiAutoHostChk.type = 'checkbox';
    this.uiAutoHostChk.addEventListener('change', () => {
      const host = location.hostname;
      const set = new Set(this.configStore.get().autoTranslateHosts);
      if (this.uiAutoHostChk.checked) set.add(host);
      else set.delete(host);
      this.configStore.save({ autoTranslateHosts: Array.from(set) });
    });
    const autoLabel = document.createElement('label');
    autoLabel.className = 'gpt-switch';
    const autoSpan = document.createElement('span');
    autoSpan.textContent = `Auto-translate ${location.hostname || 'this site'}`;
    autoLabel.append(autoSpan, this.uiAutoHostChk);

    this.uiHidePillChk = document.createElement('input');
    this.uiHidePillChk.type = 'checkbox';
    this.uiHidePillChk.addEventListener('change', () => {
      const host = location.hostname;
      const set = new Set(this.configStore.get().hiddenPillHosts);
      if (this.uiHidePillChk.checked) set.add(host);
      else set.delete(host);
      this.configStore.save({ hiddenPillHosts: Array.from(set) });
      this._syncPillVisibility();
    });
    const hideLabel = document.createElement('label');
    hideLabel.className = 'gpt-switch';
    const hideSpan = document.createElement('span');
    hideSpan.textContent = `Hide floating button on ${location.hostname || 'this site'}`;
    hideLabel.append(hideSpan, this.uiHidePillChk);

    panel.append(actionRow, langRow, modeRow, presetRow, styleRow, autoLabel, hideLabel);
    return panel;
  }

  _buildKeysPanel() {
    const panel = document.createElement('div');
    panel.className = 'gpt-panel';

    const keyRow = document.createElement('div');
    keyRow.className = 'gpt-row';
    const keyLabel = document.createElement('div');
    keyLabel.className = 'gpt-label';
    keyLabel.textContent = 'Gemini API Keys (One Per Line)';
    const keyHint = document.createElement('div');
    keyHint.className = 'gpt-hint';
    keyHint.textContent =
      'Supports "Label: AIza..." or bare keys. Keys from separate Google projects multiply daily quota.';
    this.uiKeysTextarea = document.createElement('textarea');
    this.uiKeysTextarea.className = 'gpt-textarea';
    this.uiKeysTextarea.placeholder = 'Account1: AIzaSy...\nAccount2: AIzaSy...';

    const keyBtns = document.createElement('div');
    keyBtns.className = 'gpt-btn-row';
    const saveKeysBtn = document.createElement('button');
    saveKeysBtn.type = 'button';
    saveKeysBtn.className = 'gpt-btn primary';
    saveKeysBtn.textContent = 'Save Keys';
    saveKeysBtn.addEventListener('click', () => {
      const parsed = parseApiKeys(this.uiKeysTextarea.value);
      this.configStore.save({ apiKeys: parsed });
      this.quotaStore.clearKeyInvalid(parsed.map((k) => k.id));
      this._renderSettingsState();
      this.showToast(`Saved ${parsed.length} API key(s).`);
    });

    const resetQuotaBtn = document.createElement('button');
    resetQuotaBtn.type = 'button';
    resetQuotaBtn.className = 'gpt-btn danger';
    resetQuotaBtn.textContent = 'Reset Quota';
    resetQuotaBtn.addEventListener('click', () => {
      this.quotaStore.resetAll();
      this._renderSettingsState();
      this.showToast('Quota counters reset.');
    });
    keyBtns.append(saveKeysBtn, resetQuotaBtn);
    keyRow.append(keyLabel, keyHint, this.uiKeysTextarea, keyBtns);

    // Quota Cards
    const quotaRow = document.createElement('div');
    quotaRow.className = 'gpt-row';
    const quotaLabel = document.createElement('div');
    quotaLabel.className = 'gpt-label';
    quotaLabel.textContent = 'Live Key & Quota Status (Resets Midnight PT)';
    this.uiQuotaList = document.createElement('div');
    this.uiQuotaList.className = 'gpt-card-list';
    quotaRow.append(quotaLabel, this.uiQuotaList);

    // Model Chain Editor
    const chainRow = document.createElement('div');
    chainRow.className = 'gpt-row';
    const chainHeader = document.createElement('div');
    chainHeader.className = 'gpt-row-inline';
    const chainLabel = document.createElement('div');
    chainLabel.className = 'gpt-label';
    chainLabel.textContent = 'Custom Model Fallback Order';
    const fetchModelsBtn = document.createElement('button');
    fetchModelsBtn.type = 'button';
    fetchModelsBtn.className = 'gpt-btn sm';
    fetchModelsBtn.textContent = 'Fetch Models';
    fetchModelsBtn.addEventListener('click', async () => {
      const keys = this.configStore.get().apiKeys;
      if (!keys.length) {
        this.showToast('Save an API key first.', 'warn');
        return;
      }
      fetchModelsBtn.disabled = true;
      fetchModelsBtn.textContent = 'Fetching...';
      try {
        const models = await this.client.fetchAvailableModels(keys[0].key);
        const merged = [...DEFAULT_KNOWN_MODELS];
        const seen = new Set(merged.map((m) => m.id));
        for (const m of models) {
          if (!seen.has(m.id)) {
            seen.add(m.id);
            merged.push(m);
          }
        }
        this.configStore.save({ knownModels: merged });
        this._renderSettingsState();
        this.showToast(`Found ${models.length} Gemini models.`);
      } catch (err) {
        this.showToast(`Model fetch failed: ${err.message}`, 'error');
      } finally {
        fetchModelsBtn.disabled = false;
        fetchModelsBtn.textContent = 'Fetch Models';
      }
    });
    chainHeader.append(chainLabel, fetchModelsBtn);

    this.uiModelChainList = document.createElement('div');
    this.uiModelChainList.className = 'gpt-card-list';

    const addRow = document.createElement('div');
    addRow.className = 'gpt-btn-row';
    this.uiAddModelSelect = document.createElement('select');
    this.uiAddModelSelect.className = 'gpt-select';
    this.uiAddModelSelect.style.flex = '1';
    const addModelBtn = document.createElement('button');
    addModelBtn.type = 'button';
    addModelBtn.className = 'gpt-btn sm';
    addModelBtn.textContent = '+ Add';
    addModelBtn.addEventListener('click', () => {
      const id = this.uiAddModelSelect.value;
      if (!id) return;
      const chain = [...this.configStore.get().customModelChain];
      if (!chain.includes(id)) {
        chain.push(id);
        this.configStore.save({ customModelChain: chain, modelPreset: 'custom' });
        this._renderSettingsState();
      }
    });
    addRow.append(this.uiAddModelSelect, addModelBtn);

    chainRow.append(chainHeader, this.uiModelChainList, addRow);

    panel.append(keyRow, quotaRow, chainRow);
    return panel;
  }

  _buildAdvancedPanel() {
    const panel = document.createElement('div');
    panel.className = 'gpt-panel';

    const makeNumInput = (labelText, key, min, max) => {
      const row = document.createElement('div');
      row.className = 'gpt-row-inline';
      const lbl = document.createElement('span');
      lbl.textContent = labelText;
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'gpt-input';
      inp.style.width = '110px';
      inp.min = String(min);
      inp.max = String(max);
      inp.addEventListener('change', () => {
        const val = Math.max(min, Math.min(max, Number(inp.value) || min));
        inp.value = String(val);
        this.configStore.save({ [key]: val });
      });
      row.append(lbl, inp);
      return { row, inp };
    };

    const maxChars = makeNumInput('Batch max chars', 'batchMaxChars', 2000, 100000);
    const maxItems = makeNumInput('Batch max items', 'batchMaxItems', 20, 1500);
    const conc = makeNumInput('Concurrency (1–4)', 'concurrency', 1, 4);
    this.uiAdvChars = maxChars.inp;
    this.uiAdvItems = maxItems.inp;
    this.uiAdvConc = conc.inp;

    const makeSwitch = (text, key) => {
      const lbl = document.createElement('label');
      lbl.className = 'gpt-switch';
      const span = document.createElement('span');
      span.textContent = text;
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.addEventListener('change', () => {
        this.configStore.save({ [key]: chk.checked });
      });
      lbl.append(span, chk);
      return { lbl, chk };
    };

    const skipEn = makeSwitch('Skip already-English text', 'skipSameLang');
    const trAttr = makeSwitch('Translate placeholder / title / alt', 'translateAttributes');
    const obsDyn = makeSwitch('Auto-translate dynamic DOM changes (extra requests)', 'observeDynamic');
    const enCache = makeSwitch('Enable persistent translation cache', 'enableCache');
    this.uiAdvSkipEn = skipEn.chk;
    this.uiAdvAttr = trAttr.chk;
    this.uiAdvObserveDynamic = obsDyn.chk;
    this.uiAdvCache = enCache.chk;

    const cacheRow = document.createElement('div');
    cacheRow.className = 'gpt-row-inline';
    this.uiCacheStatus = document.createElement('span');
    this.uiCacheStatus.className = 'gpt-hint';
    const clearCacheBtn = document.createElement('button');
    clearCacheBtn.type = 'button';
    clearCacheBtn.className = 'gpt-btn sm danger';
    clearCacheBtn.textContent = 'Clear Cache';
    clearCacheBtn.addEventListener('click', () => {
      this.cache.clear();
      this._renderSettingsState();
      this.showToast('Translation cache cleared.');
    });
    cacheRow.append(this.uiCacheStatus, clearCacheBtn);

    // Export / Import JSON (essential for copying keys to Edge Android)
    const jsonRow = document.createElement('div');
    jsonRow.className = 'gpt-row';
    const jsonLbl = document.createElement('div');
    jsonLbl.className = 'gpt-label';
    jsonLbl.textContent = 'Config Export / Import JSON (Desktop ↔ Mobile)';
    this.uiJsonTextarea = document.createElement('textarea');
    this.uiJsonTextarea.className = 'gpt-textarea';
    this.uiJsonTextarea.placeholder = 'Paste exported JSON here to import...';

    const jsonBtns = document.createElement('div');
    jsonBtns.className = 'gpt-btn-row';
    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'gpt-btn';
    exportBtn.textContent = 'Export & Copy';
    exportBtn.addEventListener('click', async () => {
      const json = this.configStore.exportJson();
      this.uiJsonTextarea.value = json;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(json);
          this.showToast('Config JSON copied to clipboard.');
          return;
        }
      } catch (_) {
        // Fallback select
      }
      this.uiJsonTextarea.select();
      this.showToast('Config JSON generated below.');
    });

    const importBtn = document.createElement('button');
    importBtn.type = 'button';
    importBtn.className = 'gpt-btn primary';
    importBtn.textContent = 'Import JSON';
    importBtn.addEventListener('click', () => {
      try {
        this.configStore.importJson(this.uiJsonTextarea.value);
        this._renderSettingsState();
        this._syncPillVisibility();
        this.showToast('Config imported successfully.');
      } catch (err) {
        this.showToast(`Invalid JSON: ${err.message}`, 'error');
      }
    });
    jsonBtns.append(exportBtn, importBtn);
    jsonRow.append(jsonLbl, this.uiJsonTextarea, jsonBtns);

    panel.append(
      maxChars.row,
      maxItems.row,
      conc.row,
      skipEn.lbl,
      trAttr.lbl,
      obsDyn.lbl,
      enCache.lbl,
      cacheRow,
      jsonRow
    );
    return panel;
  }

  switchTab(tabId) {
    this.activeTab = tabId;
    for (const [id, btn] of Object.entries(this.tabButtons)) {
      btn.classList.toggle('active', id === tabId);
    }
    for (const [id, panel] of Object.entries(this.panels)) {
      panel.classList.toggle('active', id === tabId);
    }
    this._renderSettingsState();
  }

  openDrawer(tabId = null) {
    if (tabId) this.switchTab(tabId);
    else this._renderSettingsState();
    this.backdrop.classList.add('open');
  }

  closeDrawer() {
    this.backdrop.classList.remove('open');
  }

  updateProgress(progress) {
    this.progress = progress;
    if (!this.pill) return;

    const { completed, total, state } = progress;
    this.pillDot.className = `gpt-dot ${state}`;
    this.pill.classList.toggle('translating', state === 'translating');
    this.pill.classList.toggle('active', state === 'translating' || state === 'translated');

    if (state === 'translating') {
      this.pillLabel.textContent = total > 0 ? `Translating ${completed}/${total}` : 'Scanning...';
    } else if (state === 'translated') {
      this.pillLabel.textContent = 'Original';
    } else if (state === 'original') {
      this.pillLabel.textContent = 'Translated';
    } else {
      this.pillLabel.textContent = 'Translate';
    }
  }

  _renderSettingsState() {
    const cfg = this.configStore.get();
    const st = this.translator.state;

    if (st === 'translating') this.uiPrimaryBtn.textContent = 'Stop & Show Original';
    else if (st === 'translated') this.uiPrimaryBtn.textContent = 'Show Original';
    else if (st === 'original') this.uiPrimaryBtn.textContent = 'Show Translated';
    else this.uiPrimaryBtn.textContent = 'Translate Page';

    if (TARGET_LANGUAGES.includes(cfg.targetLang) && cfg.targetLang !== 'Custom') {
      this.uiLangSelect.value = cfg.targetLang;
      this.uiCustomLang.style.display = 'none';
    } else {
      this.uiLangSelect.value = 'Custom';
      this.uiCustomLang.style.display = 'block';
      this.uiCustomLang.value = cfg.targetLang;
    }

    for (const [val, btn] of Object.entries(this.uiModeBtns)) {
      btn.classList.toggle('active', cfg.displayMode === val);
    }
    for (const [val, btn] of Object.entries(this.uiPresetBtns)) {
      btn.classList.toggle('active', cfg.modelPreset === val);
    }
    for (const [val, btn] of Object.entries(this.uiStyleBtns)) {
      btn.classList.toggle('active', cfg.style === val);
    }

    this.uiPresetHint.textContent = `Active chain: ${this.configStore.getActiveModelChain().join(' → ')}`;
    this.uiCustomPrompt.value = cfg.customPrompt || '';

    const host = location.hostname;
    this.uiAutoHostChk.checked = cfg.autoTranslateHosts.includes(host);
    this.uiHidePillChk.checked = cfg.hiddenPillHosts.includes(host);

    // Keys & Quota
    if (this.activeTab === 'keys') {
      this.uiKeysTextarea.value = formatApiKeysText(cfg.apiKeys);
      this._renderQuotaCards();
      this._renderModelChain();
    }

    // Advanced
    if (this.activeTab === 'advanced') {
      this.uiAdvChars.value = String(cfg.batchMaxChars);
      this.uiAdvItems.value = String(cfg.batchMaxItems);
      this.uiAdvConc.value = String(cfg.concurrency);
      this.uiAdvSkipEn.checked = Boolean(cfg.skipSameLang);
      this.uiAdvAttr.checked = Boolean(cfg.translateAttributes);
      this.uiAdvObserveDynamic.checked = Boolean(cfg.observeDynamic);
      this.uiAdvCache.checked = Boolean(cfg.enableCache);
      this.uiCacheStatus.textContent = `Cached entries: ${this.cache.size()}`;
    }
  }

  _renderQuotaCards() {
    const cfg = this.configStore.get();
    const ptDate = this.quotaStore.ensureToday();
    const chain = this.configStore.getActiveModelChain();
    const now = Date.now();
    this.uiQuotaList.textContent = '';

    if (cfg.apiKeys.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'gpt-hint';
      empty.textContent = 'No keys saved yet.';
      this.uiQuotaList.appendChild(empty);
      return;
    }

    for (const k of cfg.apiKeys) {
      const card = document.createElement('div');
      card.className = 'gpt-card';
      const top = document.createElement('div');
      top.className = 'gpt-row-inline';
      const name = document.createElement('strong');
      name.textContent = `${k.label} (${maskKey(k.key)})`;
      top.appendChild(name);
      card.appendChild(top);

      for (const modelId of chain) {
        const stat = this.quotaStore.getStat(k.id, modelId);
        const meta = (cfg.knownModels || []).find((m) => m.id === modelId);
        const rpdLimit = (meta && meta.defaultRpd) || 20;

        const row = document.createElement('div');
        row.className = 'gpt-row-inline';
        const mSpan = document.createElement('span');
        mSpan.textContent = `${modelId}: ${stat.requestsToday}/${rpdLimit} req`;

        const badge = document.createElement('span');
        if (stat.invalid) {
          badge.className = 'gpt-badge err';
          badge.textContent = 'Invalid Key';
        } else if (stat.rpdExhaustedDate === ptDate) {
          badge.className = 'gpt-badge err';
          badge.textContent = 'Daily Limit';
        } else if (stat.rpmCooldownUntil > now) {
          const sec = Math.ceil((stat.rpmCooldownUntil - now) / 1000);
          badge.className = 'gpt-badge warn';
          badge.textContent = `Cooldown ${sec}s`;
        } else {
          badge.className = 'gpt-badge ok';
          badge.textContent = 'Ready';
        }
        row.append(mSpan, badge);
        card.appendChild(row);
        if (stat.lastError) {
          const errHint = document.createElement('div');
          errHint.className = 'gpt-hint';
          errHint.style.fontSize = '11px';
          errHint.style.color = '#fca5a5';
          errHint.textContent = stat.lastError;
          card.appendChild(errHint);
        }
      }
      this.uiQuotaList.appendChild(card);
    }
  }

  _renderModelChain() {
    const cfg = this.configStore.get();
    this.uiModelChainList.textContent = '';

    cfg.customModelChain.forEach((modelId, idx) => {
      const row = document.createElement('div');
      row.className = 'gpt-model-row';

      const lbl = document.createElement('span');
      lbl.textContent = `${idx + 1}. ${modelId}`;

      const btns = document.createElement('div');
      btns.style.display = 'flex';
      btns.style.gap = '4px';

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'gpt-btn sm';
      up.textContent = '↑';
      up.disabled = idx === 0;
      up.addEventListener('click', () => {
        const arr = [...cfg.customModelChain];
        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
        this.configStore.save({ customModelChain: arr, modelPreset: 'custom' });
        this._renderSettingsState();
      });

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'gpt-btn sm';
      down.textContent = '↓';
      down.disabled = idx === cfg.customModelChain.length - 1;
      down.addEventListener('click', () => {
        const arr = [...cfg.customModelChain];
        [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
        this.configStore.save({ customModelChain: arr, modelPreset: 'custom' });
        this._renderSettingsState();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'gpt-btn sm danger';
      del.textContent = '✕';
      del.disabled = cfg.customModelChain.length <= 1;
      del.addEventListener('click', () => {
        const arr = cfg.customModelChain.filter((_, i) => i !== idx);
        this.configStore.save({ customModelChain: arr, modelPreset: 'custom' });
        this._renderSettingsState();
      });

      btns.append(up, down, del);
      row.append(lbl, btns);
      this.uiModelChainList.appendChild(row);
    });

    this.uiAddModelSelect.textContent = '';
    for (const m of cfg.knownModels || []) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = `${m.id} (${m.defaultRpd || '?'} RPD)`;
      this.uiAddModelSelect.appendChild(opt);
    }
  }

  showToast(msg, kind = 'info') {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.className = `gpt-toast show ${kind || 'info'}`;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    const duration = kind === 'error' || kind === 'warn' ? 6500 : 3200;
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, duration);
  }

  _registerMenuCommands() {
    if (typeof GM_registerMenuCommand !== 'function') return;
    try {
      GM_registerMenuCommand('Translate / Toggle Page', () => {
        this.translator.toggle();
      });
      GM_registerMenuCommand('Open Settings', () => {
        this.openDrawer();
      });
      GM_registerMenuCommand('Show / Hide Floating Button on This Site', () => {
        const host = location.hostname;
        const set = new Set(this.configStore.get().hiddenPillHosts);
        if (set.has(host)) set.delete(host);
        else set.add(host);
        this.configStore.save({ hiddenPillHosts: Array.from(set) });
        this._syncPillVisibility();
      });
    } catch (_) {
      // Ignore
    }
  }
}
