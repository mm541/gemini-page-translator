import { UI_CSS } from './styles/index.js';
import { createSvgIcon } from './icons.js';
import { PillController } from './pill.js';
import { closeGlassPicker } from './picker.js';
import { extractOpenAiCompatHost } from '../providers/openai-compat.js';
import { createTranslatePanel } from './panels/translate-panel.js';
import { createKeysPanel } from './panels/keys-panel.js';
import { createAdvancedPanel } from './panels/advanced-panel.js';

const TAB_ORDER = ['translate', 'keys', 'advanced'];

export class TranslatorUI {
  constructor(configStore, quotaStore, cache, client, translator) {
    this.configStore = configStore;
    this.quotaStore = quotaStore;
    this.cache = cache;
    this.client = client;
    this.translator = translator;

    this.host = null;
    this.shadow = null;
    this.backdrop = null;
    this.drawer = null;
    this.tabsEl = null;
    this.toastEl = null;
    this.toastTimer = null;
    this.toastHideTimer = null;
    this.drawerHideTimer = null;
    this.keysClearTimer = null;
    this.panelLeaveTimers = new WeakMap();
    this.hostObserver = null;
    this.activeTab = 'translate';
    this.progress = { completed: 0, total: 0, state: 'idle' };
    this.panelCtrls = null;

    this.pillCtrl = new PillController(configStore, {
      onToggleTranslate: () => this.translator.toggle(),
      onOpenDrawer: () => this.openDrawer(),
    });
  }

  get pill() {
    return this.pillCtrl.el;
  }
  get pillActionBtn() {
    return this.pillCtrl.actionBtn;
  }
  get pillGearBtn() {
    return this.pillCtrl.gearBtn;
  }
  get isExpanded() {
    return this.pillCtrl.isExpanded;
  }
  set isExpanded(val) {
    this.pillCtrl.isExpanded = val;
  }
  get autoDockTimer() {
    return this.pillCtrl.autoDockTimer;
  }
  set autoDockTimer(val) {
    this.pillCtrl.autoDockTimer = val;
  }
  get scrollFadeTimer() {
    return this.pillCtrl.scrollFadeTimer;
  }
  set scrollFadeTimer(val) {
    this.pillCtrl.scrollFadeTimer = val;
  }

  mount() {
    if (this.host) {
      this.ensureMounted();
      return;
    }
    const rootTarget = document.documentElement || document.body;
    if (!rootTarget) return;

    try {
      this.host = document.createElement('gpt-translator-host');
      this.shadow = this.host.attachShadow({ mode: 'closed' });
    } catch (_) {
      this.host = document.createElement('div');
      this.shadow = this.host.attachShadow({ mode: 'closed' });
    }
    this.host.id = 'gpt-root-host';
    this.host.style.setProperty('position', 'fixed', 'important');
    this.host.style.setProperty('top', '0', 'important');
    this.host.style.setProperty('left', '0', 'important');
    this.host.style.setProperty('width', '0', 'important');
    this.host.style.setProperty('height', '0', 'important');
    this.host.style.setProperty('z-index', '2147483647', 'important');
    this.host.style.setProperty('pointer-events', 'none', 'important');
    this.host.style.setProperty('display', 'block', 'important');
    this.host.style.setProperty('visibility', 'hidden', 'important');
    this.host.style.setProperty('opacity', '0', 'important');

    // Inject <style> directly inside Shadow DOM first (immune to cross-realm adoptedStyleSheets issues on mobile)
    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-gpt-style', '1');
    styleEl.textContent = UI_CSS;
    this.shadow.appendChild(styleEl);

    this._buildDOM();
    rootTarget.appendChild(this.host);

    // Fallback to constructible CSSStyleSheet only if strict style-src CSP blocked <style>
    let cssApplied = true;
    try {
      if (styleEl.sheet === null && 'adoptedStyleSheets' in this.shadow) {
        cssApplied = false;
      }
    } catch (_) {
      cssApplied = true;
    }
    if (!cssApplied) {
      const SheetCtor =
        (document.defaultView && document.defaultView.CSSStyleSheet) ||
        (typeof CSSStyleSheet === 'function' ? CSSStyleSheet : null);
      try {
        if (SheetCtor && 'adoptedStyleSheets' in this.shadow) {
          const sheet = new SheetCtor();
          sheet.replaceSync(UI_CSS);
          this.shadow.adoptedStyleSheets = [sheet];
        }
      } catch (_) {
        // Keep <style> element
      }
    }

    this._syncViewportVars();
    this._bindHostResilience();
    this._registerMenuCommands();

    this.host.style.setProperty('visibility', 'visible', 'important');
    this.host.style.setProperty('opacity', '1', 'important');
  }

