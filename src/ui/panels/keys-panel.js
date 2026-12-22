import { DEFAULT_KNOWN_MODELS } from '../../core/constants.js';
import { DEFAULT_PROVIDER_ID, resolveModelProvider } from '../../providers/index.js';
import {
  OPENAI_COMPAT_PROVIDER_ID,
  OPENAI_COMPAT_PRESETS,
  normalizeOpenAiBaseUrl,
  extractOpenAiCompatHost,
  isInsecureRemoteHttpUrl,
  doesVaultKeyMatchOpenAiHost,
} from '../../providers/openai-compat.js';
import { deriveKeyId, maskKey, parseApiKeys, formatApiKeysText } from '../../core/utils.js';
import { createSvgIcon } from '../icons.js';
import { wrapSelect, createSwitch, createGlassGroup } from '../primitives.js';

export function createKeysPanel(ctx) {
  const { configStore, quotaStore, client, onToast, onRefreshState } = ctx;
  const panel = document.createElement('div');
  panel.className = 'gpt-panel';

  // 1. API Key Vault Group
  const summaryBar = document.createElement('div');
  summaryBar.className = 'gpt-summary-bar';
  const summaryLeft = document.createElement('span');
  const summaryRight = document.createElement('strong');
  summaryBar.append(summaryLeft, summaryRight);

  const keyHint = document.createElement('div');
  keyHint.className = 'gpt-hint';
  keyHint.textContent =
    'One key per line: "Label: AIza..." (Gemini), "Label: nvapi-..." (NIM), or OpenRouter/Groq/Cerebras/DeepSeek ("sk-or-...", "gsk_...", "csk-...", "sk-...").';

  const uiKeysTextarea = document.createElement('textarea');
  uiKeysTextarea.className = 'gpt-textarea';
  uiKeysTextarea.placeholder =
    'Gemini1: AIzaSy...\nNvidia1: nvapi-...\nOpenRouter1: sk-or-v1-...';

  let keysDirty = false;
  let oaiKeyDirty = false;
  uiKeysTextarea.addEventListener('input', () => {
    keysDirty = true;
  });

  const keyBtns = document.createElement('div');
  keyBtns.className = 'gpt-btn-row';
  const saveKeysBtn = document.createElement('button');
  saveKeysBtn.type = 'button';
  saveKeysBtn.className = 'gpt-btn primary';
  saveKeysBtn.textContent = 'Save Keys';
  saveKeysBtn.addEventListener('click', () => {
    const parsed = parseApiKeys(uiKeysTextarea.value);
    keysDirty = false;
    configStore.save({ apiKeys: parsed });
    quotaStore.clearKeyInvalid(parsed.map((k) => k.id));
    onRefreshState();
    onToast(`Saved ${parsed.length} API key(s).`);
  });

  const resetQuotaBtn = document.createElement('button');
  resetQuotaBtn.type = 'button';
  resetQuotaBtn.className = 'gpt-btn danger';
  resetQuotaBtn.textContent = 'Reset Quota';
  resetQuotaBtn.addEventListener('click', () => {
    quotaStore.resetAll();
    onRefreshState();
    onToast('Quota counters reset.');
  });
  keyBtns.append(saveKeysBtn, resetQuotaBtn);

  const vaultGroup = createGlassGroup(
    'API Key Vault',
    [summaryBar, keyHint, uiKeysTextarea, keyBtns],
    { icon: 'key' }
  );

  // 1b. OpenAI-Compatible Endpoint Group
  const oaiPresetRow = document.createElement('div');
  oaiPresetRow.className = 'gpt-chip-row';

  const oaiBaseLabel = document.createElement('div');
  oaiBaseLabel.className = 'gpt-field-label';
  oaiBaseLabel.textContent = 'Base URL';
  const oaiBaseInput = document.createElement('input');
  oaiBaseInput.type = 'text';
  oaiBaseInput.className = 'gpt-input';
  oaiBaseInput.dataset.field = 'oai-base-url';
  oaiBaseInput.placeholder = 'https://openrouter.ai/api/v1';

  const oaiModelLabel = document.createElement('div');
  oaiModelLabel.className = 'gpt-field-label';
  oaiModelLabel.textContent = 'Model ID(s) (comma-separated for fallback)';
  const oaiModelInput = document.createElement('input');
  oaiModelInput.type = 'text';
  oaiModelInput.className = 'gpt-input';
  oaiModelInput.dataset.field = 'oai-model-id';
  oaiModelInput.placeholder = 'deepseek/deepseek-chat-v3-0324:free';

  const oaiKeyLabel = document.createElement('div');
  oaiKeyLabel.className = 'gpt-field-label';
  oaiKeyLabel.textContent = 'API Key (optional for Ollama / LM Studio)';
  const oaiKeyInput = document.createElement('input');
  oaiKeyInput.type = 'password';
  oaiKeyInput.className = 'gpt-input';
  oaiKeyInput.dataset.field = 'oai-api-key';
  oaiKeyInput.placeholder = 'Optional for local servers or if saved in Vault';
  oaiKeyInput.addEventListener('input', () => {
    oaiKeyDirty = true;
  });

  const defaultModelsSet = new Set(OPENAI_COMPAT_PRESETS.map((p) => p.defaultModel));
  const oaiPresetChips = OPENAI_COMPAT_PRESETS.map((preset) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'gpt-chip';
    chip.textContent = preset.name;
    chip.dataset.oaiPreset = preset.id;
    chip.addEventListener('click', () => {
      oaiBaseInput.value = preset.baseUrl;
      oaiModelInput.placeholder = preset.defaultModel;
      const curModel = oaiModelInput.value.trim();
      if (!curModel || defaultModelsSet.has(curModel)) {
        oaiModelInput.value = preset.defaultModel;
      }
      for (const c of oaiPresetChips) {
        c.classList.toggle('active', c === chip);
      }
    });
    oaiPresetRow.appendChild(chip);
    return chip;
  });

  const oaiBtns = document.createElement('div');
  oaiBtns.className = 'gpt-btn-row';
  const saveOaiBtn = document.createElement('button');
  saveOaiBtn.type = 'button';
  saveOaiBtn.className = 'gpt-btn primary';
  saveOaiBtn.dataset.action = 'save-openai';
  saveOaiBtn.textContent = 'Save & Use';
  saveOaiBtn.addEventListener('click', () => {
    const rawBase = oaiBaseInput.value.trim();
    const baseUrl = normalizeOpenAiBaseUrl(rawBase);
    if (rawBase && !baseUrl) {
      onToast('Enter a valid http:// or https:// Base URL.', 'warn');
      return;
    }
    const modelId = oaiModelInput.value.trim();
    const apiKey = oaiKeyInput.value.trim();
    oaiKeyDirty = false;
    const update = {
      openaiCompat: { baseUrl, modelId, apiKey },
    };
    if (baseUrl && modelId) {
      update.modelPreset = 'openai';
    }
    configStore.save(update);
    if (
      client &&
      client.scheduler &&
      typeof client.scheduler.clearUnavailableModels === 'function'
    ) {
      client.scheduler.clearUnavailableModels();
    }
    const resetIds = ['k_openai_local'];
    for (const part of apiKey.split(/[\r\n,]+/)) {
      const clean = part.trim();
      if (clean) resetIds.push(deriveKeyId(clean));
    }
    quotaStore.clearKeyInvalid(resetIds);
    onRefreshState();
    if (baseUrl && isInsecureRemoteHttpUrl(baseUrl)) {
      onToast(
        'Saved endpoint (warning: unencrypted http:// sends API keys in plaintext).',
        'warn'
      );
      return;
    }
    onToast(
      baseUrl
        ? modelId
          ? 'Saved & switched to OpenAI-Compatible endpoint.'
          : 'Saved OpenAI-Compatible Base URL. Enter a Model ID to use it.'
        : 'Cleared OpenAI-Compatible endpoint.'
    );
  });

  const fetchOaiModelsBtn = document.createElement('button');
  fetchOaiModelsBtn.type = 'button';
  fetchOaiModelsBtn.className = 'gpt-btn sm';
  fetchOaiModelsBtn.dataset.action = 'fetch-openai-models';
  const fetchOaiLabel = document.createTextNode('Fetch Models');
  fetchOaiModelsBtn.append(createSvgIcon('refresh', 13), fetchOaiLabel);
  fetchOaiModelsBtn.addEventListener('click', async () => {
    const cfg = configStore.get();
    const savedBase = (cfg.openaiCompat && cfg.openaiCompat.baseUrl) || '';
    const baseUrl = normalizeOpenAiBaseUrl(oaiBaseInput.value) || savedBase;
    if (!baseUrl) {
      onToast('Enter a valid Base URL first.', 'warn');
      return;
    }
    const isSameAsSavedBase = Boolean(savedBase && baseUrl === savedBase);
    const typedKey = oaiKeyInput.value.trim();
    const vaultOai = isSameAsSavedBase
      ? (cfg.apiKeys || []).find(
          (k) =>
            k.provider === OPENAI_COMPAT_PROVIDER_ID &&
            doesVaultKeyMatchOpenAiHost(k.key, baseUrl)
        )
      : null;
    const savedEndpointKey =
      isSameAsSavedBase && cfg.openaiCompat && typeof cfg.openaiCompat.apiKey === 'string'
        ? cfg.openaiCompat.apiKey.split(/[\r\n,]+/)[0].trim()
        : '';
    const resolvedKey = typedKey || savedEndpointKey || (vaultOai && vaultOai.key) || '';
    if (isInsecureRemoteHttpUrl(baseUrl) && resolvedKey) {
      onToast('Warning: unencrypted http:// URL sends your API key in plaintext.', 'warn');
    }
    fetchOaiModelsBtn.disabled = true;
    fetchOaiLabel.nodeValue = 'Fetching...';
    try {
      const models = await client.fetchAvailableModels(resolvedKey, OPENAI_COMPAT_PROVIDER_ID, {
        baseUrl,
      });
      const existing = Array.isArray(cfg.knownModels) ? [...cfg.knownModels] : [];
      const seen = new Set(existing.map((m) => m.id));
      for (const m of models) {
        if (!seen.has(m.id)) {
          seen.add(m.id);
          existing.push(m);
        }
      }
      const patch = { knownModels: existing };
      if (!oaiModelInput.value.trim() && models.length > 0) {
        oaiModelInput.value = models[0].id;
        patch.openaiCompat = {
          baseUrl,
          modelId: models[0].id,
          apiKey: oaiKeyInput.value.trim(),
        };
      }
      configStore.save(patch);
      onRefreshState();
      onToast(`Found ${models.length} model(s).`);
    } catch (err) {
      onToast(`Model fetch failed: ${err.message}`, 'error');
    } finally {
      fetchOaiModelsBtn.disabled = false;
      fetchOaiLabel.nodeValue = 'Fetch Models';
    }
  });
  oaiBtns.append(saveOaiBtn, fetchOaiModelsBtn);

  const makeFieldStack = (labelEl, inputEl) => {
    const stack = document.createElement('div');
    stack.className = 'gpt-field-stack';
    stack.append(labelEl, inputEl);
    return stack;
  };

  const oaiGroup = createGlassGroup(
    'OpenAI-Compatible Endpoint',
    [
      oaiPresetRow,
      makeFieldStack(oaiBaseLabel, oaiBaseInput),
      makeFieldStack(oaiModelLabel, oaiModelInput),
      makeFieldStack(oaiKeyLabel, oaiKeyInput),
      oaiBtns,
    ],
    { icon: 'globe' }
  );

  // 2. Live Key & Quota Telemetry
  const quotaGroup = document.createElement('div');
  quotaGroup.className = 'gpt-group';
  const quotaLabel = document.createElement('div');
  quotaLabel.className = 'gpt-group-title';
  quotaLabel.textContent = 'Live Key & Quota Status (Resets Midnight PT)';
  const uiQuotaList = document.createElement('div');
  uiQuotaList.className = 'gpt-card-list';
  quotaGroup.append(quotaLabel, uiQuotaList);

  // 3. Custom Model Fallback Order
  const chainSection = document.createElement('div');
  chainSection.className = 'gpt-group';
  const chainHeader = document.createElement('div');
  chainHeader.className = 'gpt-row-inline';
  const chainLabel = document.createElement('div');
  chainLabel.className = 'gpt-group-title';
  chainLabel.textContent = 'Custom Model Fallback Order';

  const fetchModelsBtn = document.createElement('button');
  fetchModelsBtn.type = 'button';
  fetchModelsBtn.className = 'gpt-btn sm';
  const fetchLabel = document.createTextNode('Fetch Models');
  fetchModelsBtn.append(createSvgIcon('refresh', 13), fetchLabel);
  fetchModelsBtn.addEventListener('click', async () => {
    const cfg = configStore.get();
    const keys = cfg.apiKeys || [];
    const hasOaiUrl = Boolean(cfg.openaiCompat && cfg.openaiCompat.baseUrl);
    if (!keys.length && !hasOaiUrl) {
      onToast('Save an API key or OpenAI-Compatible Base URL first.', 'warn');
      return;
    }
    fetchModelsBtn.disabled = true;
    fetchLabel.nodeValue = 'Fetching...';
    try {
      const merged = DEFAULT_KNOWN_MODELS.map((m) => ({ ...m }));
      const seen = new Set(merged.map((m) => m.id));
      const firstKeyByProvider = new Map();
      for (const k of keys) {
        const pid = k.provider || DEFAULT_PROVIDER_ID;
        if (!firstKeyByProvider.has(pid)) firstKeyByProvider.set(pid, k.key);
      }
      if (hasOaiUrl && !firstKeyByProvider.has(OPENAI_COMPAT_PROVIDER_ID)) {
        const firstOaiKey =
          cfg.openaiCompat && typeof cfg.openaiCompat.apiKey === 'string'
            ? cfg.openaiCompat.apiKey.split(/[\r\n,]+/)[0].trim()
            : '';
        firstKeyByProvider.set(OPENAI_COMPAT_PROVIDER_ID, firstOaiKey);
      }
      let totalFound = 0;
      for (const [providerId, apiKey] of firstKeyByProvider.entries()) {
        const opts =
          providerId === OPENAI_COMPAT_PROVIDER_ID && hasOaiUrl
            ? { baseUrl: cfg.openaiCompat.baseUrl }
            : {};
        if (providerId === OPENAI_COMPAT_PROVIDER_ID && !opts.baseUrl) continue;
        const models = await client.fetchAvailableModels(apiKey, providerId, opts);
        totalFound += models.length;
        for (const m of models) {
          if (!seen.has(m.id)) {
            seen.add(m.id);
            merged.push(m);
          }
        }
      }
      configStore.save({ knownModels: merged });
      onRefreshState();
      onToast(`Found ${totalFound} model(s).`);
    } catch (err) {
      onToast(`Model fetch failed: ${err.message}`, 'error');
    } finally {
      fetchModelsBtn.disabled = false;
      fetchLabel.nodeValue = 'Fetch Models';
    }
  });
  chainHeader.append(chainLabel, fetchModelsBtn);

  const uiModelChainList = document.createElement('div');
  uiModelChainList.className = 'gpt-card-list';

  const addRow = document.createElement('div');
  addRow.className = 'gpt-btn-row';
  const uiAddModelSelect = document.createElement('select');
  uiAddModelSelect.className = 'gpt-select';
  const addModelWrap = wrapSelect(uiAddModelSelect, { title: 'Add Model to Chain' });
  addModelWrap.style.flex = '1';
  const addModelBtn = document.createElement('button');
  addModelBtn.type = 'button';
  addModelBtn.className = 'gpt-btn sm';
  addModelBtn.textContent = '+ Add';
  addModelBtn.addEventListener('click', () => {
    const id = uiAddModelSelect.value;
    if (!id) return;
    const chain = [...configStore.get().customModelChain];
    if (!chain.includes(id)) {
      chain.push(id);
      configStore.save({ customModelChain: chain, modelPreset: 'custom' });
      onRefreshState();
    }
  });
  addRow.append(addModelWrap, addModelBtn);
  const rotateSw = createSwitch(
    'Alternate custom models evenly (round-robin)',
    (checked) => {
      configStore.save({
        modelRotation: checked ? 'alternate' : 'waterfall',
        modelPreset: 'custom',
      });
      onRefreshState();
    }
  );

  chainSection.append(chainHeader, rotateSw.lbl, uiModelChainList, addRow);

  panel.append(vaultGroup.wrap, oaiGroup.wrap, quotaGroup, chainSection);

  const renderQuotaCards = (cfg) => {
    const ptDate = quotaStore.ensureToday();
    const chain = configStore.getActiveModelChain();
    const now = Date.now();
    uiQuotaList.textContent = '';

    const tiers = configStore.getActiveModelTiers();
    const primaryTier = tiers[0];
    const primaryModels = (primaryTier && primaryTier.models) || [];
    const oaiHost = extractOpenAiCompatHost(cfg.openaiCompat && cfg.openaiCompat.baseUrl);
    const isNimPrimary =
      primaryModels.length > 0 &&
      primaryModels.every((id) => resolveModelProvider(id, cfg.knownModels) === 'nvidia-nim');
    const isOpenAiPrimary =
      cfg.modelPreset === 'openai' ||
      (primaryModels.length > 0 &&
        primaryModels.every(
          (id) => resolveModelProvider(id, cfg.knownModels) === OPENAI_COMPAT_PROVIDER_ID
        ));
    const matchingPrimaryKeys = cfg.apiKeys.filter((k) =>
      primaryModels.some((id) => resolveModelProvider(id, cfg.knownModels) === (k.provider || DEFAULT_PROVIDER_ID))
    );

    if (isOpenAiPrimary) {
      const oaiExtraKeys =
        cfg.openaiCompat && cfg.openaiCompat.apiKey
          ? cfg.openaiCompat.apiKey
              .split(/[\r\n,]+/)
              .map((s) => s.trim())
              .filter(Boolean).length
          : 0;
      const totalOaiKeys = matchingPrimaryKeys.length + oaiExtraKeys;
      const keyDesc = totalOaiKeys > 0 ? `${totalOaiKeys} key(s)` : oaiHost ? 'Local / No-Key' : 'No key';
      summaryLeft.textContent = `${keyDesc} · ${oaiHost || 'Not configured'} · ${primaryModels[0] || '-'}`;
      summaryRight.textContent = 'Custom API';
    } else if (isNimPrimary) {
      summaryLeft.textContent = `${matchingPrimaryKeys.length} NIM key(s) · ${primaryTier.mode === 'alternate' ? `Alternating (${primaryModels.length} models)` : primaryModels[0]}`;
      summaryRight.textContent = `~${matchingPrimaryKeys.length * 40} RPM`;
    } else if (primaryTier && primaryTier.mode === 'alternate' && primaryTier.models.length > 1) {
      const tierRpd = primaryTier.models.reduce((sum, id) => {
        const meta = (cfg.knownModels || []).find((m) => m.id === id);
        return sum + ((meta && meta.defaultRpd) || 20);
      }, 0);
      summaryLeft.textContent = `${matchingPrimaryKeys.length} active key(s) · Alternating (${primaryTier.models.length} models)`;
      summaryRight.textContent = `${matchingPrimaryKeys.length * tierRpd} req/day`;
    } else {
      const primaryModelMeta = (cfg.knownModels || []).find((m) => m.id === chain[0]);
      const baseRpd = (primaryModelMeta && primaryModelMeta.defaultRpd) || 20;
      summaryLeft.textContent = `${matchingPrimaryKeys.length} active key(s) · Primary: ${chain[0] || '-'}`;
      summaryRight.textContent = `${matchingPrimaryKeys.length * baseRpd} req/day`;
    }

    const displayKeys = [...cfg.apiKeys];
    if (cfg.openaiCompat && cfg.openaiCompat.baseUrl) {
      const extraRaw = typeof cfg.openaiCompat.apiKey === 'string' ? cfg.openaiCompat.apiKey : '';
      const seen = new Set(displayKeys.map((k) => k.key));
      let addedExtra = 0;
      for (const part of extraRaw.split(/[\r\n,]+/)) {
        const clean = part.trim();
        if (clean && !seen.has(clean)) {
          seen.add(clean);
          addedExtra += 1;
          displayKeys.push({
            id: deriveKeyId(clean),
            key: clean,
            label: `Endpoint (${oaiHost || 'Custom'})`,
            provider: OPENAI_COMPAT_PROVIDER_ID,
          });
        }
      }
      const hasAnyOai = displayKeys.some((k) => k.provider === OPENAI_COMPAT_PROVIDER_ID);
      if (!hasAnyOai && addedExtra === 0) {
        displayKeys.push({
          id: 'k_openai_local',
          key: '',
          label: `Local / No-Key (${oaiHost || 'Custom'})`,
          provider: OPENAI_COMPAT_PROVIDER_ID,
        });
      }
    }

    if (displayKeys.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'gpt-card';
      const emptyHint = document.createElement('div');
      emptyHint.className = 'gpt-hint';
      emptyHint.textContent =
        'No API keys saved yet. Paste a key or configure an OpenAI-Compatible endpoint above.';
      empty.appendChild(emptyHint);
      uiQuotaList.appendChild(empty);
      return;
    }

    for (const k of displayKeys) {
      const keyProvider = k.provider || DEFAULT_PROVIDER_ID;
      const card = document.createElement('div');
      card.className = 'gpt-card';
      const top = document.createElement('div');
      top.className = 'gpt-row-inline';
      const nameWrap = document.createElement('div');
      nameWrap.style.display = 'flex';
      nameWrap.style.alignItems = 'center';
      nameWrap.style.gap = '6px';
      const name = document.createElement('strong');
      name.textContent = k.label;
      const provBadge = document.createElement('span');
      provBadge.className = 'gpt-badge';
      provBadge.textContent =
        keyProvider === 'nvidia-nim'
          ? 'NIM'
          : keyProvider === OPENAI_COMPAT_PROVIDER_ID
            ? 'OpenAI'
            : 'Gemini';
      nameWrap.append(name, provBadge);
      const keyPill = document.createElement('span');
      keyPill.className = 'gpt-key-pill';
      keyPill.textContent = k.key ? maskKey(k.key) : 'No Key';
      top.append(nameWrap, keyPill);
      card.appendChild(top);

      const matchingModels = chain.filter(
        (id) => resolveModelProvider(id, cfg.knownModels) === keyProvider
      );
      if (matchingModels.length === 0) {
        const standby = document.createElement('div');
        standby.className = 'gpt-hint';
        standby.textContent = 'Standby (used when switching to matching provider models).';
        card.appendChild(standby);
      }

      for (const modelId of matchingModels) {
        const stat = quotaStore.getStat(k.id, modelId);
        const meta = (cfg.knownModels || []).find((m) => m.id === modelId);
        const rpdLimit = (meta && meta.defaultRpd) || 20;

        const item = document.createElement('div');
        item.className = 'gpt-quota-item';

        const row = document.createElement('div');
        row.className = 'gpt-row-inline';
        const mSpan = document.createElement('span');
        mSpan.textContent =
          keyProvider === 'nvidia-nim'
            ? `${modelId}: ${stat.requestsToday} req (~40 RPM)`
            : keyProvider === OPENAI_COMPAT_PROVIDER_ID
              ? `${modelId}: ${stat.requestsToday} req (Custom)`
              : `${modelId}: ${stat.requestsToday}/${rpdLimit} req`;

        const badge = document.createElement('span');
        let fillTone = 'ok';
        let fillPct =
          keyProvider === 'nvidia-nim' || keyProvider === OPENAI_COMPAT_PROVIDER_ID
            ? Math.min(100, Math.round((stat.requestsToday / 200) * 100))
            : Math.min(100, Math.round((stat.requestsToday / rpdLimit) * 100));

        if (stat.invalid) {
          badge.className = 'gpt-badge err';
          badge.textContent = 'Invalid Key';
          fillTone = 'err';
          fillPct = 100;
        } else if (stat.rpdExhaustedDate === ptDate) {
          badge.className = 'gpt-badge err';
          badge.textContent = 'Daily Limit';
          fillTone = 'err';
          fillPct = 100;
        } else if (stat.rpmCooldownUntil > now) {
          const sec = Math.ceil((stat.rpmCooldownUntil - now) / 1000);
          badge.className = 'gpt-badge warn';
          badge.textContent = `Cooldown ${sec}s`;
          fillTone = 'warn';
        } else {
          badge.className = 'gpt-badge ok';
          badge.textContent = 'Ready';
          if (fillPct >= 75) fillTone = 'warn';
        }
        row.append(mSpan, badge);

        const bar = document.createElement('div');
        bar.className = 'gpt-quota-bar';
        const fill = document.createElement('div');
        fill.className = `gpt-quota-fill ${fillTone}`;
        fill.style.width = `${fillPct}%`;
        bar.appendChild(fill);

        item.append(row, bar);
        if (stat.lastError) {
          const errHint = document.createElement('div');
          errHint.className = 'gpt-error-hint';
          errHint.textContent = stat.lastError;
          item.appendChild(errHint);
        }
        card.appendChild(item);
      }
      uiQuotaList.appendChild(card);
    }
  };

  const renderModelChain = (cfg) => {
    uiModelChainList.textContent = '';

    cfg.customModelChain.forEach((modelId, idx) => {
      const row = document.createElement('div');
      row.className = 'gpt-model-row';

      const info = document.createElement('div');
      info.className = 'gpt-model-info';
      const stepNum = document.createElement('span');
      stepNum.className = 'gpt-step-num';
      stepNum.textContent = String(idx + 1);
      const lbl = document.createElement('span');
      lbl.className = 'gpt-model-id';
      lbl.textContent = modelId;
      info.append(stepNum, lbl);

      const btns = document.createElement('div');
      btns.style.display = 'flex';
      btns.style.gap = '4px';

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'gpt-icon-btn';
      up.setAttribute('aria-label', `Move ${modelId} up`);
      up.appendChild(createSvgIcon('arrowUp', 14));
      up.disabled = idx === 0;
      up.addEventListener('click', () => {
        const arr = [...cfg.customModelChain];
        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
        configStore.save({ customModelChain: arr, modelPreset: 'custom' });
        onRefreshState();
      });

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'gpt-icon-btn';
      down.setAttribute('aria-label', `Move ${modelId} down`);
      down.appendChild(createSvgIcon('arrowDown', 14));
      down.disabled = idx === cfg.customModelChain.length - 1;
      down.addEventListener('click', () => {
        const arr = [...cfg.customModelChain];
        [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
        configStore.save({ customModelChain: arr, modelPreset: 'custom' });
        onRefreshState();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'gpt-icon-btn danger';
      del.setAttribute('aria-label', `Remove ${modelId}`);
      del.appendChild(createSvgIcon('close', 14));
      del.disabled = cfg.customModelChain.length <= 1;
      del.addEventListener('click', () => {
        const arr = cfg.customModelChain.filter((_, i) => i !== idx);
        configStore.save({ customModelChain: arr, modelPreset: 'custom' });
        onRefreshState();
      });

      btns.append(up, down, del);
      row.append(info, btns);
      uiModelChainList.appendChild(row);
    });

    uiAddModelSelect.textContent = '';
    for (const m of cfg.knownModels || []) {
      const opt = document.createElement('option');
      opt.value = m.id;
      const prov = resolveModelProvider(m.id, cfg.knownModels || []);
      opt.textContent = String(m.name || m.id).replace(/\s*\((NIM|Custom)\)\s*$/i, '');
      opt.dataset.meta =
        prov === 'nvidia-nim'
          ? 'NIM · ~40 RPM'
          : prov === OPENAI_COMPAT_PROVIDER_ID
            ? 'Custom API'
            : `${m.defaultRpd || '?'}/d`;
      uiAddModelSelect.appendChild(opt);
    }
    addModelWrap.syncSelect();
  };

  const clearSensitiveFields = () => {
    if (!keysDirty) uiKeysTextarea.value = '';
    if (!oaiKeyDirty) oaiKeyInput.value = '';
  };

  const sync = (cfg) => {
    if (!keysDirty) uiKeysTextarea.value = formatApiKeysText(cfg.apiKeys);
    const oai = cfg.openaiCompat || {};
    oaiBaseInput.value = oai.baseUrl || '';
    oaiModelInput.value = oai.modelId || '';
    if (!oaiKeyDirty) oaiKeyInput.value = oai.apiKey || '';
    const normBase = normalizeOpenAiBaseUrl(oai.baseUrl || '');
    for (const chip of oaiPresetChips) {
      const preset = OPENAI_COMPAT_PRESETS.find((p) => p.id === chip.dataset.oaiPreset);
      chip.classList.toggle('active', Boolean(preset && normBase && preset.baseUrl === normBase));
    }
    rotateSw.chk.checked = cfg.modelRotation === 'alternate';
    renderQuotaCards(cfg);
    renderModelChain(cfg);
  };

  return { el: panel, sync, clearSensitiveFields };
}
