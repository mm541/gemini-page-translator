import { DEFAULT_KNOWN_MODELS } from '../../core/constants.js';
import { DEFAULT_PROVIDER_ID, resolveModelProvider } from '../../providers/index.js';
import { maskKey, parseApiKeys, formatApiKeysText } from '../../core/utils.js';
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
    'One key per line: "Label: AIza..." (Gemini) or "Label: nvapi-..." (NVIDIA NIM). Providers are auto-detected.';

  const uiKeysTextarea = document.createElement('textarea');
  uiKeysTextarea.className = 'gpt-textarea';
  uiKeysTextarea.placeholder = 'Gemini1: AIzaSy...\nNvidia1: nvapi-...';

  const keyBtns = document.createElement('div');
  keyBtns.className = 'gpt-btn-row';
  const saveKeysBtn = document.createElement('button');
  saveKeysBtn.type = 'button';
  saveKeysBtn.className = 'gpt-btn primary';
  saveKeysBtn.textContent = 'Save Keys';
  saveKeysBtn.addEventListener('click', () => {
    const parsed = parseApiKeys(uiKeysTextarea.value);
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
    'API Key Vault (Gemini & NVIDIA NIM)',
    [summaryBar, keyHint, uiKeysTextarea, keyBtns],
    { icon: 'key' }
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
    const keys = configStore.get().apiKeys;
    if (!keys.length) {
      onToast('Save an API key first.', 'warn');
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
      let totalFound = 0;
      for (const [providerId, apiKey] of firstKeyByProvider.entries()) {
        const models = await client.fetchAvailableModels(apiKey, providerId);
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

  panel.append(vaultGroup.wrap, quotaGroup, chainSection);

  const renderQuotaCards = (cfg) => {
    const ptDate = quotaStore.ensureToday();
    const chain = configStore.getActiveModelChain();
    const now = Date.now();
    uiQuotaList.textContent = '';

    const tiers = configStore.getActiveModelTiers();
    const primaryTier = tiers[0];
    const primaryModels = (primaryTier && primaryTier.models) || [];
    const isNimPrimary =
      primaryModels.length > 0 &&
      primaryModels.every((id) => resolveModelProvider(id, cfg.knownModels) === 'nvidia-nim');
    const matchingPrimaryKeys = cfg.apiKeys.filter((k) =>
      primaryModels.some((id) => resolveModelProvider(id, cfg.knownModels) === (k.provider || DEFAULT_PROVIDER_ID))
    );

    if (isNimPrimary) {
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

    if (cfg.apiKeys.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'gpt-card';
      const emptyHint = document.createElement('div');
      emptyHint.className = 'gpt-hint';
      emptyHint.textContent = 'No API keys saved yet. Paste a Gemini or NVIDIA NIM key above.';
      empty.appendChild(emptyHint);
      uiQuotaList.appendChild(empty);
      return;
    }

    for (const k of cfg.apiKeys) {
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
      provBadge.textContent = keyProvider === 'nvidia-nim' ? 'NIM' : 'Gemini';
      nameWrap.append(name, provBadge);
      const keyPill = document.createElement('span');
      keyPill.className = 'gpt-key-pill';
      keyPill.textContent = maskKey(k.key);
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
            : `${modelId}: ${stat.requestsToday}/${rpdLimit} req`;

        const badge = document.createElement('span');
        let fillTone = 'ok';
        let fillPct =
          keyProvider === 'nvidia-nim'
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
      const isNim = resolveModelProvider(m.id, cfg.knownModels || []) === 'nvidia-nim';
      opt.textContent = String(m.name || m.id).replace(/\s*\(NIM\)\s*$/i, '');
      opt.dataset.meta = isNim ? 'NIM · ~40 RPM' : `${m.defaultRpd || '?'}/d`;
      uiAddModelSelect.appendChild(opt);
    }
    addModelWrap.syncSelect();
  };

  const sync = (cfg) => {
    uiKeysTextarea.value = formatApiKeysText(cfg.apiKeys);
    rotateSw.chk.checked = cfg.modelRotation === 'alternate';
    renderQuotaCards(cfg);
    renderModelChain(cfg);
  };

  return { el: panel, sync };
}
