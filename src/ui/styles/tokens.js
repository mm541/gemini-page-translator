export const TOKENS_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    --gpt-css-ready: 1;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    --lg-surface: rgba(10, 12, 17, 0.88);
    --lg-surface-elevated: rgba(18, 21, 30, 0.94);
    --lg-pill-bg: rgba(13, 15, 22, 0.84);
    --lg-well: rgba(0, 0, 0, 0.36);
    --lg-well-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.36), inset 0 0 0 0.5px rgba(255, 255, 255, 0.045);
    --lg-card: rgba(255, 255, 255, 0.055);
    --lg-card-hover: rgba(255, 255, 255, 0.095);
    --lg-card-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.10), inset 0 0 0 0.5px rgba(255, 255, 255, 0.055), 0 4px 12px rgba(0, 0, 0, 0.22);
    --lg-hairline: rgba(255, 255, 255, 0.075);
    --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.06) 36%, rgba(255, 255, 255, 0.025) 70%, rgba(255, 255, 255, 0.12) 100%);
    --lg-lens-bg: rgba(255, 255, 255, 0.145);
    --lg-lens-shadow: 0 3px 10px rgba(0, 0, 0, 0.42), inset 0 0.5px 0 rgba(255, 255, 255, 0.22);
    --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.065) 0%, rgba(255, 255, 255, 0) 28%);
    --lg-specular-top: rgba(255, 255, 255, 0.18);
    --lg-text: rgba(255, 255, 255, 0.96);
    --lg-muted: rgba(235, 240, 252, 0.60);
    --lg-accent: #2997FF;
    --lg-accent-bg: linear-gradient(180deg, #329BFF 0%, #0A7AFF 52%, #0066DB 100%);
    --lg-accent-hover: linear-gradient(180deg, #43A4FF 0%, #1884FF 52%, #0971E8 100%);
    --lg-accent-glow: rgba(10, 132, 255, 0.32);
    --lg-hero-bg: linear-gradient(160deg, rgba(41, 151, 255, 0.10) 0%, rgba(255, 255, 255, 0.04) 48%, rgba(255, 255, 255, 0.025) 100%);
    --lg-ok: #30D158;
    --lg-warn: #FFD60A;
    --lg-err: #FF453A;
    --lg-shadow-pill: 0 12px 34px rgba(0, 0, 0, 0.50), 0 2px 8px rgba(0, 0, 0, 0.30);
    --lg-shadow-drawer: 0 34px 90px rgba(0, 0, 0, 0.72), 0 10px 28px rgba(0, 0, 0, 0.42);
    --lg-backdrop: rgba(0, 0, 0, 0.58);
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
      --lg-surface: rgba(247, 249, 255, 0.72);
      --lg-surface-elevated: rgba(255, 255, 255, 0.82);
      --lg-pill-bg: rgba(244, 246, 252, 0.82);
      --lg-well: rgba(15, 23, 42, 0.068);
      --lg-well-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.06), inset 0 0 0 0.5px rgba(15, 23, 42, 0.04);
      --lg-card: rgba(255, 255, 255, 0.58);
      --lg-card-hover: rgba(255, 255, 255, 0.80);
      --lg-card-shadow: 0 2px 6px rgba(15, 23, 42, 0.045), inset 0 0.5px 0 rgba(255, 255, 255, 0.92), inset 0 0 0 0.5px rgba(15, 23, 42, 0.055);
      --lg-hairline: rgba(15, 23, 42, 0.08);
      --lg-rim-grad: linear-gradient(150deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.60) 36%, rgba(15, 23, 42, 0.08) 72%, rgba(255, 255, 255, 0.78) 100%);
      --lg-lens-bg: rgba(255, 255, 255, 0.92);
      --lg-lens-shadow: 0 2px 8px rgba(15, 23, 42, 0.10), 0 0.5px 1px rgba(15, 23, 42, 0.06);
      --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.36) 0%, rgba(255, 255, 255, 0) 28%);
      --lg-specular-top: rgba(255, 255, 255, 0.88);
      --lg-text: rgba(15, 23, 42, 0.94);
      --lg-muted: rgba(15, 23, 42, 0.56);
      --lg-accent: #007AFF;
      --lg-accent-bg: linear-gradient(180deg, #1A88FF 0%, #0070F0 100%);
      --lg-accent-hover: linear-gradient(180deg, #0D7DF5 0%, #0063D8 100%);
      --lg-accent-glow: rgba(0, 122, 255, 0.24);
      --lg-hero-bg: linear-gradient(160deg, rgba(0, 122, 255, 0.075) 0%, rgba(255, 255, 255, 0.72) 55%, rgba(255, 255, 255, 0.60) 100%);
      --lg-ok: #248A3D;
      --lg-warn: #B25000;
      --lg-err: #D70015;
      --lg-shadow-pill: 0 8px 24px rgba(15, 23, 42, 0.16), 0 1px 4px rgba(15, 23, 42, 0.10), 0 0 0 0.5px rgba(15, 23, 42, 0.12);
      --lg-shadow-drawer: 0 24px 64px rgba(15, 23, 42, 0.18), 0 6px 18px rgba(15, 23, 42, 0.08);
      --lg-backdrop: rgba(15, 23, 42, 0.24);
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
