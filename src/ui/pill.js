import { createSvgIcon } from './icons.js';

export class PillController {
  constructor(configStore, { onToggleTranslate, onOpenDrawer }) {
    this.configStore = configStore;
    this.onToggleTranslate = onToggleTranslate;
    this.onOpenDrawer = onOpenDrawer;

    this.el = null;
    this.actionBtn = null;
    this.gearBtn = null;
    this.dot = null;
    this.glyph = null;
    this.label = null;
    this.progressBar = null;
    this.progressFill = null;

    this.isExpanded = false;
    this.autoDockTimer = null;
    this.scrollFadeTimer = null;
  }

  mount(shadow) {
    this.el = document.createElement('div');
    this.el.className = 'gpt-pill docked side-right';

    this.actionBtn = document.createElement('button');
    this.actionBtn.type = 'button';
    this.actionBtn.className = 'gpt-pill-btn';

    this.dot = document.createElement('span');
    this.dot.className = 'gpt-dot';

    this.glyph = document.createElement('span');
    this.glyph.className = 'gpt-pill-glyph';
    this.glyph.appendChild(createSvgIcon('translate', 14));

    this.label = document.createElement('span');
    this.label.className = 'gpt-pill-label';
    this.label.textContent = 'Translate';

    this.actionBtn.append(this.dot, this.glyph, this.label);

    this.gearBtn = document.createElement('button');
    this.gearBtn.type = 'button';
    this.gearBtn.className = 'gpt-pill-gear';
    this.gearBtn.setAttribute('aria-label', 'Translator Settings');
    this.gearBtn.appendChild(createSvgIcon('settings', 15));

    this.progressBar = document.createElement('div');
    this.progressBar.className = 'gpt-pill-progress';
    this.progressFill = document.createElement('div');
    this.progressFill.className = 'gpt-pill-progress-fill';
    this.progressBar.appendChild(this.progressFill);

    this.el.append(this.actionBtn, this.gearBtn, this.progressBar);
    shadow.appendChild(this.el);

    this._bindInteractions();
    this.position();
    this.syncVisibility();
  }

  _scheduleAutoDock(delayMs = 4500) {
    if (this.autoDockTimer) {
      clearTimeout(this.autoDockTimer);
      this.autoDockTimer = null;
    }
    if (delayMs > 0) {
      this.autoDockTimer = setTimeout(() => {
        this.autoDockTimer = null;
        this.dock();
      }, delayMs);
    }
  }

  expand(autoDockMs = 4500) {
    if (!this.el) return;
    this.isExpanded = true;
    this.el.classList.remove('docked', 'scrolling');
    this.el.classList.add('expanded');
    this.position();
    this._scheduleAutoDock(autoDockMs);
  }

  dock() {
    if (this.autoDockTimer) {
      clearTimeout(this.autoDockTimer);
      this.autoDockTimer = null;
    }
    this.isExpanded = false;
    if (!this.el) return;
    this.el.classList.remove('expanded');
    this.el.classList.add('docked');
    this.position();
  }

  position() {
    if (!this.el) return;
    const cfg = this.configStore.get();
    const vv = window.visualViewport;
    const vh = (vv && vv.height) || window.innerHeight || 800;
    const offsetTop = vv && Number.isFinite(vv.offsetTop) ? vv.offsetTop : 0;
    const maxTop = offsetTop + Math.max(16, vh - 76);
    const minTop = offsetTop + 16;
    const topPx = Math.max(minTop, Math.min(maxTop, offsetTop + Math.round((cfg.pillTopPct / 100) * vh)));
    const offset = this.isExpanded ? '10px' : '0px';
    this.el.style.top = `${topPx}px`;
    if (cfg.pillSide === 'left') {
      this.el.classList.add('side-left');
      this.el.classList.remove('side-right');
      this.el.style.left = offset;
      this.el.style.right = 'auto';
    } else {
      this.el.classList.add('side-right');
      this.el.classList.remove('side-left');
      this.el.style.right = offset;
      this.el.style.left = 'auto';
    }
  }

  syncVisibility() {
    if (!this.el) return;
    const host = location.hostname;
    const hidden = this.configStore.get().hiddenPillHosts.includes(host);
    this.el.classList.toggle('hidden', hidden);
  }

