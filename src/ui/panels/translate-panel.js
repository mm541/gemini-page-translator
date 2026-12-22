import { TARGET_LANGUAGES } from '../../core/constants.js';
import { resolveModelProvider } from '../../providers/index.js';
import {
  OPENAI_COMPAT_PROVIDER_ID,
  extractOpenAiCompatHost,
} from '../../providers/openai-compat.js';
import { createSvgIcon } from '../icons.js';
import { wrapSelect, createSwitch, createSegmentedControl, createGlassGroup } from '../primitives.js';

export function createTranslatePanel(ctx) {
  const { configStore, cache, translator, onCloseDrawer, onRefreshState, onToast, onSyncPillVisibility } = ctx;
  const panel = document.createElement('div');
  panel.className = 'gpt-panel';

  // 1. Elevated Hero Action Card
  const heroCard = document.createElement('div');
  heroCard.className = 'gpt-hero-card';

  const heroStatus = document.createElement('div');
  heroStatus.className = 'gpt-hero-status';
  const heroLeft = document.createElement('div');
  heroLeft.className = 'gpt-hero-left';
  const heroOrb = document.createElement('span');
  heroOrb.className = 'gpt-hero-orb';

  const heroTitle = document.createElement('div');
  heroTitle.className = 'gpt-hero-title';
  heroTitle.textContent = 'Ready to translate';
  heroLeft.append(heroOrb, heroTitle);

  const heroSub = document.createElement('div');
  heroSub.className = 'gpt-hero-sub';
  heroSub.textContent = `${location.hostname || 'Current page'} · → English`;
  heroStatus.append(heroLeft, heroSub);

  const uiPrimaryBtn = document.createElement('button');
  uiPrimaryBtn.type = 'button';
  uiPrimaryBtn.className = 'gpt-btn primary hero';
  uiPrimaryBtn.dataset.state = 'idle';
  const primaryIconSlot = document.createElement('span');
  primaryIconSlot.className = 'gpt-hero-btn-icon';
  primaryIconSlot.appendChild(createSvgIcon('sparkle', 16));
  const primaryLabel = document.createTextNode('Translate Page');
  uiPrimaryBtn.append(primaryIconSlot, primaryLabel);
  uiPrimaryBtn.addEventListener('click', () => {
    onCloseDrawer();
    translator.toggle();
  });

  const heroProgress = document.createElement('div');
  heroProgress.className = 'gpt-hero-progress';
  const heroProgressFill = document.createElement('div');
  heroProgressFill.className = 'gpt-hero-progress-fill';
  heroProgress.appendChild(heroProgressFill);

  const makeUtilTile = (cls, iconName, labelNode, onClick, actionName = null) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `gpt-util-btn ${cls}`;
    if (actionName) btn.dataset.action = actionName;
    const iconWrap = document.createElement('span');
    iconWrap.className = 'gpt-util-icon';
    iconWrap.appendChild(createSvgIcon(iconName, 15));
    const lbl = document.createElement('span');
    lbl.className = 'gpt-util-label';
    lbl.appendChild(labelNode);
    btn.append(iconWrap, lbl);
    btn.addEventListener('click', onClick);
    return btn;
  };

  const utilGrid = document.createElement('div');
  utilGrid.className = 'gpt-util-grid';

  const uiRetranslateBtn = makeUtilTile(
    'util-rerun',
    'refresh',
    document.createTextNode('Re-translate'),
    () => {
      onCloseDrawer();
      translator.retranslate();
    }
  );

  const flushCacheLabel = document.createTextNode('Flush Cache');
  const uiFlushCacheBtn = makeUtilTile(
    'util-cache',
    'trash',
    flushCacheLabel,
    () => {
      if (cache) cache.clear();
      onRefreshState();
      if (typeof onToast === 'function') onToast('Translation cache flushed.');
    },
    'flush-cache'
  );

  const clearSessionLabel = document.createTextNode('Clear Page');
  const uiClearSessionBtn = makeUtilTile(
    'util-clear',
    'close',
    clearSessionLabel,
    () => {
      if (translator && typeof translator.clearSession === 'function') {
        translator.clearSession();
      }
      onRefreshState();
      if (typeof onToast === 'function') onToast('Page session cleared.');
    },
    'clear-session'
  );

  utilGrid.append(uiRetranslateBtn, uiFlushCacheBtn, uiClearSessionBtn);
  heroCard.append(heroStatus, uiPrimaryBtn, utilGrid, heroProgress);

  // 2. Language & View Group
  const langRow = document.createElement('div');
  langRow.className = 'gpt-group-row';
  const langInline = document.createElement('div');
  langInline.className = 'gpt-inline-field';
  const langLabel = document.createElement('div');
  langLabel.className = 'gpt-field-label';
  langLabel.textContent = 'Target Language';

  const uiLangSelect = document.createElement('select');
  uiLangSelect.className = 'gpt-select';
  for (const l of TARGET_LANGUAGES) {
    const opt = document.createElement('option');
    opt.value = l;
    opt.textContent = l;
    uiLangSelect.appendChild(opt);
  }
  const uiCustomLang = document.createElement('input');
  uiCustomLang.type = 'text';
  uiCustomLang.className = 'gpt-input gpt-reveal-in';
  uiCustomLang.placeholder = 'Enter custom language (e.g. Bengali)';
  uiCustomLang.style.display = 'none';

  uiLangSelect.addEventListener('change', () => {
    if (uiLangSelect.value === 'Custom') {
      uiCustomLang.style.display = 'block';
      uiCustomLang.focus();
    } else {
      uiCustomLang.style.display = 'none';
      configStore.save({ targetLang: uiLangSelect.value });
      onRefreshState();
    }
  });
  uiCustomLang.addEventListener('change', () => {
    const v = uiCustomLang.value.trim();
    if (v) {
      configStore.save({ targetLang: v });
      onRefreshState();
    }
  });
  const langSelectWrap = wrapSelect(uiLangSelect, { title: 'Target Language' });
  langInline.append(langLabel, langSelectWrap);
  langRow.append(langInline, uiCustomLang);

  const modeRow = document.createElement('div');
  modeRow.className = 'gpt-group-row';
  const modeLabel = document.createElement('div');
  modeLabel.className = 'gpt-field-label';
  modeLabel.textContent = 'Display Mode';
  const modeCtrl = createSegmentedControl(
    [
      ['replace', 'Replace'],
      ['bilingual', 'Bilingual'],
    ],
    (val) => {
      configStore.save({ displayMode: val });
      onRefreshState();
      if (translator.state === 'translated') {
        translator.showOriginal();
        translator.showTranslated();
      }
    }
  );
  modeRow.append(modeLabel, modeCtrl.el);

  const langGroup = createGlassGroup('Language & View', [langRow, modeRow], { icon: 'globe' });

  // 3. Intelligence & Tone Group
  const presetRow = document.createElement('div');
  presetRow.className = 'gpt-group-row';

  const modelInline = document.createElement('div');
  modelInline.className = 'gpt-inline-field';
  const presetLabel = document.createElement('div');
  presetLabel.className = 'gpt-field-label';
  presetLabel.textContent = 'Model';

  const uiModelSelect = document.createElement('select');
  uiModelSelect.className = 'gpt-select';
  uiModelSelect.setAttribute('aria-label', 'Model');
  uiModelSelect.addEventListener('change', () => {
    const val = uiModelSelect.value || '';
    if (val.startsWith('preset:')) {
      configStore.save({ modelPreset: val.slice(7) });
      onRefreshState();
    } else if (val.startsWith('model:')) {
      configStore.save({ modelPreset: 'single', selectedModel: val.slice(6) });
      onRefreshState();
    }
  });
  const modelSelectWrap = wrapSelect(uiModelSelect, { title: 'Select Model' });
  modelInline.append(presetLabel, modelSelectWrap);

  const quickChipsDef = [
    { label: 'Lite Duo', preset: 'lite' },
    { label: '3.1 Lite', preset: 'single', model: 'gemini-3.1-flash-lite' },
    { label: 'NIM Duo', preset: 'nim' },
    { label: 'NIM Super', preset: 'single', model: 'nvidia/nemotron-3.5-super-vl-120b-a12b' },
    { label: 'NIM Bolt', preset: 'single', model: 'nvidia/nemotron-3.5-bolt-e4b' },
    { label: 'NIM Ultra', preset: 'single', model: 'nvidia/nemotron-3-ultra-550b-a55b' },
    { label: 'Custom API', preset: 'openai', requiresOai: true },
  ];
  const quickChipRow = document.createElement('div');
  quickChipRow.className = 'gpt-chip-row';
  const uiQuickChips = quickChipsDef.map((def) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gpt-chip';
    btn.textContent = def.label;
    btn.dataset.preset = def.preset;
    if (def.requiresOai) btn.dataset.requiresOai = '1';
    if (def.model) btn.dataset.model = def.model;
    btn.addEventListener('click', () => {
      if (def.model) {
        configStore.save({ modelPreset: 'single', selectedModel: def.model });
      } else {
        configStore.save({ modelPreset: def.preset });
      }
      onRefreshState();
    });
    quickChipRow.appendChild(btn);
    return btn;
  });

  const uiPresetHint = document.createElement('div');
  uiPresetHint.className = 'gpt-chain-pill';
  presetRow.append(modelInline, quickChipRow, uiPresetHint);

  const styleRow = document.createElement('div');
  styleRow.className = 'gpt-group-row';
  const styleLabel = document.createElement('div');
  styleLabel.className = 'gpt-field-label';
  styleLabel.textContent = 'Translation Style';
  const styleCtrl = createSegmentedControl(
    [
      ['natural', 'Natural'],
      ['literal', 'Literal'],
      ['concise', 'Concise'],
    ],
    (val) => {
      configStore.save({ style: val });
      onRefreshState();
    }
  );
  const uiCustomPrompt = document.createElement('input');
  uiCustomPrompt.type = 'text';
  uiCustomPrompt.className = 'gpt-input';
  uiCustomPrompt.placeholder = 'Optional note (e.g. Keep anime honorifics)';
  uiCustomPrompt.addEventListener('change', () => {
    configStore.save({ customPrompt: uiCustomPrompt.value.trim() });
  });
  styleRow.append(styleLabel, styleCtrl.el, uiCustomPrompt);

  const intelGroup = createGlassGroup('Intelligence & Tone', [presetRow, styleRow], {
    icon: 'sparkle',
  });

  // 4. This Website Switches
  const autoHostSw = createSwitch(
    `Auto-translate ${location.hostname || 'this site'}`,
    (checked) => {
      const host = location.hostname;
      const set = new Set(configStore.get().autoTranslateHosts);
      if (checked) set.add(host);
      else set.delete(host);
      configStore.save({ autoTranslateHosts: Array.from(set) });
    },
    { grouped: true }
  );

  const hidePillSw = createSwitch(
    `Hide floating button on ${location.hostname || 'this site'}`,
    (checked) => {
      const host = location.hostname;
      const set = new Set(configStore.get().hiddenPillHosts);
      if (checked) set.add(host);
      else set.delete(host);
      configStore.save({ hiddenPillHosts: Array.from(set) });
      onSyncPillVisibility();
    },
    { grouped: true }
  );

  const siteGroup = createGlassGroup('This Website', [autoHostSw.lbl, hidePillSw.lbl], {
    flush: true,
  });

  panel.append(heroCard, langGroup.wrap, intelGroup.wrap, siteGroup.wrap);

  let lastHeroIcon = 'sparkle';
  const setHeroIcon = (iconName) => {
    if (lastHeroIcon === iconName) return;
    lastHeroIcon = iconName;
    primaryIconSlot.textContent = '';
    primaryIconSlot.appendChild(createSvgIcon(iconName, iconName === 'stop' ? 14 : 16));
  };

  const sync = (cfg, state, progress = { completed: 0, total: 0 }) => {
    heroOrb.className = `gpt-hero-orb ${state}`;
    heroCard.classList.toggle('translating', state === 'translating');
    uiPrimaryBtn.dataset.state = state || 'idle';
    const hostLabel = location.hostname || 'Current page';
    heroSub.textContent = `${hostLabel} · → ${cfg.targetLang}`;

    if (state === 'translating') {
      heroTitle.textContent =
        progress.total > 0
          ? `Translating batch ${progress.completed} of ${progress.total}…`
          : 'Scanning page elements…';
      primaryLabel.nodeValue = 'Stop & Show Original';
      setHeroIcon('stop');
      if (progress.total > 0) {
        const pct = Math.min(100, Math.round((progress.completed / progress.total) * 100));
        heroProgressFill.classList.remove('indeterminate');
        heroProgressFill.style.width = `${pct}%`;
      } else {
        heroProgressFill.classList.add('indeterminate');
        heroProgressFill.style.width = '';
      }
    } else if (state === 'translated') {
      heroTitle.textContent = 'Page translated';
      primaryLabel.nodeValue = 'Show Original';
      setHeroIcon('refresh');
      heroProgressFill.classList.remove('indeterminate');
      heroProgressFill.style.width = '0%';
    } else if (state === 'original') {
      heroTitle.textContent = 'Showing original text';
      primaryLabel.nodeValue = 'Show Translated';
      setHeroIcon('sparkle');
      heroProgressFill.classList.remove('indeterminate');
      heroProgressFill.style.width = '0%';
    } else {
      heroTitle.textContent = 'Ready to translate';
      primaryLabel.nodeValue = 'Translate Page';
      setHeroIcon('sparkle');
      heroProgressFill.classList.remove('indeterminate');
      heroProgressFill.style.width = '0%';
    }

    if (TARGET_LANGUAGES.includes(cfg.targetLang) && cfg.targetLang !== 'Custom') {
      uiLangSelect.value = cfg.targetLang;
      uiCustomLang.style.display = 'none';
    } else {
      uiLangSelect.value = 'Custom';
      uiCustomLang.style.display = 'block';
      uiCustomLang.value = cfg.targetLang;
    }

    modeCtrl.setActive(cfg.displayMode);
    styleCtrl.setActive(cfg.style);

    const oaiHost = extractOpenAiCompatHost(cfg.openaiCompat && cfg.openaiCompat.baseUrl);
    uiModelSelect.textContent = '';
    const presetGroup = document.createElement('optgroup');
    presetGroup.label = 'Smart Presets';
    for (const [id, label, meta] of [
      ['lite', 'Flash-Lite Duo', '3.5 ↔ 3.1'],
      ['nim', 'NVIDIA NIM Duo', 'Super ↔ Bolt'],
      ['openai', 'OpenAI-Compatible', oaiHost || 'Custom API'],
      ['balanced', 'Balanced', '3.5 Lite'],
      ['quality', 'Quality Cascade', '4 → 3.8 → 3.5'],
      ['custom', 'Custom Chain', 'Manual'],
    ]) {
      const opt = document.createElement('option');
      opt.value = `preset:${id}`;
      opt.textContent = label;
      opt.dataset.meta = meta;
      presetGroup.appendChild(opt);
    }
    const singleGroup = document.createElement('optgroup');
    singleGroup.label = 'Single Models';
    const knownModels = cfg.knownModels || [];
    for (const m of knownModels) {
      const opt = document.createElement('option');
      opt.value = `model:${m.id}`;
      const prov = resolveModelProvider(m.id, knownModels);
      const cleanName = String(m.name || m.id).replace(/\s*\((NIM|Custom)\)\s*$/i, '');
      opt.textContent = cleanName;
      opt.dataset.meta =
        prov === 'nvidia-nim'
          ? 'NIM · ~40 RPM'
          : prov === OPENAI_COMPAT_PROVIDER_ID
            ? 'Custom API'
            : `${m.defaultRpd || '?'}/d`;
      singleGroup.appendChild(opt);
    }
    if (cfg.selectedModel && !knownModels.some((m) => m.id === cfg.selectedModel)) {
      const extraOpt = document.createElement('option');
      extraOpt.value = `model:${cfg.selectedModel}`;
      extraOpt.textContent = cfg.selectedModel;
      singleGroup.appendChild(extraOpt);
    }
    uiModelSelect.append(presetGroup, singleGroup);
    uiModelSelect.value =
      cfg.modelPreset === 'single' ? `model:${cfg.selectedModel}` : `preset:${cfg.modelPreset}`;

    for (const chip of uiQuickChips) {
      if (chip.dataset.requiresOai) {
        chip.style.display = oaiHost || cfg.modelPreset === 'openai' ? '' : 'none';
      }
      const isMatch = chip.dataset.model
        ? cfg.modelPreset === 'single' && cfg.selectedModel === chip.dataset.model
        : cfg.modelPreset === chip.dataset.preset;
      chip.classList.toggle('active', isMatch);
    }

    const tiers = configStore.getActiveModelTiers();
    const chain = configStore.getActiveModelChain();
    const activeMeta = (cfg.knownModels || []).find((m) => m.id === chain[0]);
    const primaryProv = chain[0] && resolveModelProvider(chain[0], cfg.knownModels);
    const isSingleNim = primaryProv === 'nvidia-nim';
    const isSingleOai = cfg.modelPreset === 'openai' || primaryProv === OPENAI_COMPAT_PROVIDER_ID;
    const rpdHint = isSingleNim
      ? ' · ~40 RPM'
      : isSingleOai
        ? oaiHost
          ? ` · ${oaiHost}`
          : ' · Custom API'
        : activeMeta && activeMeta.defaultRpd
          ? ` · ${activeMeta.defaultRpd}/day`
          : '';
    if (tiers[0] && tiers[0].mode === 'alternate' && tiers.length > 1) {
      uiPresetHint.textContent = `Alternates: ${tiers[0].models.join(' ↔ ')} · fallback: ${tiers[1].models.join(' ↔ ')}`;
    } else if (tiers[0] && tiers[0].mode === 'alternate') {
      uiPresetHint.textContent = `Alternates: ${tiers[0].models.join(' ↔ ')}`;
    } else if (chain.length === 0 && cfg.modelPreset === 'openai') {
      uiPresetHint.textContent = 'Configure Base URL & Model ID in Keys & Models';
    } else {
      uiPresetHint.textContent =
        chain.length === 1
          ? `Active: ${chain[0]}${rpdHint}`
          : `Chain: ${chain.join(' → ')}${isSingleOai && oaiHost ? ` · ${oaiHost}` : ''}`;
    }
    uiCustomPrompt.value = cfg.customPrompt || '';

    const cacheCount = cache && typeof cache.size === 'function' ? cache.size() : 0;
    flushCacheLabel.nodeValue = cacheCount > 0 ? `Flush Cache (${cacheCount})` : 'Flush Cache';
    const sessionCount =
      translator && translator.sessionTranslations ? translator.sessionTranslations.size : 0;
    clearSessionLabel.nodeValue = sessionCount > 0 ? `Clear Page (${sessionCount})` : 'Clear Page';

    const host = location.hostname;
    autoHostSw.chk.checked = cfg.autoTranslateHosts.includes(host);
    hidePillSw.chk.checked = cfg.hiddenPillHosts.includes(host);
    langSelectWrap.syncSelect();
    modelSelectWrap.syncSelect();
  };

  return {
    el: panel,
    refs: {
      uiPrimaryBtn,
      uiRetranslateBtn,
      uiFlushCacheBtn,
      uiClearSessionBtn,
      uiAutoHostChk: autoHostSw.chk,
      uiHidePillChk: hidePillSw.chk,
      uiModeBtns: modeCtrl.buttons,
      uiModelSelect,
      uiQuickChips,
      uiStyleBtns: styleCtrl.buttons,
    },
    sync,
  };
}
