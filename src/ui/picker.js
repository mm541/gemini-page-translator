import { createSvgIcon } from './icons.js';

const activeByRoot = new WeakMap();

export function closeGlassPicker(root) {
  if (!root) return false;
  const state = activeByRoot.get(root);
  if (!state) return false;

  activeByRoot.delete(root);
  document.removeEventListener('keydown', state.onKeyDown, true);
  window.removeEventListener('resize', state.onResize);

  if (state.triggerEl) {
    state.triggerEl.classList.remove('open');
    state.triggerEl.setAttribute('aria-expanded', 'false');
  }
  if (state.backdrop) {
    state.backdrop.classList.remove('open');
    if (state.backdrop.parentNode) {
      state.backdrop.parentNode.removeChild(state.backdrop);
    }
  }
  return true;
}

export function openGlassPicker({ selectEl, triggerEl, title = 'Select', onSelect }) {
  if (!selectEl || !triggerEl) return;

  const rawRoot = typeof selectEl.getRootNode === 'function' ? selectEl.getRootNode() : null;
  const hostContainer =
    rawRoot && typeof rawRoot.appendChild === 'function' && rawRoot !== document
      ? rawRoot
      : document.body;
  const rootKey = rawRoot || document;

  const existing = activeByRoot.get(rootKey);
  if (existing && existing.triggerEl === triggerEl) {
    closeGlassPicker(rootKey);
    return;
  }
  closeGlassPicker(rootKey);

  const backdrop = document.createElement('div');
  backdrop.className = 'gpt-picker-backdrop open';

  const menu = document.createElement('div');
  menu.className = 'gpt-picker-menu';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', title);

  const grabber = document.createElement('div');
  grabber.className = 'gpt-picker-grabber';
  grabber.setAttribute('aria-hidden', 'true');

  const head = document.createElement('div');
  head.className = 'gpt-picker-head';
  const headTitle = document.createElement('div');
  headTitle.className = 'gpt-picker-title';
  headTitle.textContent = title;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'gpt-picker-close';
  closeBtn.setAttribute('aria-label', 'Close menu');
  closeBtn.appendChild(createSvgIcon('close', 14));
  closeBtn.addEventListener('click', () => closeGlassPicker(rootKey));
  head.append(headTitle, closeBtn);

  const listEl = document.createElement('div');
  listEl.className = 'gpt-picker-list';

  const optionBtns = [];
  let selectedBtn = null;
  const currentVal = selectEl.value;

  const addOptionBtn = (opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gpt-picker-option';
    btn.setAttribute('role', 'option');
    btn.dataset.value = opt.value;
    if (opt.disabled) btn.disabled = true;

    const isSelected = opt.value === currentVal;
    btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    if (isSelected) {
      btn.classList.add('selected', 'focused');
      selectedBtn = btn;
    }

    const lbl = document.createElement('span');
    lbl.className = 'gpt-picker-opt-label';
    lbl.textContent = opt.textContent || opt.label || opt.value;

    const chk = document.createElement('span');
    chk.className = 'gpt-picker-opt-check';
    chk.setAttribute('aria-hidden', 'true');
    chk.appendChild(createSvgIcon('check', 15));

    btn.append(lbl, chk);
    btn.addEventListener('click', () => {
      selectEl.value = opt.value;
      closeGlassPicker(rootKey);
      if (typeof onSelect === 'function') {
        onSelect(opt.value);
      }
    });

    optionBtns.push(btn);
    listEl.appendChild(btn);
  };

  for (const child of Array.from(selectEl.children || [])) {
    const tag = (child.tagName || '').toUpperCase();
    if (tag === 'OPTGROUP') {
      const grpLabel = document.createElement('div');
      grpLabel.className = 'gpt-picker-group-label';
      grpLabel.textContent = child.label || '';
      listEl.appendChild(grpLabel);
      for (const opt of Array.from(child.children || [])) {
        if ((opt.tagName || '').toUpperCase() === 'OPTION') {
          addOptionBtn(opt);
        }
      }
    } else if (tag === 'OPTION') {
      addOptionBtn(child);
    }
  }

  menu.append(grabber, head, listEl);
  backdrop.appendChild(menu);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      closeGlassPicker(rootKey);
    }
  });

  const positionMenu = () => {
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    if (vw <= 640) {
      menu.style.left = '';
      menu.style.top = '';
      menu.style.bottom = '';
      menu.style.width = '';
      menu.style.maxHeight = '';
      return;
    }

    const rect =
      typeof triggerEl.getBoundingClientRect === 'function'
        ? triggerEl.getBoundingClientRect()
        : { left: vw / 2 - 120, right: vw / 2 + 120, top: 180, bottom: 216, width: 240 };

    const menuWidth = Math.min(Math.max(rect.width || 220, 240), vw - 24);
    let left =
      rect.left + rect.width / 2 > vw / 2 ? rect.right - menuWidth : rect.left;
    left = Math.max(12, Math.min(vw - menuWidth - 12, left));

    const spaceBelow = Math.max(120, vh - rect.bottom - 14);
    const spaceAbove = Math.max(120, rect.top - 14);

    menu.style.width = `${Math.round(menuWidth)}px`;
    menu.style.left = `${Math.round(left)}px`;

    if (spaceBelow < 210 && spaceAbove > spaceBelow) {
      menu.style.top = 'auto';
      menu.style.bottom = `${Math.round(vh - rect.top + 6)}px`;
      menu.style.maxHeight = `${Math.min(320, Math.round(spaceAbove))}px`;
    } else {
      menu.style.bottom = 'auto';
      menu.style.top = `${Math.round(rect.bottom + 6)}px`;
      menu.style.maxHeight = `${Math.min(320, Math.round(spaceBelow))}px`;
    }
  };

  let focusedIndex = selectedBtn ? optionBtns.indexOf(selectedBtn) : 0;
  const setFocused = (nextIdx) => {
    if (optionBtns.length === 0) return;
    const len = optionBtns.length;
    focusedIndex = ((nextIdx % len) + len) % len;
    for (let i = 0; i < len; i++) {
      optionBtns[i].classList.toggle('focused', i === focusedIndex);
    }
    const targetBtn = optionBtns[focusedIndex];
    if (targetBtn && typeof targetBtn.scrollIntoView === 'function') {
      targetBtn.scrollIntoView({ block: 'nearest' });
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeGlassPicker(rootKey);
      if (typeof triggerEl.focus === 'function') triggerEl.focus();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocused(focusedIndex + 1);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocused(focusedIndex - 1);
      return;
    }
    if (e.key === 'Enter' && optionBtns[focusedIndex]) {
      e.preventDefault();
      optionBtns[focusedIndex].click();
    }
  };

  const onResize = () => positionMenu();

  if (hostContainer) {
    hostContainer.appendChild(backdrop);
  }
  positionMenu();
  triggerEl.classList.add('open');
  triggerEl.setAttribute('aria-expanded', 'true');

  if (selectedBtn && typeof selectedBtn.scrollIntoView === 'function') {
    selectedBtn.scrollIntoView({ block: 'nearest' });
  }

  document.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('resize', onResize, { passive: true });
  activeByRoot.set(rootKey, { backdrop, triggerEl, onKeyDown, onResize });
}