  updateProgress(progress) {
    if (!this.el) return;
    const { completed, total, state } = progress;
    this.dot.className = `gpt-dot ${state}`;
    this.el.classList.toggle('translating', state === 'translating');
    this.el.classList.toggle('active', state === 'translating' || state === 'translated');

    if (state === 'translating') {
      this.label.textContent = total > 0 ? `Translating ${completed}/${total}` : 'Scanning...';
      if (this.progressFill) {
        if (total > 0) {
          this.progressFill.classList.remove('indeterminate');
          const pct = Math.max(8, Math.min(100, Math.round((completed / total) * 100)));
          this.progressFill.style.width = `${pct}%`;
          this.progressFill.style.setProperty('--gpt-progress', `${pct}%`);
        } else {
          this.progressFill.classList.add('indeterminate');
          this.progressFill.style.width = '42%';
          this.progressFill.style.setProperty('--gpt-progress', '42%');
        }
      }
      return;
    }

    if (this.progressFill) {
      this.progressFill.classList.remove('indeterminate');
      this.progressFill.style.width = '0%';
      this.progressFill.style.setProperty('--gpt-progress', '0%');
    }
    if (state === 'translated') this.label.textContent = 'Original';
    else if (state === 'original') this.label.textContent = 'Translated';
    else this.label.textContent = 'Translate';
  }

  _bindInteractions() {
    let dragging = false;
    let moved = false;
    let activePointerId = null;
    let suppressClickUntil = 0;
    let lastInsidePointerDown = 0;
    let startX = 0;
    let startY = 0;
    let startTopPx = 0;

    this.el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      lastInsidePointerDown = Date.now();
      dragging = true;
      moved = false;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      startTopPx = this.el.getBoundingClientRect().top;
    });

    this.el.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved) {
        const dragThreshold = e.pointerType === 'touch' ? 12 : 8;
        if (Math.hypot(dx, dy) < dragThreshold) return;
        moved = true;
        if (this.autoDockTimer) {
          clearTimeout(this.autoDockTimer);
          this.autoDockTimer = null;
        }
        try {
          if (typeof this.el.setPointerCapture === 'function') {
            this.el.setPointerCapture(e.pointerId);
          }
        } catch (_) {
          // Ignore
        }
      }

      const vv = window.visualViewport;
      const vh = (vv && vv.height) || window.innerHeight || 800;
      const offsetTop = vv && Number.isFinite(vv.offsetTop) ? vv.offsetTop : 0;
      const nextTop = Math.max(offsetTop + 16, Math.min(offsetTop + Math.max(16, vh - 76), startTopPx + dy));
      const offset = this.isExpanded ? '10px' : '0px';
      this.el.style.top = `${nextTop}px`;
      if (e.clientX < window.innerWidth / 2) {
        this.el.classList.add('side-left');
        this.el.classList.remove('side-right');
        this.el.style.left = offset;
        this.el.style.right = 'auto';
      } else {
        this.el.classList.add('side-right');
        this.el.classList.remove('side-left');
        this.el.style.right = offset;
        this.el.style.left = 'auto';
      }
    });

    const finishDrag = (e) => {
      lastInsidePointerDown = 0;
      if (!dragging || e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      try {
        if (
          typeof this.el.hasPointerCapture === 'function' &&
          this.el.hasPointerCapture(e.pointerId)
        ) {
          this.el.releasePointerCapture(e.pointerId);
        }
      } catch (_) {
        // Ignore
      }

      if (moved) {
        moved = false;
        suppressClickUntil = Date.now() + 350;
        const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight || 800;
        const rect = this.el.getBoundingClientRect();
        const side = rect.left + rect.width / 2 < window.innerWidth / 2 ? 'left' : 'right';
        const topPct = Math.round((rect.top / vh) * 100);
        this.configStore.save({ pillSide: side, pillTopPct: topPct });
        this.position();
        if (this.isExpanded) {
          this._scheduleAutoDock(4500);
        }
      }
    };

    this.el.addEventListener('pointerup', finishDrag);
    this.el.addEventListener('pointercancel', finishDrag);

    this.el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') {
        this.expand(0);
      }
    });
    this.el.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && this.isExpanded) {
        this._scheduleAutoDock(650);
      }
    });

    this.actionBtn.addEventListener('click', (e) => {
      lastInsidePointerDown = 0;
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        return;
      }
      if (!this.isExpanded) {
        this.expand(4500);
        return;
      }
      this.onToggleTranslate();
      this._scheduleAutoDock(3500);
    });

    this.gearBtn.addEventListener('click', (e) => {
      lastInsidePointerDown = 0;
      e.stopPropagation();
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        return;
      }
      this.dock();
      this.onOpenDrawer();
    });

    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.isExpanded) return;
        if (Date.now() - lastInsidePointerDown < 150) return;
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        const hostEl = this.el.getRootNode && this.el.getRootNode().host;
        if (!path.includes(this.el) && (!hostEl || e.target !== hostEl)) {
          this.dock();
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'scroll',
      () => {
        if (!this.el || this.isExpanded) return;
        this.el.classList.add('scrolling');
        if (this.scrollFadeTimer) clearTimeout(this.scrollFadeTimer);
        this.scrollFadeTimer = setTimeout(() => {
          this.scrollFadeTimer = null;
          if (this.el) this.el.classList.remove('scrolling');
        }, 650);
      },
      { passive: true }
    );
  }
}
