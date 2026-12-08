export const TOKENS_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    --lg-surface: rgba(15, 19, 31, 0.72);
    --lg-surface-elevated: rgba(24, 30, 48, 0.78);
    --lg-well: rgba(6, 9, 17, 0.48);
    --lg-card: rgba(255, 255, 255, 0.048);
    --lg-card-strong: rgba(255, 255, 255, 0.085);
    --lg-hover: rgba(255, 255, 255, 0.095);
    --lg-hairline: rgba(255, 255, 255, 0.085);
    --lg-border: rgba(255, 255, 255, 0.18);
    --lg-border-subtle: rgba(255, 255, 255, 0.10);
    --lg-border-active: rgba(132, 186, 255, 0.58);
    --lg-rim-grad: linear-gradient(145deg, rgba(255, 255, 255, 0.52) 0%, rgba(145, 195, 255, 0.24) 28%, rgba(255, 255, 255, 0.06) 54%, rgba(185, 155, 255, 0.24) 84%, rgba(255, 255, 255, 0.34) 100%);
    --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.19) 0%, rgba(255, 255, 255, 0.09) 100%);
    --lg-lens-border: rgba(255, 255, 255, 0.24);
    --lg-lens-shadow: 0 4px 14px rgba(0, 0, 0, 0.30), inset 0 1px 0.5px rgba(255, 255, 255, 0.36);
    --lg-specular-top: rgba(255, 255, 255, 0.36);
    --lg-specular-bottom: rgba(255, 255, 255, 0.07);
    --lg-sheen: linear-gradient(155deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.035) 35%, rgba(255, 255, 255, 0) 64%, rgba(255, 255, 255, 0.07) 100%);
    --lg-glint: rgba(255, 255, 255, 0.11);
    --lg-caustic-1: rgba(88, 155, 255, 0.24);
    --lg-caustic-2: rgba(154, 108, 255, 0.20);
    --lg-text: #f5f7ff;
    --lg-muted: #9aa9c7;
    --lg-accent: #7cb3ff;
    --lg-accent-grad: linear-gradient(135deg, #4b8bff 0%, #7c6bff 100%);
    --lg-accent-glow: rgba(102, 152, 255, 0.38);
    --lg-ok: #34d399;
    --lg-warn: #fbbf24;
    --lg-err: #fb7185;
    --lg-shadow-pill: 0 14px 36px rgba(0, 0, 0, 0.46), 0 3px 10px rgba(0, 0, 0, 0.26), inset 0 1px 0.5px var(--lg-specular-top), inset 0 -1px 1px var(--lg-specular-bottom);
    --lg-shadow-drawer: 0 30px 80px rgba(0, 0, 0, 0.62), 0 8px 26px rgba(0, 0, 0, 0.36), inset 0 1px 0.5px var(--lg-specular-top), inset 0 -1px 1px var(--lg-specular-bottom);
    --lg-backdrop: rgba(4, 7, 15, 0.46);
    color: var(--lg-text);
    z-index: 2147483647;
    position: fixed;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
    pointer-events: none;
  }

  @media (prefers-color-scheme: light) {
    :host {
      color-scheme: light;
      --lg-surface: rgba(246, 248, 255, 0.76);
      --lg-surface-elevated: rgba(255, 255, 255, 0.84);
      --lg-well: rgba(15, 23, 42, 0.055);
      --lg-card: rgba(255, 255, 255, 0.56);
      --lg-card-strong: rgba(255, 255, 255, 0.78);
      --lg-hover: rgba(15, 23, 42, 0.055);
      --lg-hairline: rgba(15, 23, 42, 0.075);
      --lg-border: rgba(15, 23, 42, 0.11);
      --lg-border-subtle: rgba(15, 23, 42, 0.07);
      --lg-border-active: rgba(37, 99, 235, 0.42);
      --lg-rim-grad: linear-gradient(145deg, rgba(255, 255, 255, 0.98) 0%, rgba(120, 165, 255, 0.34) 32%, rgba(15, 23, 42, 0.08) 58%, rgba(145, 125, 255, 0.28) 84%, rgba(255, 255, 255, 0.92) 100%);
      --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(248, 250, 255, 0.84) 100%);
      --lg-lens-border: rgba(15, 23, 42, 0.08);
      --lg-lens-shadow: 0 3px 10px rgba(15, 23, 42, 0.10), inset 0 1px 0.5px rgba(255, 255, 255, 0.98);
      --lg-specular-top: rgba(255, 255, 255, 0.98);
      --lg-specular-bottom: rgba(15, 23, 42, 0.05);
      --lg-sheen: linear-gradient(155deg, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0.18) 38%, rgba(255, 255, 255, 0) 68%, rgba(255, 255, 255, 0.36) 100%);
      --lg-glint: rgba(255, 255, 255, 0.42);
      --lg-caustic-1: rgba(59, 130, 246, 0.16);
      --lg-caustic-2: rgba(139, 92, 246, 0.14);
      --lg-text: #0f172a;
      --lg-muted: #52607a;
      --lg-accent: #2563eb;
      --lg-accent-grad: linear-gradient(135deg, #2b6dff 0%, #635bff 100%);
      --lg-accent-glow: rgba(59, 114, 246, 0.28);
      --lg-ok: #059669;
      --lg-warn: #d97706;
      --lg-err: #e11d48;
      --lg-shadow-pill: 0 14px 34px rgba(15, 23, 42, 0.16), 0 3px 10px rgba(15, 23, 42, 0.08), inset 0 1px 0.5px var(--lg-specular-top), inset 0 -1px 1px var(--lg-specular-bottom);
      --lg-shadow-drawer: 0 28px 68px rgba(15, 23, 42, 0.22), 0 8px 22px rgba(15, 23, 42, 0.10), inset 0 1px 0.5px var(--lg-specular-top), inset 0 -1px 1px var(--lg-specular-bottom);
      --lg-backdrop: rgba(15, 23, 42, 0.26);
    }
  }

  * {
    box-sizing: border-box;
    -webkit-tap-highlight-color: transparent;
  }

  @keyframes gpt-pulse {
    0%, 100% { transform: scale(0.9); opacity: 0.72; }
    50% { transform: scale(1.25); opacity: 1; }
  }
  @keyframes gpt-spin {
    to { transform: rotate(360deg); }
  }
  @keyframes gpt-progress-sweep {
    0% { transform: translateX(-110%); }
    100% { transform: translateX(260%); }
  }
  @keyframes gpt-panel-in {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes gpt-cta-sheen {
    0% { transform: translateX(-130%) skewX(-22deg); }
    100% { transform: translateX(240%) skewX(-22deg); }
  }
`;