  ensureMounted() {
    if (!this.host) {
      this.mount();
      return;
    }
    const rootTarget = document.documentElement || document.body;
    if (rootTarget && !this.host.isConnected) {
      rootTarget.appendChild(this.host);
    }
    this._syncViewportVars();
  }

  _syncViewportVars() {
    if (!this.host) return;
    const vv = window.visualViewport;
    const vh = (vv && vv.height) || window.innerHeight || 800;
    this.host.style.setProperty('--gpt-vvh', `${Math.round(vh)}px`);
    this.pillCtrl.position();
  }

  _bindHostResilience() {
    const onViewportChange = () => this._syncViewportVars();
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportChange);
      window.visualViewport.addEventListener('scroll', onViewportChange);
    }
    window.addEventListener('resize', onViewportChange, { passive: true });
    window.addEventListener('orientationchange', onViewportChange, { passive: true });

    if (!this.hostObserver && typeof MutationObserver === 'function' && document.documentElement) {
      this.hostObserver = new MutationObserver(() => {
        if (this.host && !this.host.isConnected) {
          this.ensureMounted();
        }
      });
      this.hostObserver.observe(document.documentElement, { childList: true });
    }
  }

  _buildDOM() {
    this.pillCtrl.mount(this.shadow);

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'gpt-backdrop';
    this.backdrop.hidden = true;
    this.backdrop.style.display = 'none';

    this.drawer = document.createElement('div');
    this.drawer.className = 'gpt-drawer';

    const grabberWrap = document.createElement('div');
    grabberWrap.className = 'gpt-grabber-wrap';
    const grabber = document.createElement('div');
    grabber.className = 'gpt-grabber';
    grabberWrap.appendChild(grabber);

    const header = document.createElement('div');
    header.className = 'gpt-header';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'gpt-title-group';
    const brandBadge = document.createElement('div');
    brandBadge.className = 'gpt-brand-badge';
    brandBadge.appendChild(createSvgIcon('sparkle', 17));

    const titleStack = document.createElement('div');
    titleStack.className = 'gpt-title-stack';
    const title = document.createElement('div');
    title.className = 'gpt-title';
    title.textContent = 'Translator';

    this.uiStatusChip = document.createElement('button');
    this.uiStatusChip.type = 'button';
    this.uiStatusChip.className = 'gpt-status-chip';
    this.uiStatusChip.textContent = '0 keys · Balanced';
    this.uiStatusChip.addEventListener('click', () => this.switchTab('keys'));

    titleStack.append(title, this.uiStatusChip);
    titleGroup.append(brandBadge, titleStack);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'gpt-close';
    closeBtn.setAttribute('aria-label', 'Close settings');
    closeBtn.appendChild(createSvgIcon('close', 15));
    closeBtn.addEventListener('click', () => this.closeDrawer());
    header.append(titleGroup, closeBtn);

    // Sliding Liquid Glass Tab Bar
    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'gpt-tabs';
    this.tabsEl.style.setProperty('--tab-index', '0');

    const tabIndicator = document.createElement('div');
    tabIndicator.className = 'gpt-tab-indicator';
    tabIndicator.setAttribute('aria-hidden', 'true');
    this.tabsEl.appendChild(tabIndicator);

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
      this.tabsEl.appendChild(b);
    }

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'gpt-body';

    this.drawer.append(grabberWrap, header, this.tabsEl, this.bodyEl);
    this.backdrop.appendChild(this.drawer);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'gpt-toast';
    this.toastEl.hidden = true;
    this.toastEl.style.display = 'none';

    this.shadow.append(this.backdrop, this.toastEl);

    this._bindDrawerInteractions(grabberWrap, header);
  }

  _ensurePanelsBuilt() {
    if (this.panelCtrls) return;
    const ctx = {
      configStore: this.configStore,
      quotaStore: this.quotaStore,
      cache: this.cache,
      client: this.client,
      translator: this.translator,
      onCloseDrawer: () => this.closeDrawer(),
      onRefreshState: () => this._renderSettingsState(),
      onToast: (msg, kind) => this.showToast(msg, kind),
      onSyncPillVisibility: () => this._syncPillVisibility(),
    };

    const translatePanel = createTranslatePanel(ctx);
    const keysPanel = createKeysPanel(ctx);
    const advancedPanel = createAdvancedPanel(ctx);

    Object.assign(this, translatePanel.refs);
    this.panelCtrls = {
      translate: translatePanel,
      keys: keysPanel,
      advanced: advancedPanel,
    };
    this.bodyEl.append(translatePanel.el, keysPanel.el, advancedPanel.el);
  }

  _bindDrawerInteractions(grabberWrap, headerEl) {
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.closeDrawer();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.shadow && closeGlassPicker(this.shadow)) {
        return;
      }
      if (e.key === 'Escape' && this.backdrop && this.backdrop.classList.contains('open')) {
        this.closeDrawer();
      }
    });

    // Mobile swipe-down dismiss on grabber or header
    let sheetDragging = false;
    let sheetPointerId = null;
    let sheetStartY = 0;
    let sheetDeltaY = 0;

    const onStartDrag = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('button')) return;
      sheetDragging = true;
      sheetPointerId = e.pointerId;
      sheetStartY = e.clientY;
      sheetDeltaY = 0;
    };

    const onMoveDrag = (e) => {
      if (!sheetDragging || e.pointerId !== sheetPointerId) return;
      const dy = e.clientY - sheetStartY;
      if (dy <= 0) {
        sheetDeltaY = 0;
        this.drawer.style.transform = '';
        return;
      }
      if (dy > 8 && !this.drawer.classList.contains('dragging')) {
        this.drawer.classList.add('dragging');
      }
      sheetDeltaY = dy;
      this.drawer.style.transform = `translateY(${dy}px)`;
    };

    const onEndDrag = (e) => {
      if (!sheetDragging || e.pointerId !== sheetPointerId) return;
      sheetDragging = false;
      sheetPointerId = null;
      this.drawer.classList.remove('dragging');
      if (sheetDeltaY >= 72) {
        this.closeDrawer({ fromDrag: true });
      } else if (sheetDeltaY > 0) {
        this.drawer.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
        this.drawer.style.transform = '';
        setTimeout(() => {
          if (
            this.drawer &&
            !this.drawer.classList.contains('dragging') &&
            !this.drawer.classList.contains('drag-closing')
          ) {
            this.drawer.style.transition = '';
          }
        }, 230);
      } else {
        this.drawer.style.transform = '';
      }
      sheetDeltaY = 0;
    };

    for (const handle of [grabberWrap, headerEl]) {
      handle.addEventListener('pointerdown', onStartDrag);
    }
    this.drawer.addEventListener('pointermove', onMoveDrag);
    this.drawer.addEventListener('pointerup', onEndDrag);
    this.drawer.addEventListener('pointercancel', onEndDrag);
  }

  expandPill(autoDockMs = 4500) {
    this.pillCtrl.expand(autoDockMs);
  }

  dockPill() {
    this.pillCtrl.dock();
  }

  _positionPill() {
    this.pillCtrl.position();
  }

  _syncPillVisibility() {
    this.pillCtrl.syncVisibility();
  }

  switchTab(tabId) {
    this._ensurePanelsBuilt();
    closeGlassPicker(this.shadow);
    const prevTab = this.activeTab;
    const isDrawerOpen = Boolean(this.backdrop && this.backdrop.classList.contains('open'));
    if (tabId === 'keys' && this.keysClearTimer) {
      clearTimeout(this.keysClearTimer);
      this.keysClearTimer = null;
    }
    if (
      prevTab === 'keys' &&
      tabId !== 'keys' &&
      this.panelCtrls.keys &&
      typeof this.panelCtrls.keys.clearSensitiveFields === 'function'
    ) {
      if (this.keysClearTimer) clearTimeout(this.keysClearTimer);
      if (isDrawerOpen) {
        this.keysClearTimer = setTimeout(() => {
          this.keysClearTimer = null;
          if (this.activeTab !== 'keys' && this.panelCtrls && this.panelCtrls.keys) {
            this.panelCtrls.keys.clearSensitiveFields();
          }
        }, 170);
      } else {
        this.panelCtrls.keys.clearSensitiveFields();
      }
    }
    this.activeTab = tabId;
    const idx = Math.max(0, TAB_ORDER.indexOf(tabId));
    if (this.tabsEl) {
      this.tabsEl.style.setProperty('--tab-index', String(idx));
    }
    for (const [id, btn] of Object.entries(this.tabButtons)) {
      btn.classList.toggle('active', id === tabId);
    }
    for (const [id, ctrl] of Object.entries(this.panelCtrls)) {
      const el = ctrl.el;
      const existingTimer = this.panelLeaveTimers.get(el);
      if (existingTimer) {
        clearTimeout(existingTimer);
        this.panelLeaveTimers.delete(el);
      }
      if (id === tabId) {
        el.classList.remove('leaving');
        el.classList.add('active');
      } else if (id === prevTab && prevTab !== tabId && el.classList.contains('active') && isDrawerOpen) {
        el.classList.remove('active');
        el.classList.add('leaving');
        const timer = setTimeout(() => {
          this.panelLeaveTimers.delete(el);
          el.classList.remove('leaving');
        }, 170);
        this.panelLeaveTimers.set(el, timer);
      } else {
        el.classList.remove('active', 'leaving');
      }
    }
    this._renderSettingsState();
  }

  openDrawer(tabId = null) {
    this._ensurePanelsBuilt();
    if (this.drawerHideTimer) {
      clearTimeout(this.drawerHideTimer);
      this.drawerHideTimer = null;
    }
    if (this.keysClearTimer) {
      clearTimeout(this.keysClearTimer);
      this.keysClearTimer = null;
    }
    this.drawer.classList.remove('dragging', 'drag-closing');
    this.drawer.style.transition = '';
    this.drawer.style.transform = '';
    this.drawer.style.opacity = '';
    this.switchTab(tabId || this.activeTab || 'translate');
    this.backdrop.classList.remove('closing');
    this.backdrop.hidden = false;
    this.backdrop.style.display = '';
    this.backdrop.classList.add('open');
  }

  closeDrawer(opts = {}) {
    closeGlassPicker(this.shadow);
    this.drawer.classList.remove('dragging');
    if (this.drawerHideTimer) {
      clearTimeout(this.drawerHideTimer);
      this.drawerHideTimer = null;
    }
    if (!this.backdrop || this.backdrop.hidden) {
      if (
        this.panelCtrls &&
        this.panelCtrls.keys &&
        typeof this.panelCtrls.keys.clearSensitiveFields === 'function'
      ) {
        this.panelCtrls.keys.clearSensitiveFields();
      }
      return;
    }
    if (opts.fromDrag) {
      this.drawer.classList.add('drag-closing');
      this.drawer.style.transition = 'transform 0.2s cubic-bezier(0.4, 0, 1, 1), opacity 0.2s ease';
      this.drawer.style.transform = 'translateY(100%)';
      this.drawer.style.opacity = '0';
    } else {
      this.drawer.classList.remove('drag-closing');
      this.drawer.style.transition = '';
      this.drawer.style.transform = '';
      this.drawer.style.opacity = '';
    }
    this.backdrop.classList.remove('open');
    this.backdrop.classList.add('closing');
    this.drawerHideTimer = setTimeout(() => {
      this.drawerHideTimer = null;
      if (this.backdrop && !this.backdrop.classList.contains('open')) {
        this.backdrop.classList.remove('closing');
        this.backdrop.hidden = true;
        this.backdrop.style.display = 'none';
        this.drawer.classList.remove('drag-closing');
        this.drawer.style.transition = '';
        this.drawer.style.transform = '';
        this.drawer.style.opacity = '';
        if (
          this.panelCtrls &&
          this.panelCtrls.keys &&
          typeof this.panelCtrls.keys.clearSensitiveFields === 'function'
        ) {
          this.panelCtrls.keys.clearSensitiveFields();
        }
      }
    }, 210);
  }

  updateProgress(progress) {
    this.progress = progress;
    this.pillCtrl.updateProgress(progress);
    if (this.panelCtrls && this.backdrop && this.backdrop.classList.contains('open')) {
      this.panelCtrls.translate.sync(this.configStore.get(), this.translator.state, progress);
    }
  }

  _renderSettingsState() {
    const cfg = this.configStore.get();
    const st = this.translator.state;

    if (this.uiStatusChip) {
      const oaiHost = extractOpenAiCompatHost(cfg.openaiCompat && cfg.openaiCompat.baseUrl);
      const presetNames = {
        lite: 'Lite Duo',
        nim: 'NIM Duo',
        openai: oaiHost ? `Custom · ${oaiHost}` : 'Custom API',
        balanced: 'Balanced',
        quality: 'Quality',
        custom: cfg.modelRotation === 'alternate' ? 'Custom Alt' : 'Custom',
      };
      let presetName = presetNames[cfg.modelPreset] || 'Balanced';
      if (cfg.modelPreset === 'single') {
        const meta = (cfg.knownModels || []).find((m) => m.id === cfg.selectedModel);
        presetName = (meta && meta.name) || cfg.selectedModel || 'Single';
      }
      const hasCreds =
        typeof this.configStore.hasConfiguredCredentials === 'function'
          ? this.configStore.hasConfiguredCredentials()
          : cfg.apiKeys.length > 0;
      if (!hasCreds) {
        this.uiStatusChip.textContent = 'No API key · Tap to add';
        this.uiStatusChip.classList.add('warn');
      } else if (cfg.apiKeys.length === 0) {
        this.uiStatusChip.textContent = `Custom Endpoint · ${presetName}`;
        this.uiStatusChip.classList.remove('warn');
      } else {
        const keyWord = cfg.apiKeys.length === 1 ? 'key' : 'keys';
        this.uiStatusChip.textContent = `${cfg.apiKeys.length} ${keyWord} · ${presetName}`;
        this.uiStatusChip.classList.remove('warn');
      }
    }

    if (!this.panelCtrls) return;
    if (this.activeTab === 'translate') {
      this.panelCtrls.translate.sync(cfg, st, this.progress);
    } else if (this.activeTab === 'keys') {
      this.panelCtrls.keys.sync(cfg);
    } else if (this.activeTab === 'advanced') {
      this.panelCtrls.advanced.sync(cfg);
    }
  }

  showToast(msg, kind = 'info') {
    if (!this.toastEl) return;
    this.toastEl.textContent = '';
    const dot = document.createElement('span');
    dot.className =
      kind === 'error'
        ? 'gpt-dot'
        : kind === 'warn'
        ? 'gpt-dot original'
        : 'gpt-dot translated';
    if (kind === 'error') {
      dot.style.background = 'var(--lg-err)';
      dot.style.boxShadow = '0 0 8px rgba(251, 113, 133, 0.5)';
    }
    this.toastEl.append(dot, document.createTextNode(msg));
    if (this.toastHideTimer) {
      clearTimeout(this.toastHideTimer);
      this.toastHideTimer = null;
    }
    this.toastEl.hidden = false;
    this.toastEl.style.display = '';
    this.toastEl.className = `gpt-toast show ${kind || 'info'}`;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    const duration = kind === 'error' || kind === 'warn' ? 6500 : 3200;
    this.toastTimer = setTimeout(() => {
      this.toastTimer = null;
      this.toastEl.classList.remove('show');
      this.toastEl.classList.add('closing');
      this.toastHideTimer = setTimeout(() => {
        this.toastHideTimer = null;
        if (!this.toastEl.classList.contains('show')) {
          this.toastEl.classList.remove('closing');
          this.toastEl.hidden = true;
          this.toastEl.style.display = 'none';
        }
      }, 210);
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
