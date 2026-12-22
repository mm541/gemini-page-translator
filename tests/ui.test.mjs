import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadUserscriptInJsdom } from './helpers/jsdom-env.mjs';
describe('Shadow DOM & Liquid Glass UI', () => {
  it('mounts docked edge-tab pill, expands on tap/hover, auto-tucks, fades on scroll, and drags cleanly', (t) => {
    const { api, dom, window, document } = loadUserscriptInJsdom();

    const cfgStore = new api.ConfigStore();
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    let toggleCount = 0;
    const fakeTranslator = {
      state: 'idle',
      toggle: () => {
        toggleCount += 1;
      },
      retranslate: () => {},
    };

    const ui = new api.TranslatorUI(cfgStore, quotaStore, cache, client, fakeTranslator);
    ui.mount();
    t.after(() => {
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    const captureCalls = [];
    const activeCaptures = new Set();
    ui.pill.getBoundingClientRect = () => ({ top: 200, bottom: 240, left: 320, right: 400, width: 80, height: 40 });
    ui.pill.setPointerCapture = (id) => {
      captureCalls.push(id);
      activeCaptures.add(id);
    };
    ui.pill.hasPointerCapture = (id) => activeCaptures.has(id);
    ui.pill.releasePointerCapture = (id) => activeCaptures.delete(id);

    const makePointerEvent = (type, props) => {
      const ev = new window.Event(type, { bubbles: true, cancelable: true });
      Object.assign(ev, props);
      return ev;
    };

    // 0) Starts docked flush to right edge
    assert.equal(ui.isExpanded, false);
    assert.equal(ui.pill.classList.contains('docked'), true);
    assert.equal(ui.pill.style.right, '0px');

    // Scroll event while docked adds .scrolling fade class
    window.dispatchEvent(new window.Event('scroll'));
    assert.equal(ui.pill.classList.contains('scrolling'), true);

    // 1) First touch tap expands pill without toggling translation
    ui.pillActionBtn.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch', button: 0, pointerId: 1, clientX: 390, clientY: 220 })
    );
    ui.pillActionBtn.dispatchEvent(
      makePointerEvent('pointerup', { pointerType: 'touch', button: 0, pointerId: 1, clientX: 391, clientY: 221 })
    );
    assert.equal(captureCalls.length, 0);

    ui.pillActionBtn.click();
    assert.equal(ui.isExpanded, true);
    assert.equal(ui.pill.classList.contains('expanded'), true);
    assert.equal(ui.pill.classList.contains('scrolling'), false);
    assert.equal(ui.pill.style.right, '10px');
    assert.equal(toggleCount, 0);

    // 2) Second tap on expanded pill triggers translator.toggle()
    ui.pillActionBtn.click();
    assert.equal(toggleCount, 1);

    // 3) Tapping outside on document body tucks pill back immediately
    document.body.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch', button: 0, pointerId: 3, clientX: 50, clientY: 50 })
    );
    assert.equal(ui.isExpanded, false);
    assert.equal(ui.pill.classList.contains('docked'), true);
    assert.equal(ui.pill.style.right, '0px');

    // 4) Desktop mouse hover expands pill immediately so 1 click triggers toggle()
    ui.pill.dispatchEvent(makePointerEvent('pointerenter', { pointerType: 'mouse' }));
    assert.equal(ui.isExpanded, true);
    ui.pillActionBtn.click();
    assert.equal(toggleCount, 2);

    // 5) Clicking gear opens drawer and tucks pill back
    ui.pillGearBtn.click();
    assert.equal(ui.backdrop.classList.contains('open'), true);
    assert.equal(ui.isExpanded, false);
    ui.closeDrawer();
    assert.equal(ui.backdrop.classList.contains('open'), false);

    // 6) Drag (>= 8px): captures pointer on move, moves to left edge, suppresses trailing click
    ui.pillActionBtn.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch', button: 0, pointerId: 2, clientX: 350, clientY: 220 })
    );
    ui.pill.dispatchEvent(
      makePointerEvent('pointermove', { pointerType: 'touch', pointerId: 2, clientX: 30, clientY: 160 })
    );
    assert.deepEqual(captureCalls, [2]);
    ui.pill.dispatchEvent(
      makePointerEvent('pointerup', { pointerType: 'touch', pointerId: 2, clientX: 30, clientY: 160 })
    );
    ui.pillActionBtn.click();
    assert.equal(toggleCount, 2);
  });

  it('runs full bootstrap() mounting #gpt-root-host closed Shadow DOM UI on documentElement', async (t) => {
    const commands = [];
    const { dom, document } = loadUserscriptInJsdom(
      '<!doctype html><html><head><title>Bootstrap</title></head><body><div id="gpt-root-host"></div><p>Bonjour</p></body></html>',
      {
        runBootstrap: true,
        onRegisterMenu: (label) => commands.push(label),
      }
    );
    t.after(() => {
      document.body.dispatchEvent(new dom.window.Event('pointerdown', { bubbles: true }));
      dom.window.close();
    });

    if (document.readyState === 'loading') {
      await new Promise((resolve) => {
        document.addEventListener('DOMContentLoaded', () => setTimeout(resolve, 0), { once: true });
      });
    }

    const host = document.documentElement.querySelector('gpt-translator-host');
    assert.ok(host, 'gpt-translator-host should mount even if page has clobbered #gpt-root-host div');
    assert.equal(host.shadowRoot, null, 'Closed shadowRoot must hide UI/keys from page scripts');
    assert.equal(commands.length, 3);
  });

  it('renders nested Liquid Glass UI, prismatic rims, sliding indicators, hero card, switches, and swipe dismiss', async (t) => {
    const { UI_CSS } = await import('../src/ui/styles/index.js');
    assert.equal(UI_CSS.includes('backdrop-filter'), false, 'UI CSS should not use GPU backdrop-filter blurs');
    assert.match(UI_CSS, /@media\s*\(prefers-color-scheme:\s*light\)/);
    assert.match(UI_CSS, /mask-composite:\s*exclude/);
    assert.match(UI_CSS, /@keyframes\s+gpt-progress-sweep-y/);
    assert.match(UI_CSS, /@keyframes\s+gpt-drawer-out/);
    assert.match(UI_CSS, /@keyframes\s+gpt-sheet-out/);
    assert.match(UI_CSS, /@keyframes\s+gpt-pop-out/);
    assert.match(UI_CSS, /@keyframes\s+gpt-panel-out/);
    assert.match(UI_CSS, /@keyframes\s+gpt-toast-out/);
    assert.match(UI_CSS, /\.gpt-pill\.docked\.side-right\s+\.gpt-pill-progress\s*\{\s*right:\s*0;/);
    assert.match(UI_CSS, /\.gpt-pill\.docked\.side-left\s+\.gpt-pill-progress\s*\{\s*left:\s*0;/);
    assert.match(UI_CSS, /height:\s*var\(--gpt-progress/);
    assert.equal(UI_CSS.includes('data:image/svg+xml'), false);

    const { api, dom, window, document } = loadUserscriptInJsdom();
    const cfgStore = new api.ConfigStore();
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    const fakeTranslator = { state: 'idle', toggle: () => {}, retranslate: () => {} };

    const ui = new api.TranslatorUI(cfgStore, quotaStore, cache, client, fakeTranslator);
    ui.mount();
    t.after(() => {
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    // Mounted drawer backdrop & toast start truly hidden (zero FOUC / refresh flash), host revealed after CSS
    assert.equal(ui.backdrop.hidden, true);
    assert.equal(ui.backdrop.style.display, 'none');
    assert.equal(ui.toastEl.hidden, true);
    assert.equal(ui.toastEl.style.display, 'none');
    assert.equal(ui.host.style.visibility, 'visible');

    const sr = ui.shadow;
    assert.ok(sr.querySelector('.gpt-pill-glyph svg'), 'Pill glyph should render inline SVG');
    assert.ok(sr.querySelector('.gpt-pill-gear svg'), 'Gear button should render inline SVG');
    assert.ok(sr.querySelector('.gpt-close svg'), 'Close button should render inline SVG');
    assert.ok(sr.querySelector('.gpt-brand-badge svg'), 'Brand badge should render inline SVG');
    assert.equal(sr.querySelector('.gpt-pill-gear').textContent, '');
    assert.equal(sr.querySelector('.gpt-close').textContent, '');

    // Panels are built lazily on first drawer open for fast page load
    assert.equal(ui.panelCtrls, null, 'Settings panels should not build eagerly during mount()');
    ui.openDrawer('translate');

    // No cursor glint, hero action card & grouped glass sections exist
    assert.equal(UI_CSS.includes('--glint-x'), false);
    assert.equal(sr.querySelector('.gpt-ambient'), null);
    assert.ok(sr.querySelector('.gpt-hero-card'), 'Hero card should render');
    assert.ok(sr.querySelector('.gpt-hero-card .gpt-btn.primary.hero'), 'Full-width hero CTA should render');
    assert.equal(sr.querySelectorAll('.gpt-util-grid .gpt-util-btn').length, 3, '3-column utility dock should render 3 buttons');
    assert.equal(sr.querySelector('.gpt-hero-title').textContent, 'Ready to translate');
    assert.match(sr.querySelector('.gpt-hero-sub').textContent, /→ English/);
    assert.ok(sr.querySelectorAll('.gpt-group-card').length >= 3, 'Grouped glass cards should render');

    // Progress bar updates determinately & indeterminately (pill + hero card + hero button state)
    const heroBtn = sr.querySelector('.gpt-hero-card .gpt-btn.primary.hero');
    const heroProgressFill = sr.querySelector('.gpt-hero-progress-fill');
    assert.equal(heroBtn.dataset.state, 'idle');

    fakeTranslator.state = 'translating';
    ui.updateProgress({ completed: 1, total: 4, state: 'translating' });
    const progressFill = sr.querySelector('.gpt-pill-progress-fill');
    assert.equal(progressFill.style.width, '25%');
    assert.equal(progressFill.style.getPropertyValue('--gpt-progress'), '25%');
    assert.equal(progressFill.classList.contains('indeterminate'), false);
    assert.equal(heroBtn.dataset.state, 'translating');
    assert.equal(heroProgressFill.style.width, '25%');
    assert.equal(heroProgressFill.classList.contains('indeterminate'), false);

    ui.updateProgress({ completed: 0, total: 0, state: 'translating' });
    assert.equal(progressFill.classList.contains('indeterminate'), true);
    assert.equal(progressFill.style.getPropertyValue('--gpt-progress'), '42%');
    assert.equal(heroProgressFill.classList.contains('indeterminate'), true);

    fakeTranslator.state = 'translated';
    ui.updateProgress({ completed: 4, total: 4, state: 'translated' });
    assert.equal(progressFill.style.width, '0%');
    assert.equal(progressFill.style.getPropertyValue('--gpt-progress'), '0%');
    assert.equal(progressFill.classList.contains('indeterminate'), false);
    assert.equal(heroBtn.dataset.state, 'translated');
    assert.equal(heroProgressFill.style.width, '0%');
    assert.equal(heroProgressFill.classList.contains('indeterminate'), false);
    fakeTranslator.state = 'idle';
    ui.closeDrawer();

    // Sliding tab indicator updates --tab-index on switchTab()
    const tabsEl = sr.querySelector('.gpt-tabs');
    assert.ok(sr.querySelector('.gpt-tab-indicator'), 'Tab indicator should exist');
    assert.equal(tabsEl.style.getPropertyValue('--tab-index'), '0');

    // Sliding segmented control updates --seg-index when clicked
    const firstSeg = sr.querySelector('.gpt-seg');
    assert.ok(firstSeg.querySelector('.gpt-seg-indicator'), 'Segmented indicator should exist');
    assert.equal(firstSeg.style.getPropertyValue('--seg-index'), '0');
    firstSeg.querySelectorAll('.gpt-seg-btn')[1].click();
    assert.equal(firstSeg.style.getPropertyValue('--seg-index'), '1');

    // Status chip reflects keys & clicking switches to Keys tab with quota progress bars
    ui.openDrawer();
    assert.equal(ui.backdrop.hidden, false);
    assert.equal(ui.backdrop.style.display, '');
    assert.equal(ui.backdrop.classList.contains('open'), true);
    const statusChip = sr.querySelector('.gpt-status-chip');
    assert.equal(statusChip.textContent, 'No API key · Tap to add');
    assert.equal(statusChip.classList.contains('warn'), true);

    cfgStore.save({ apiKeys: api.parseApiKeys('Main: AIzaLiquidGlass123') });
    ui._renderSettingsState();
    assert.equal(statusChip.textContent, '1 key · Balanced');
    assert.equal(statusChip.classList.contains('warn'), false);

    statusChip.click();
    assert.equal(ui.activeTab, 'keys');
    assert.equal(tabsEl.style.getPropertyValue('--tab-index'), '1');
    assert.ok(sr.querySelector('.gpt-quota-bar'), 'Quota progress bar should render');
    assert.ok(sr.querySelector('.gpt-quota-fill'), 'Quota progress fill should render');

    // Switch to Advanced tab -> index 2 & custom Liquid Glass switches work
    ui.switchTab('advanced');
    assert.equal(tabsEl.style.getPropertyValue('--tab-index'), '2');
    const switchTracks = sr.querySelectorAll('.gpt-switch .gpt-toggle-track');
    assert.ok(switchTracks.length >= 4, 'Custom switch tracks should render');
    ui.uiAutoHostChk.checked = true;
    ui.uiAutoHostChk.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.equal(cfgStore.get().autoTranslateHosts.includes('example.com'), true);

    // Escape closes open drawer with smooth exit transition before hiding backdrop
    assert.equal(ui.backdrop.classList.contains('open'), true);
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(ui.backdrop.classList.contains('open'), false);
    assert.equal(ui.backdrop.classList.contains('closing'), true);
    await new Promise((r) => setTimeout(r, 240));
    assert.equal(ui.backdrop.classList.contains('closing'), false);
    assert.equal(ui.backdrop.hidden, true);
    assert.equal(ui.backdrop.style.display, 'none');

    // Swipe-down >= 72px on grabber closes open drawer
    const makePointerEvent = (type, props) => {
      const ev = new window.Event(type, { bubbles: true, cancelable: true });
      Object.assign(ev, props);
      return ev;
    };
    ui.openDrawer();
    assert.equal(ui.backdrop.classList.contains('open'), true);
    const grabberWrap = sr.querySelector('.gpt-grabber-wrap');
    grabberWrap.dispatchEvent(
      makePointerEvent('pointerdown', { pointerType: 'touch', button: 0, pointerId: 9, clientY: 100 })
    );
    ui.drawer.dispatchEvent(
      makePointerEvent('pointermove', { pointerType: 'touch', pointerId: 9, clientY: 190 })
    );
    ui.drawer.dispatchEvent(
      makePointerEvent('pointerup', { pointerType: 'touch', pointerId: 9, clientY: 190 })
    );
    // Swipe-down >= 72px on grabber continues sliding down (no snap-back jump)
    assert.equal(ui.backdrop.classList.contains('open'), false);
    assert.equal(ui.drawer.classList.contains('drag-closing'), true);
    assert.equal(ui.drawer.style.transform, 'translateY(100%)');
    assert.match(UI_CSS, /\.gpt-backdrop\.open\s+\.gpt-drawer\s*\{[^}]*backwards/);
    assert.match(UI_CSS, /\.gpt-picker-menu\s*\{[^}]*backwards/);
  });

  it('adds 1-tap Flush Cache button in Translate tab and makes retranslate() bypass stale cache', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p id="msg">Bonjour tout le monde</p></body></html>'
    );

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('Main: AIzaFlushKey1'), enableCache: true, targetLang: 'English' });
    const qs = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.GeminiClient(cfgStore, qs, sched);

    // Pre-populate stale cached value
    cache.set('English', 'natural', 'Bonjour tout le monde', 'Stale Cached Value');
    assert.equal(cache.size(), 1);

    let apiCalls = 0;
    setRequestHandler((opts) => {
      apiCalls += 1;
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            {
              finishReason: 'STOP',
              content: { parts: [{ text: JSON.stringify({ translations: [{ id: 0, text: 'Fresh Hello Everyone' }] }) }] },
            },
          ],
        }),
      });
      return { abort() {} };
    });

    let doneResolve;
    let donePromise = new Promise((r) => {
      doneResolve = r;
    });
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        if (st === 'translated') doneResolve();
      },
    });

    const ui = new api.TranslatorUI(cfgStore, qs, cache, client, translator);
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    // 1. Flush Cache button in Translate tab shows count & clears cache immediately
    ui.openDrawer('translate');
    assert.equal(ui.uiFlushCacheBtn.textContent, 'Flush Cache (1)');
    ui.uiFlushCacheBtn.click();
    assert.equal(cache.size(), 0);
    assert.equal(ui.uiFlushCacheBtn.textContent, 'Flush Cache');

    // 2. retranslate() bypasses cache even if a stale entry exists
    cache.set('English', 'natural', 'Bonjour tout le monde', 'Stale Second Entry');
    translator.state = 'translated';
    translator.trackedTextNodes.add(document.getElementById('msg').firstChild);
    translator.textOriginals.set(document.getElementById('msg').firstChild, 'Bonjour tout le monde');

    translator.retranslate();
    await donePromise;

    assert.equal(apiCalls, 1);
    assert.equal(document.getElementById('msg').textContent, 'Fresh Hello Everyone');
    assert.equal(cache.get('English', 'natural', 'Bonjour tout le monde'), 'Fresh Hello Everyone');
    assert.equal(translator.bypassCacheForRun, false);
  });

  it('replaces native select popups with Liquid Glass picker popover/bottom-sheet across Translate & Keys', async (t) => {
    const { api, dom, window, document } = loadUserscriptInJsdom();
    const cfgStore = new api.ConfigStore();
    const qs = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.GeminiClient(cfgStore, qs, sched);
    const fakeTranslator = { state: 'idle', toggle: () => {}, retranslate: () => {}, clearSession: () => {} };

    const ui = new api.TranslatorUI(cfgStore, qs, cache, client, fakeTranslator);
    ui.mount();
    t.after(() => {
      ui.closeDrawer();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    const sr = ui.shadow;
    ui.openDrawer('translate');

    // Model select trigger renders selected label and opens grouped Liquid Glass picker
    const triggers = sr.querySelectorAll('.gpt-select-trigger');
    assert.ok(triggers.length >= 2, 'Custom Liquid Glass select triggers must render');
    const modelTrigger = ui.uiModelSelect.parentElement.querySelector('.gpt-select-trigger');
    assert.ok(modelTrigger);
    assert.match(modelTrigger.textContent, /Balanced/);

    modelTrigger.click();
    const pickerBackdrop = sr.querySelector('.gpt-picker-backdrop');
    assert.ok(pickerBackdrop, 'Liquid Glass picker backdrop must mount inside shadowRoot');
    assert.equal(sr.querySelectorAll('.gpt-picker-group-label').length, 2, 'Smart Presets & Single Models groups must render');
    assert.equal(sr.querySelectorAll('.gpt-picker-group-card').length, 2, 'Grouped option cards must render');
    assert.ok(sr.querySelector('.gpt-picker-opt-meta'), 'Structured meta pills must render in picker rows');

    // Escape closes picker with exit transition WITHOUT closing the underlying Settings drawer
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(sr.querySelector('.gpt-picker-backdrop.open'), null);
    assert.ok(sr.querySelector('.gpt-picker-backdrop.closing'));
    assert.equal(ui.backdrop.classList.contains('open'), true, 'Drawer must stay open when closing picker with Esc');
    await new Promise((r) => setTimeout(r, 240));
    assert.equal(sr.querySelector('.gpt-picker-backdrop'), null);

    // Selecting an option updates underlying <select>, ConfigStore, and trigger text
    modelTrigger.click();
    const nimOpt = sr.querySelector('.gpt-picker-option[data-value="preset:nim"]');
    assert.ok(nimOpt);
    nimOpt.click();
    assert.equal(ui.uiModelSelect.value, 'preset:nim');
    assert.equal(cfgStore.get().modelPreset, 'nim');
    assert.match(modelTrigger.textContent, /NVIDIA NIM Duo/);
    assert.equal(sr.querySelector('.gpt-picker-backdrop.open'), null);
    assert.ok(sr.querySelector('.gpt-picker-backdrop.closing'));

    // Target Language picker keeps all 15 options, supports instant search filter, and reveals custom language input
    const langTrigger = triggers[0];
    assert.ok(langTrigger);
    langTrigger.click();
    const langOpts = sr.querySelectorAll('.gpt-picker-option');
    assert.equal(langOpts.length, 15, 'All 15 target languages including Custom must render');

    const searchInput = sr.querySelector('.gpt-picker-search');
    assert.ok(searchInput, 'Search filter must appear for >= 10 options');
    searchInput.value = 'hin';
    searchInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    const visibleAfterSearch = Array.from(langOpts).filter((o) => !o.hidden).map((o) => o.dataset.value);
    assert.deepEqual(visibleAfterSearch, [
      'Hindi',
      'Hinglish',
      'Chinese (Simplified)',
      'Chinese (Traditional)',
    ]);

    searchInput.value = '';
    searchInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.equal(Array.from(langOpts).filter((o) => !o.hidden).length, 15);

    const customLangOpt = sr.querySelector('.gpt-picker-option[data-value="Custom"]');
    assert.ok(customLangOpt, 'Custom option must be present in Target Language picker');
    customLangOpt.click();
    const customInput = sr.querySelector('input[placeholder*="custom language"]');
    assert.ok(customInput && customInput.style.display === 'block', 'Clicking Custom must reveal custom language input');

    // Verify flex-shrink: 0 & min-height: 0 CSS guards against squashing bottom items
    const { UI_CSS } = await import('../src/ui/styles/index.js');
    assert.match(UI_CSS, /\.gpt-picker-list\s*\{[^}]*min-height:\s*0/);
    assert.match(UI_CSS, /\.gpt-picker-group-card\s*\{[^}]*flex-shrink:\s*0/);
  });

  it('clears saved key fields on drawer close/tab leave and never sends saved keys to an unsaved Fetch Models URL', async (t) => {
    const { api, dom, window, setRequestHandler } = loadUserscriptInJsdom();
    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('OR1: sk-or-v1-secretvaultkey'),
      openaiCompat: {
        baseUrl: 'https://openrouter.ai/api/v1',
        modelId: 'deepseek/deepseek-chat-v3-0324:free',
        apiKey: 'sk-saved-endpoint-secret',
      },
    });
    const qs = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.GeminiClient(cfgStore, qs, sched);
    const fakeTranslator = { state: 'idle', toggle: () => {}, retranslate: () => {}, clearSession: () => {} };

    const ui = new api.TranslatorUI(cfgStore, qs, cache, client, fakeTranslator);
    ui.mount();
    t.after(() => {
      ui.closeDrawer();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    ui.openDrawer('keys');
    const sr = ui.shadow;
    const vaultTextarea = sr.querySelector('textarea.gpt-textarea');
    const oaiKeyInput = sr.querySelector('[data-field="oai-api-key"]');
    const oaiBaseInput = sr.querySelector('[data-field="oai-base-url"]');
    const fetchBtn = sr.querySelector('[data-action="fetch-openai-models"]');

    assert.match(vaultTextarea.value, /sk-or-v1-secretvaultkey/);
    assert.equal(oaiKeyInput.value, 'sk-saved-endpoint-secret');

    // Switching away defers clearing saved plaintext key fields until the leave fade finishes
    ui.switchTab('advanced');
    assert.match(vaultTextarea.value, /sk-or-v1-secretvaultkey/);
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(vaultTextarea.value, '');
    assert.equal(oaiKeyInput.value, '');
    assert.match(sr.textContent, /plaintext API keys/i);

    // Re-opening Keys repopulates; closing drawer keeps fields during fade and clears after close finishes
    ui.switchTab('keys');
    assert.equal(oaiKeyInput.value, 'sk-saved-endpoint-secret');
    ui.closeDrawer();
    assert.equal(oaiKeyInput.value, 'sk-saved-endpoint-secret');
    await new Promise((r) => setTimeout(r, 240));
    assert.equal(vaultTextarea.value, '');
    assert.equal(oaiKeyInput.value, '');

    // Fetching models from a different unsaved URL must NOT leak saved endpoint or Vault keys
    let seenAuth = 'unset';
    setRequestHandler((opts) => {
      seenAuth = opts.headers && opts.headers.Authorization;
      opts.onload({
        status: 200,
        responseText: JSON.stringify({ data: [{ id: 'local-chat-model' }] }),
      });
      return { abort() {} };
    });
    ui.openDrawer('keys');
    oaiKeyInput.value = '';
    oaiKeyInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    oaiBaseInput.value = 'http://evil-or-other.example.com/v1';
    fetchBtn.click();
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(seenAuth, undefined, 'Must not send saved or Vault keys to an unsaved Base URL');

    // Dirty unsaved input is preserved on closeDrawer()
    oaiKeyInput.value = 'draft-unsaved-key';
    oaiKeyInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    ui.closeDrawer();
    assert.equal(oaiKeyInput.value, 'draft-unsaved-key');
  });
});
