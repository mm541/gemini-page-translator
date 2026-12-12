export const DRAWER_CSS = `
  /* Backdrop & Translucent Liquid Glass Drawer / Sheet */
  .gpt-backdrop {
    position: fixed;
    inset: 0;
    height: 100vh;
    height: 100dvh;
    z-index: 2;
    background: var(--lg-backdrop);
    backdrop-filter: blur(14px) saturate(130%);
    -webkit-backdrop-filter: blur(14px) saturate(130%);
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    transition: opacity 0.26s ease, visibility 0.26s ease;
  }
  .gpt-backdrop.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  .gpt-drawer {
    position: relative;
    width: 100%;
    max-width: 460px;
    max-height: 86vh;
    max-height: min(86dvh, calc(var(--gpt-vvh, 100vh) - 24px));
    background: var(--lg-top-sheen), var(--lg-surface);
    backdrop-filter: blur(54px) saturate(180%);
    -webkit-backdrop-filter: blur(54px) saturate(180%);
    border: none;
    border-radius: 24px;
    box-shadow: var(--lg-shadow-drawer);
    color: var(--lg-text);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-size: 14px;
    transform: translateY(16px) scale(0.965);
    opacity: 0;
    transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease;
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
    transform: translateY(0) scale(1);
    opacity: 1;
  }
  .gpt-drawer.dragging {
    transition: none;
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
      border-radius: 26px 26px 0 0;
      padding-bottom: env(safe-area-inset-bottom, 0px);
      transform: translateY(40px);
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
    border-radius: 10px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(160deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04));
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 0 0 1px rgba(255, 255, 255, 0.10);
    color: var(--lg-text);
  }
  @media (prefers-color-scheme: light) {
    .gpt-brand-badge {
      background: linear-gradient(160deg, rgba(15, 23, 42, 0.08), rgba(15, 23, 42, 0.03));
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8), inset 0 0 0 1px rgba(15, 23, 42, 0.09);
    }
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
    box-shadow: inset 0 0 0 0.5px var(--lg-hairline);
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
    background: rgba(251, 191, 36, 0.12);
    box-shadow: inset 0 0 0 1px rgba(251, 191, 36, 0.24);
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
    border-radius: 12px;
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
    border-radius: 9px;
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
    border-radius: 9px;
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
    animation: gpt-panel-in 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* Floating Liquid Glass Toast */
  .gpt-toast {
    position: fixed;
    z-index: 3;
    left: 50%;
    bottom: calc(20px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%) translateY(20px) scale(0.95);
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: var(--lg-top-sheen), var(--lg-surface-elevated);
    backdrop-filter: blur(32px) saturate(200%);
    -webkit-backdrop-filter: blur(32px) saturate(200%);
    color: var(--lg-text);
    border: none;
    padding: 10px 18px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    box-shadow: var(--lg-shadow-pill);
    pointer-events: none;
    opacity: 0;
    overflow: hidden;
    transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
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
    opacity: 1;
    transform: translateX(-50%) translateY(0) scale(1);
  }
  .gpt-toast.warn {
    color: var(--lg-warn);
  }
  .gpt-toast.error {
    color: var(--lg-err);
  }
`;
