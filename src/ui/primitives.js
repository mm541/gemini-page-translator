import { createSvgIcon } from './icons.js';
import { openGlassPicker } from './picker.js';

export function wrapSelect(selectEl, { title = 'Select' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'gpt-select-wrap';

  selectEl.classList.add('gpt-select-native');
  selectEl.tabIndex = -1;
  selectEl.setAttribute('aria-hidden', 'true');

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'gpt-select-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const labelHint = selectEl.getAttribute('aria-label') || title;
  if (labelHint) {
    trigger.setAttribute('aria-label', labelHint);
  }

  const valSpan = document.createElement('span');
  valSpan.className = 'gpt-select-value';

  const chev = document.createElement('span');
  chev.className = 'gpt-select-chevron';
  chev.setAttribute('aria-hidden', 'true');
  chev.appendChild(createSvgIcon('chevronsUpDown', 13));

  trigger.append(valSpan, chev);

  const syncSelect = () => {
    const opts = Array.from(selectEl.querySelectorAll('option'));
    const match =
      (selectEl.selectedOptions && selectEl.selectedOptions[0]) ||
      opts.find((o) => o.value === selectEl.value) ||
      opts[0];
    valSpan.textContent = match ? match.textContent || match.label || match.value : '';
  };

  selectEl.addEventListener('change', syncSelect);

  trigger.addEventListener('click', () => {
    syncSelect();
    openGlassPicker({
      selectEl,
      triggerEl: trigger,
      title: labelHint || title,
      onSelect: () => {
        syncSelect();
        const EvCtor =
          (selectEl.ownerDocument &&
            selectEl.ownerDocument.defaultView &&
            selectEl.ownerDocument.defaultView.Event) ||
          Event;
        selectEl.dispatchEvent(new EvCtor('change', { bubbles: true }));
      },
    });
  });

  syncSelect();
  wrap.append(selectEl, trigger);
  wrap.syncSelect = syncSelect;
  wrap.trigger = trigger;
  return wrap;
}

export function createSwitch(labelText, onChange, { grouped = false } = {}) {
  const lbl = document.createElement('label');
  lbl.className = grouped ? 'gpt-switch grouped' : 'gpt-switch';

  const span = document.createElement('span');
  span.className = 'gpt-switch-text';
  span.textContent = labelText;

  const chk = document.createElement('input');
  chk.type = 'checkbox';
  chk.className = 'gpt-switch-input';
  chk.addEventListener('change', () => onChange(chk.checked));

  const track = document.createElement('span');
  track.className = 'gpt-toggle-track';
  track.setAttribute('aria-hidden', 'true');

  const thumb = document.createElement('span');
  thumb.className = 'gpt-toggle-thumb';
  track.appendChild(thumb);

  lbl.append(span, chk, track);
  return { lbl, chk };
}

export function createSegmentedControl(items, onSelect) {
  const el = document.createElement('div');
  el.className = 'gpt-seg';
  el.style.setProperty('--seg-count', String(Math.max(1, items.length)));
  el.style.setProperty('--seg-index', '0');

  const indicator = document.createElement('div');
  indicator.className = 'gpt-seg-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  el.appendChild(indicator);

  const buttons = {};
  const keys = items.map(([val]) => val);

  const setActive = (activeVal) => {
    const idx = Math.max(0, keys.indexOf(activeVal));
    el.style.setProperty('--seg-index', String(idx));
    for (const [val, btn] of Object.entries(buttons)) {
      btn.classList.toggle('active', val === activeVal);
    }
  };

  for (const [val, label] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gpt-seg-btn';
    b.textContent = label;
    b.addEventListener('click', () => {
      setActive(val);
      onSelect(val);
    });
    buttons[val] = b;
    el.appendChild(b);
  }

  return { el, indicator, buttons, setActive };
}

export function createGlassGroup(titleText, children = [], { flush = false, icon = null } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'gpt-group';

  if (titleText) {
    const title = document.createElement('div');
    title.className = 'gpt-group-title';
    if (icon) {
      title.appendChild(createSvgIcon(icon, 13));
    }
    title.appendChild(document.createTextNode(titleText));
    wrap.appendChild(title);
  }

  const card = document.createElement('div');
  card.className = flush ? 'gpt-group-card flush' : 'gpt-group-card';
  for (const child of children) {
    if (child) card.appendChild(child);
  }
  wrap.appendChild(card);

  return { wrap, card };
}
