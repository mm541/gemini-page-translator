export const DRAWER_CSS = `
  /* Backdrop & Liquid Glass Drawer / Bottom Sheet */
  .gpt-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2;
    background: var(--lg-backdrop);
    backdrop-filter: blur(10px) saturate(140%);
    -webkit-backdrop-filter: blur(10px) saturate(140%);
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
    max-width: 488px;
    max-height: 86vh;
    background: var(--lg-sheen), var(--lg-surface);
    backdrop-filter: blur(36px) saturate(210%);
    -webkit-backdrop-filter: blur(36px) saturate(210%);
    border: 1px solid var(--lg-border);
    border-radius: 28px;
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

  /* Ambient Caustic Pools & Pointer Specular Glint */
  .gpt-ambient {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    overflow: hidden;
    border-radius: inherit;
    background:
      radial-gradient(240px circle at 14% 4%, var(--lg-caustic-1), transparent 68%),
      radial-gradient(220px circle at 88% 12%, var(--lg-caustic-2), transparent 68%),
      radial-gradient(200px circle at var(--glint-x, 50%) var(--glint-y, 12%), var(--lg-glint), transparent 72%);
  }

  .gpt-grabber-wrap {
    position: relative;
    z-index: 1;
    display: none;
    justify-content: center;
    padding: 10px 0 3px;
    flex-shrink: 0;
    touch-action: none;
    cursor: grab;
  }
  .gpt-grabber {
    width: 40px;
    height: 4.5px;
    border-radius: 999px;
    background: var(--lg-border);
  }

  @media (max-width: 640px) {
    .gpt-backdrop {
      align-items: flex-end;
      padding: 0;
    }
    .gpt-drawer {
      max-width: 100%;
      max-height: 89vh;
      border-radius: 30px 30px 0 0;
      border-bottom: 0;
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
    padding: 14px 16px 12px;
  }
  @media (max-width: 640px) {
    .gpt-header {
      padding-top: 6px;
    }
  }
  .gpt-title-group {
    display: flex;
    align-items: center;
    gap: 11px;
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
    background: var(--lg-accent-grad);
    color: #ffffff;
    box-shadow: 0 6px 18px var(--lg-accent-glow), inset 0 1px 0.5px rgba(255, 255, 255, 0.5);
  }
  .gpt-title-stack {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    min-width: 0;
  }
  .gpt-title {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.18;
    color: var(--lg-text);
  }
  .gpt-status-chip {
    appearance: none;
    border: 1px solid var(--lg-border-subtle);
    background: var(--lg-card);
    color: var(--lg-muted);
    font: inherit;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    padding: 3.5px 9px;
    border-radius: 999px;
    cursor: pointer;
    box-shadow: inset 0 1px 0.5px var(--lg-specular-top);
    transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
  }
  .gpt-status-chip:hover {
    background: var(--lg-hover);
    color: var(--lg-text);
  }
  .gpt-status-chip.warn {
    color: var(--lg-warn);
    border-color: rgba(251, 191, 36, 0.42);
    background: rgba(251, 191, 36, 0.11);
  }

  .gpt-close {
    appearance: none;
    border: 1px solid var(--lg-border-subtle);
    background: var(--lg-card);
    color: var(--lg-muted);
    width: 32px;
    height: 32px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    box-shadow: inset 0 1px 0.5px var(--lg-specular-top);
    transition: background 0.18s ease, color 0.18s ease, transform 0.16s ease;
  }
  .gpt-close:hover {
    background: var(--lg-hover);
    color: var(--lg-text);
  }
  .gpt-close:active {
    transform: scale(0.9);
  }

  /* Sliding Liquid Glass Tab Bar */
  .gpt-tabs {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0;
    margin: 0 16px 4px;
    padding: 4px;
    border-radius: 15px;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    flex-shrink: 0;
  }
  .gpt-tab-indicator {
    position: absolute;
    top: 4px;
    left: 4px;
    bottom: 4px;
    width: calc((100% - 8px) / 3);
    border-radius: 11px;
    background: var(--lg-lens-bg);
    border: 1px solid var(--lg-lens-border);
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
    padding: 8px 6px;
    border-radius: 11px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: -0.01em;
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
    padding: 12px 16px 20px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scrollbar-color: var(--lg-border) transparent;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .gpt-body::-webkit-scrollbar {
    width: 6px;
  }
  .gpt-body::-webkit-scrollbar-track {
    background: transparent;
  }
  .gpt-body::-webkit-scrollbar-thumb {
    background: var(--lg-border);
    border-radius: 999px;
  }

  .gpt-panel {
    display: none;
    flex-direction: column;
    gap: 14px;
  }
  .gpt-panel.active {
    display: flex;
    animation: gpt-panel-in 0.24s cubic-bezier(0.22, 1, 0.36, 1);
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
    background: var(--lg-sheen), var(--lg-surface-elevated);
    backdrop-filter: blur(28px) saturate(200%);
    -webkit-backdrop-filter: blur(28px) saturate(200%);
    color: var(--lg-text);
    border: 1px solid var(--lg-border);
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
    border-color: rgba(251, 191, 36, 0.56);
    color: var(--lg-warn);
  }
  .gpt-toast.error {
    border-color: rgba(251, 113, 133, 0.62);
    color: var(--lg-err);
  }
`;
