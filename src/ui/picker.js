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

  const buildOptionBtn = (opt) => {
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

    const right = document.createElement('span');
    right.className = 'gpt-picker-opt-right';

    const metaText = opt.dataset ? opt.dataset.meta : '';
    if (metaText) {
      const meta = document.createElement('span');
      meta.className = 'gpt-picker-opt-meta';
      meta.textContent = metaText;
      right.appendChild(meta);
    }

    const chk = document.createElement('span');
    chk.className = 'gpt-picker-opt-check';
    chk.setAttribute('aria-hidden', 'true');
    chk.appendChild(createSvgIcon('check', 12));
    right.appendChild(chk);

    btn.append(lbl, right);
    btn.addEventListener('click', () => {
      selectEl.value = opt.value;
      closeGlassPicker(rootKey);
      if (typeof onSelect === 'function') {
        onSelect(opt.value);
      }
    });

    optionBtns.push(btn);
    return btn;
  };

  let looseCard = null;
  const flushLooseOption = (opt) => {
    if (!looseCard) {
      looseCard = document.createElement('div');
      looseCard.className = 'gpt-picker-group-card';
      listEl.appendChild(looseCard);
    }
    looseCard.appendChild(buildOptionBtn(opt));
  };

  for (const child of Array.from(selectEl.children || [])) {
    const tag = (child.tagName || '').toUpperCase();
    if (tag === 'OPTGROUP') {
      looseCard = null;
      const groupWrap = document.createElement('div');
      groupWrap.className = 'gpt-picker-group';
      if (child.label) {
        const grpLabel = document.createElement('div');
        grpLabel.className = 'gpt-picker-group-label';
        grpLabel.textContent = child.label;
        groupWrap.appendChild(grpLabel);
      }
      const groupCard = document.createElement('div');
      groupCard.className = 'gpt-picker-group-card';
      for (const opt of Array.from(child.children || [])) {
        if ((opt.tagName || '').toUpperCase() === 'OPTION') {
          groupCard.appendChild(buildOptionBtn(opt));
        }
      }
      groupWrap.appendChild(groupCard);
      listEl.appendChild(groupWrap);
    } else if (tag === 'OPTION') {
      flushLooseOption(child);
    }
  }

  menu.append(grabber, head, listEl);
  backdrop.appendChild(menu);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      closeGlassPicker(rootKey);
    }
  });

  // Mobile swipe-down dismiss on grabber or sheet header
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
      menu.style.transform = '';
      return;
    }
    if (dy > 6 && !menu.classList.contains('dragging')) {
      menu.classList.add('dragging');
    }
    sheetDeltaY = dy;
    menu.style.transform = `translateY(${dy}px)`;
  };
  const onEndDrag = (e) => {
    if (!sheetDragging || e.pointerId !== sheetPointerId) return;
    sheetDragging = false;
    sheetPointerId = null;
    menu.classList.remove('dragging');
    menu.style.transform = '';
    if (sheetDeltaY >= 64) {
      closeGlassPicker(rootKey);
    }
    sheetDeltaY = 0;
  };
  for (const handle of [grabber, head]) {
    handle.addEventListener('pointerdown', onStartDrag);
  }
  menu.addEventListener('pointermove', onMoveDrag);
  menu.addEventListener('pointerup', onEndDrag);
  menu.addEventListener('pointercancel', onEndDrag);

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
        : { left: vw / 2 - 140, right: vw / 2 + 140, top: 180, bottom: 216, width: 280 };

    const menuWidth = Math.min(Math.max(rect.width || 240, 284), Math.min(350, vw - 24));
    let left =
      rect.left + rect.width / 2 > vw / 2 ? rect.right - menuWidth : rect.left;
    left = Math.max(12, Math.min(vw - menuWidth - 12, left));

    const spaceBelow = Math.max(140, vh - rect.bottom - 14);
    const spaceAbove = Math.max(140, rect.top - 14);

    menu.style.width = `${Math.round(menuWidth)}px`;
    menu.style.left = `${Math.round(left)}px`;

    if (spaceBelow < 220 && spaceAbove > spaceBelow) {
      menu.style.top = 'auto';
      menu.style.bottom = `${Math.round(vh - rect.top + 6)}px`;
      menu.style.maxHeight = `${Math.min(360, Math.round(spaceAbove))}px`;
    } else {
      menu.style.bottom = 'auto';
      menu.style.top = `${Math.round(rect.bottom + 6)}px`;
      menu.style.maxHeight = `${Math.min(360, Math.round(spaceBelow))}px`;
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
