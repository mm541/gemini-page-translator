export const DRAWER_CSS = `
  /* Backdrop & Solid-Satin Obsidian Drawer / Sheet */
  .gpt-backdrop {
    position: fixed;
    inset: 0;
    height: 100vh;
    height: 100dvh;
    z-index: 2;
    background: var(--lg-backdrop);
    pointer-events: none;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .gpt-backdrop.open {
    display: flex;
    pointer-events: auto;
    animation: gpt-fade-in 0.2s ease both;
  }
  .gpt-backdrop.closing {
    display: flex;
    pointer-events: none;
    animation: gpt-fade-out 0.2s ease both;
  }

  .gpt-drawer {
    position: relative;
    width: 100%;
    max-width: 460px;
    max-height: 86vh;
    max-height: min(86dvh, calc(var(--gpt-vvh, 100vh) - 24px));
    background: var(--lg-top-sheen), var(--lg-surface);
    border: none;
    border-radius: 26px;
    box-shadow: var(--lg-shadow-drawer);
    color: var(--lg-text);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-size: 14px;
  }
  .gpt-drawer::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    background: var(--lg-rim-grad);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    pointer-events: none;
    z-index: 5;
  }
  .gpt-backdrop.open .gpt-drawer {
    animation: gpt-drawer-in 0.24s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }
  .gpt-backdrop.closing .gpt-drawer {
    animation: gpt-drawer-out 0.2s cubic-bezier(0.4, 0, 1, 1) both;
  }
  .gpt-backdrop.closing .gpt-drawer.drag-closing {
    animation: none;
  }
  .gpt-drawer.dragging {
    transition: none;
    animation: none !important;
  }

  .gpt-grabber-wrap {
    position: relative;
    z-index: 1;
    display: none;
    justify-content: center;
    padding: 10px 0 2px;
    flex-shrink: 0;
    touch-action: none;
    cursor: grab;
  }
  .gpt-grabber {
    width: 36px;
    height: 4px;
    border-radius: 999px;
    background: var(--lg-muted);
    opacity: 0.38;
  }

  @media (max-width: 640px) {
    .gpt-backdrop {
      align-items: flex-end;
      padding: 0;
    }
    .gpt-drawer {
      max-width: 100%;
      max-height: 88vh;
      max-height: min(88dvh, calc(var(--gpt-vvh, 100vh) - 16px));
      border-radius: 28px 28px 0 0;
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }
    .gpt-backdrop.open .gpt-drawer {
      animation: gpt-sheet-in 0.26s cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }
    .gpt-backdrop.closing .gpt-drawer {
      animation: gpt-sheet-out 0.2s cubic-bezier(0.4, 0, 1, 1) both;
    }
    .gpt-backdrop.closing .gpt-drawer.drag-closing {
      animation: none;
    }
    .gpt-drawer::before {
      padding: 1px 1px 0 1px;
    }
    .gpt-grabber-wrap {
      display: flex;
    }
  }

  /* Header & Brand Emblem */
  .gpt-header {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px 10px;
  }
  @media (max-width: 640px) {
    .gpt-header {
      padding-top: 6px;
    }
  }
  .gpt-title-group {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .gpt-brand-badge {
    width: 34px;
    height: 34px;
    border-radius: 11px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(145deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.04));
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 3px 10px rgba(0, 0, 0, 0.30);
    color: var(--lg-text);
  }
  .gpt-title-stack {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    min-width: 0;
  }
  .gpt-title {
    font-size: 15.5px;
    font-weight: 700;
    letter-spacing: -0.022em;
    line-height: 1.15;
    color: var(--lg-text);
  }
  .gpt-status-chip {
    appearance: none;
    border: 0;
    background: var(--lg-control);
    box-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.16), inset 0 0 0 0.5px var(--lg-hairline);
    color: var(--lg-muted);
    font: inherit;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    padding: 3.5px 9px;
    border-radius: 999px;
    cursor: pointer;
    transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
  }
  .gpt-status-chip:hover {
    background: var(--lg-card-hover);
    color: var(--lg-text);
  }
  .gpt-status-chip.warn {
    color: var(--lg-warn);
    background: rgba(251, 191, 36, 0.14);
    box-shadow: inset 0 0 0 0.5px rgba(251, 191, 36, 0.28);
  }

  .gpt-close {
    appearance: none;
    border: 0;
    background: var(--lg-well);
    box-shadow: inset 0 0 0 0.5px var(--lg-hairline);
    color: var(--lg-muted);
    width: 31px;
    height: 31px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.18s ease, color 0.18s ease, transform 0.16s ease;
  }
  .gpt-close:hover {
    background: var(--lg-card-hover);
    color: var(--lg-text);
  }
  .gpt-close:active {
    transform: scale(0.9);
  }

  /* Pill-Shaped Sliding Liquid Glass Tab Bar */
  .gpt-tabs {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0;
    margin: 0 16px 2px;
    padding: 3px;
    border-radius: 999px;
    background: var(--lg-well);
    border: none;
    box-shadow: var(--lg-well-shadow);
    flex-shrink: 0;
  }
  .gpt-tab-indicator {
    position: absolute;
    top: 3px;
    left: 3px;
    bottom: 3px;
    width: calc((100% - 6px) / 3);
    border-radius: 999px;
    background: var(--lg-lens-bg);
    border: none;
    box-shadow: var(--lg-lens-shadow);
    transform: translateX(calc(var(--tab-index, 0) * 100%));
    transition: transform 0.34s cubic-bezier(0.22, 1.12, 0.36, 1);
    pointer-events: none;
    z-index: 0;
  }
  .gpt-tab {
    position: relative;
    z-index: 1;
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--lg-muted);
    padding: 7px 6px;
    border-radius: 999px;
    font: inherit;
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: -0.012em;
    white-space: nowrap;
    cursor: pointer;
    transition: color 0.2s ease;
  }
  .gpt-tab:hover {
    color: var(--lg-text);
  }
  .gpt-tab.active {
    color: var(--lg-text);
  }

  /* Scrollable Panel Container */
  .gpt-body {
    position: relative;
    z-index: 1;
    padding: 14px 16px 22px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 8px, #000 calc(100% - 12px), transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0, #000 8px, #000 calc(100% - 12px), transparent 100%);
    scrollbar-width: thin;
    scrollbar-color: var(--lg-hairline) transparent;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .gpt-body::-webkit-scrollbar {
    width: 5px;
  }
  .gpt-body::-webkit-scrollbar-track {
    background: transparent;
  }
  .gpt-body::-webkit-scrollbar-thumb {
    background: var(--lg-hairline);
    border-radius: 999px;
  }

  .gpt-panel {
    display: none;
    flex-direction: column;
    gap: 13px;
  }
  .gpt-panel.active {
    display: flex;
    animation: gpt-panel-in 0.24s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }
  .gpt-panel.leaving {
    display: flex;
    position: absolute;
    top: 14px;
    left: 16px;
    right: 16px;
    max-height: calc(100% - 14px);
    overflow: hidden;
    pointer-events: none;
    animation: gpt-panel-out 0.16s ease both;
  }

  /* Floating Satin Toast */
  .gpt-toast {
    position: fixed;
    z-index: 3;
    left: 50%;
    bottom: calc(20px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%);
    display: none;
    align-items: center;
    gap: 8px;
    background: var(--lg-top-sheen), var(--lg-surface-elevated);
    color: var(--lg-text);
    border: none;
    padding: 10px 18px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    box-shadow: var(--lg-shadow-pill);
    pointer-events: none;
    overflow: hidden;
    max-width: calc(100vw - 32px);
    text-align: center;
  }
  .gpt-toast::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    background: var(--lg-rim-grad);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask-composite: exclude;
    pointer-events: none;
  }
  .gpt-toast.show {
    display: inline-flex;
    animation: gpt-toast-in 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .gpt-toast.closing {
    display: inline-flex;
    animation: gpt-toast-out 0.2s ease both;
  }
  .gpt-toast.warn {
    color: var(--lg-warn);
  }
  .gpt-toast.error {
    color: var(--lg-err);
  }
`;
