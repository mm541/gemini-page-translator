import { createSvgIcon } from '../icons.js';
import { createSwitch, createGlassGroup } from '../primitives.js';

export function createAdvancedPanel(ctx) {
  const { configStore, cache, onToast, onRefreshState, onSyncPillVisibility } = ctx;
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
    inp.style.width = '106px';
    inp.min = String(min);
    if (typeof max === 'number') {
      inp.max = String(max);
    }
    inp.addEventListener('change', () => {
      const parsed = Math.floor(Number(inp.value));
      let val = Number.isFinite(parsed) && parsed >= min ? parsed : min;
      if (typeof max === 'number') {
        val = Math.min(max, val);
      }
      inp.value = String(val);
      configStore.save({ [key]: val });
    });
    row.append(lbl, inp);
    return { row, inp };
  };

  // 1. Batching & Concurrency Group
  const maxChars = makeNumInput('Batch max chars', 'batchMaxChars', 1);
  const maxItems = makeNumInput('Batch max items', 'batchMaxItems', 1);
  const conc = makeNumInput('Concurrency (1–4)', 'concurrency', 1, 4);
  const batchGroup = createGlassGroup(
    'Batching & Concurrency',
    [maxChars.row, maxItems.row, conc.row],
    { flush: true }
  );

  // 2. Translation Behavior Switches
  const makeBehaviorSwitch = (text, key) =>
    createSwitch(
      text,
      (checked) => {
        configStore.save({ [key]: checked });
      },
      { grouped: true }
    );

  const skipEn = makeBehaviorSwitch('Skip already-English text', 'skipSameLang');
  const trAttr = makeBehaviorSwitch('Translate placeholder / title / alt', 'translateAttributes');
  const obsDyn = makeBehaviorSwitch(
    'Auto-translate dynamic DOM changes (extra requests)',
    'observeDynamic'
  );
  const enCache = makeBehaviorSwitch('Enable persistent translation cache', 'enableCache');
  const behaviorGroup = createGlassGroup(
    'Translation Behavior',
    [skipEn.lbl, trAttr.lbl, obsDyn.lbl, enCache.lbl],
    { flush: true }
  );

  // 3. Cache Storage Card
  const cacheRow = document.createElement('div');
  cacheRow.className = 'gpt-row-inline';
  const uiCacheStatus = document.createElement('span');
  uiCacheStatus.className = 'gpt-hint';
  const clearCacheBtn = document.createElement('button');
  clearCacheBtn.type = 'button';
  clearCacheBtn.className = 'gpt-btn sm danger';
  clearCacheBtn.append(createSvgIcon('trash', 13), document.createTextNode('Clear Cache'));
  clearCacheBtn.addEventListener('click', () => {
    cache.clear();
    onRefreshState();
    onToast('Translation cache cleared.');
  });
  cacheRow.append(uiCacheStatus, clearCacheBtn);
  const cacheGroup = createGlassGroup('Translation Cache', [cacheRow]);

  // 4. Desktop <-> Mobile Sync Group
  const syncWarning = document.createElement('div');
  syncWarning.className = 'gpt-hint';
  syncWarning.textContent =
    'Warning: Exported JSON contains plaintext API keys. Store it securely.';

  const uiJsonTextarea = document.createElement('textarea');
  uiJsonTextarea.className = 'gpt-textarea';
  uiJsonTextarea.placeholder = 'Paste exported JSON here to import...';

  const jsonBtns = document.createElement('div');
  jsonBtns.className = 'gpt-btn-row';
  const exportBtn = document.createElement('button');
  exportBtn.type = 'button';
  exportBtn.className = 'gpt-btn';
  exportBtn.append(createSvgIcon('copy', 14), document.createTextNode('Export & Copy'));
  exportBtn.addEventListener('click', async () => {
    const json = configStore.exportJson();
    uiJsonTextarea.value = json;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(json);
        onToast('Config JSON (includes plaintext API keys) copied to clipboard.', 'warn');
        return;
      }
    } catch (_) {
      // Fallback select
    }
    uiJsonTextarea.select();
    onToast('Config JSON (includes plaintext API keys) generated below.', 'warn');
  });

  const importBtn = document.createElement('button');
  importBtn.type = 'button';
  importBtn.className = 'gpt-btn primary';
  importBtn.append(createSvgIcon('download', 14), document.createTextNode('Import JSON'));
  importBtn.addEventListener('click', () => {
    try {
      configStore.importJson(uiJsonTextarea.value);
      onRefreshState();
      onSyncPillVisibility();
      onToast('Config imported successfully.');
    } catch (err) {
      onToast(`Invalid JSON: ${err.message}`, 'error');
    }
  });
  jsonBtns.append(exportBtn, importBtn);

  const syncGroup = createGlassGroup(
    'Config Sync (Desktop ↔ Mobile)',
    [syncWarning, uiJsonTextarea, jsonBtns]
  );

  panel.append(batchGroup.wrap, behaviorGroup.wrap, cacheGroup.wrap, syncGroup.wrap);

  const sync = (cfg) => {
    maxChars.inp.value = String(cfg.batchMaxChars);
    maxItems.inp.value = String(cfg.batchMaxItems);
    conc.inp.value = String(cfg.concurrency);
    skipEn.chk.checked = Boolean(cfg.skipSameLang);
    trAttr.chk.checked = Boolean(cfg.translateAttributes);
    obsDyn.chk.checked = Boolean(cfg.observeDynamic);
    enCache.chk.checked = Boolean(cfg.enableCache);
    uiCacheStatus.textContent = `Cached entries: ${cache.size()}`;
  };

  return { el: panel, sync };
}
