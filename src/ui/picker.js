import { createSvgIcon } from './icons.js';

const activeByRoot = new WeakMap();

export function closeGlassPicker(root, opts = {}) {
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
    if (opts.fromDrag && state.menu) {
      state.menu.classList.add('drag-closing');
      state.menu.style.transition = 'transform 0.2s cubic-bezier(0.4, 0, 1, 1), opacity 0.2s ease';
      state.menu.style.transform = 'translateY(100%)';
      state.menu.style.opacity = '0';
    }
    state.backdrop.classList.remove('open');
    state.backdrop.classList.add('closing');
    state.backdrop.style.pointerEvents = 'none';
    const node = state.backdrop;
    setTimeout(() => {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
    }, 210);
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
  if (hostContainer && typeof hostContainer.querySelectorAll === 'function') {
    for (const stale of hostContainer.querySelectorAll('.gpt-picker-backdrop.closing')) {
      if (stale.parentNode) stale.parentNode.removeChild(stale);
    }
  }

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

  const groupEntries = [];
  let looseCard = null;
  const flushLooseOption = (opt) => {
    if (!looseCard) {
      looseCard = document.createElement('div');
      looseCard.className = 'gpt-picker-group-card';
      listEl.appendChild(looseCard);
      groupEntries.push({ wrap: looseCard, options: [] });
    }
    const btn = buildOptionBtn(opt);
    looseCard.appendChild(btn);
    groupEntries[groupEntries.length - 1].options.push(btn);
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
      const grpBtns = [];
      for (const opt of Array.from(child.children || [])) {
        if ((opt.tagName || '').toUpperCase() === 'OPTION') {
          const btn = buildOptionBtn(opt);
          groupCard.appendChild(btn);
          grpBtns.push(btn);
        }
      }
      groupWrap.appendChild(groupCard);
      listEl.appendChild(groupWrap);
      groupEntries.push({ wrap: groupWrap, options: grpBtns });
    } else if (tag === 'OPTION') {
      flushLooseOption(child);
    }
  }

  let searchInput = null;
  let searchWrap = null;
  const emptyEl = document.createElement('div');
  emptyEl.className = 'gpt-picker-empty';
  emptyEl.textContent = 'No matching options';
  emptyEl.hidden = true;
  listEl.appendChild(emptyEl);

  if (optionBtns.length >= 10) {
    searchWrap = document.createElement('div');
    searchWrap.className = 'gpt-picker-search-wrap';
    searchWrap.appendChild(createSvgIcon('search', 14));
    searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'gpt-picker-search';
    searchInput.placeholder = 'Filter...';
    searchInput.setAttribute('aria-label', 'Filter options');
    searchWrap.appendChild(searchInput);
  }

  menu.append(grabber, head);
  if (searchWrap) {
    menu.appendChild(searchWrap);
  }
  menu.appendChild(listEl);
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
    if (sheetDeltaY >= 64) {
      closeGlassPicker(rootKey, { fromDrag: true });
    } else if (sheetDeltaY > 0) {
      menu.style.transition = 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)';
      menu.style.transform = '';
      setTimeout(() => {
        if (!menu.classList.contains('dragging') && !menu.classList.contains('drag-closing')) {
          menu.style.transition = '';
        }
      }, 210);
    } else {
      menu.style.transform = '';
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
      menu.classList.remove('flip-up');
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
    const flippedUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    menu.classList.toggle('flip-up', flippedUp);

    menu.style.width = `${Math.round(menuWidth)}px`;
    menu.style.left = `${Math.round(left)}px`;

    if (flippedUp) {
      menu.style.top = 'auto';
      menu.style.bottom = `${Math.round(vh - rect.top + 6)}px`;
      menu.style.maxHeight = `${Math.min(360, Math.round(spaceAbove))}px`;
    } else {
      menu.style.bottom = 'auto';
      menu.style.top = `${Math.round(rect.bottom + 6)}px`;
      menu.style.maxHeight = `${Math.min(360, Math.round(spaceBelow))}px`;
    }
  };

  const getVisibleOptions = () => optionBtns.filter((b) => !b.hidden && !b.disabled);

  let focusedBtn = selectedBtn && !selectedBtn.hidden ? selectedBtn : getVisibleOptions()[0] || null;
  const setFocusedByOffset = (delta) => {
    const visible = getVisibleOptions();
    if (visible.length === 0) return;
    const curIdx = focusedBtn ? visible.indexOf(focusedBtn) : 0;
    const nextIdx = curIdx === -1 ? 0 : (((curIdx + delta) % visible.length) + visible.length) % visible.length;
    focusedBtn = visible[nextIdx];
    for (const btn of optionBtns) {
      btn.classList.toggle('focused', btn === focusedBtn);
    }
    if (focusedBtn && typeof focusedBtn.scrollIntoView === 'function') {
      focusedBtn.scrollIntoView({ block: 'nearest' });
    }
  };

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      let visibleCount = 0;
      for (const entry of groupEntries) {
        let groupVisible = 0;
        for (const btn of entry.options) {
          const hay = `${btn.textContent || ''} ${btn.dataset.value || ''}`.toLowerCase();
          const match = !q || hay.includes(q);
          btn.hidden = !match;
          if (match) {
            groupVisible += 1;
            visibleCount += 1;
          }
        }
        entry.wrap.hidden = groupVisible === 0;
      }
      emptyEl.hidden = visibleCount > 0;
      const visible = getVisibleOptions();
      focusedBtn = visible[0] || null;
      for (const btn of optionBtns) {
        btn.classList.toggle('focused', btn === focusedBtn);
      }
    });
  }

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
      setFocusedByOffset(1);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedByOffset(-1);
      return;
    }
    if (e.key === 'Enter' && focusedBtn && !focusedBtn.hidden && !focusedBtn.disabled) {
      e.preventDefault();
      focusedBtn.click();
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
  if (searchInput && (window.innerWidth || 1024) > 640 && typeof searchInput.focus === 'function') {
    searchInput.focus({ preventScroll: true });
  }

  document.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('resize', onResize, { passive: true });
  activeByRoot.set(rootKey, { backdrop, menu, triggerEl, onKeyDown, onResize });
}
