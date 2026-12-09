export const TOKENS_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    --gpt-css-ready: 1;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    --lg-surface: rgba(11, 12, 16, 0.86);
    --lg-surface-elevated: rgba(16, 18, 24, 0.92);
    --lg-pill-bg: rgba(12, 13, 18, 0.82);
    --lg-well: rgba(0, 0, 0, 0.34);
    --lg-well-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.30);
    --lg-card: rgba(255, 255, 255, 0.048);
    --lg-card-hover: rgba(255, 255, 255, 0.085);
    --lg-card-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.065), 0 1px 3px rgba(0, 0, 0, 0.24);
    --lg-hairline: rgba(255, 255, 255, 0.065);
    --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.05) 36%, rgba(255, 255, 255, 0.02) 70%, rgba(255, 255, 255, 0.09) 100%);
    --lg-lens-bg: rgba(255, 255, 255, 0.12);
    --lg-lens-shadow: 0 2px 8px rgba(0, 0, 0, 0.38), inset 0 0.5px 0 rgba(255, 255, 255, 0.15);
    --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.045) 0%, rgba(255, 255, 255, 0) 24%);
    --lg-specular-top: rgba(255, 255, 255, 0.14);
    --lg-text: rgba(255, 255, 255, 0.95);
    --lg-muted: rgba(235, 240, 252, 0.58);
    --lg-accent: #2997FF;
    --lg-accent-bg: linear-gradient(180deg, #1E8BFF 0%, #0071E3 100%);
    --lg-accent-hover: linear-gradient(180deg, #2E95FF 0%, #0B7DF0 100%);
    --lg-accent-glow: rgba(10, 132, 255, 0.26);
    --lg-ok: #30D158;
    --lg-warn: #FFD60A;
    --lg-err: #FF453A;
    --lg-shadow-pill: 0 10px 32px rgba(0, 0, 0, 0.48), 0 2px 8px rgba(0, 0, 0, 0.28);
    --lg-shadow-drawer: 0 32px 84px rgba(0, 0, 0, 0.68), 0 8px 24px rgba(0, 0, 0, 0.38);
    --lg-backdrop: rgba(0, 0, 0, 0.56);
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
      --lg-surface: rgba(248, 250, 255, 0.62);
      --lg-surface-elevated: rgba(255, 255, 255, 0.72);
      --lg-pill-bg: rgba(244, 246, 252, 0.78);
      --lg-well: rgba(15, 23, 42, 0.065);
      --lg-well-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.05);
      --lg-card: rgba(255, 255, 255, 0.46);
      --lg-card-hover: rgba(255, 255, 255, 0.68);
      --lg-card-shadow: 0 1px 2px rgba(15, 23, 42, 0.03), inset 0 0.5px 0 rgba(255, 255, 255, 0.85);
      --lg-hairline: rgba(15, 23, 42, 0.075);
      --lg-rim-grad: linear-gradient(150deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.55) 36%, rgba(15, 23, 42, 0.08) 72%, rgba(255, 255, 255, 0.72) 100%);
      --lg-lens-bg: rgba(255, 255, 255, 0.88);
      --lg-lens-shadow: 0 2px 8px rgba(15, 23, 42, 0.09), 0 0.5px 1px rgba(15, 23, 42, 0.06);
      --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.32) 0%, rgba(255, 255, 255, 0) 26%);
      --lg-specular-top: rgba(255, 255, 255, 0.85);
      --lg-text: rgba(15, 23, 42, 0.94);
      --lg-muted: rgba(15, 23, 42, 0.54);
      --lg-accent: #007AFF;
      --lg-accent-bg: rgba(0, 122, 255, 0.90);
      --lg-accent-hover: rgba(0, 112, 240, 0.96);
      --lg-accent-glow: rgba(0, 122, 255, 0.24);
      --lg-ok: #248A3D;
      --lg-warn: #B25000;
      --lg-err: #D70015;
      --lg-shadow-pill: 0 8px 24px rgba(15, 23, 42, 0.16), 0 1px 4px rgba(15, 23, 42, 0.10), 0 0 0 0.5px rgba(15, 23, 42, 0.12);
      --lg-shadow-drawer: 0 24px 60px rgba(15, 23, 42, 0.18), 0 6px 18px rgba(15, 23, 42, 0.08);
      --lg-backdrop: rgba(15, 23, 42, 0.22);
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
    from { opacity: 0; transform: translateY(5px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
