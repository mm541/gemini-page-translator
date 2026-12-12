export const TOKENS_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    --gpt-css-ready: 1;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    --lg-surface: rgba(15, 16, 19, 0.88);
    --lg-surface-elevated: rgba(21, 22, 26, 0.96);
    --lg-pill-bg: rgba(16, 17, 21, 0.86);
    --lg-well: rgba(0, 0, 0, 0.36);
    --lg-well-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.38), inset 0 0 0 1px rgba(255, 255, 255, 0.06);
    --lg-control: rgba(255, 255, 255, 0.06);
    --lg-control-hover: rgba(255, 255, 255, 0.105);
    --lg-control-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), inset 0 0 0 1px rgba(255, 255, 255, 0.085);
    --lg-card: rgba(255, 255, 255, 0.032);
    --lg-card-hover: rgba(255, 255, 255, 0.068);
    --lg-card-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), inset 0 0 0 1px rgba(255, 255, 255, 0.075);
    --lg-hairline: rgba(255, 255, 255, 0.08);
    --lg-rim-grad: linear-gradient(160deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.07) 36%, rgba(255, 255, 255, 0.03) 70%, rgba(255, 255, 255, 0.12) 100%);
    --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.145) 0%, rgba(255, 255, 255, 0.085) 100%);
    --lg-lens-shadow: 0 2px 8px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 0 0 1px rgba(255, 255, 255, 0.08);
    --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0) 20%);
    --lg-specular-top: rgba(255, 255, 255, 0.18);
    --lg-text: rgba(248, 249, 251, 0.96);
    --lg-muted: rgba(161, 166, 179, 0.78);
    --lg-primary-bg: linear-gradient(180deg, #FFFFFF 0%, #EAECEF 100%);
    --lg-primary-hover: linear-gradient(180deg, #FFFFFF 0%, #F4F5F7 100%);
    --lg-primary-fg: #0C0D10;
    --lg-primary-shadow: 0 6px 20px rgba(0, 0, 0, 0.42), 0 1px 3px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 1);
    --lg-accent: #F1F3F7;
    --lg-accent-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.11) 100%);
    --lg-accent-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.23) 0%, rgba(255, 255, 255, 0.15) 100%);
    --lg-accent-glow: rgba(255, 255, 255, 0.15);
    --lg-accent-soft: rgba(255, 255, 255, 0.095);
    --lg-accent-border: rgba(255, 255, 255, 0.22);
    --lg-hero-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.055) 0%, rgba(255, 255, 255, 0.022) 100%);
    --lg-switch-on: linear-gradient(180deg, #32C46C 0%, #24A858 100%);
    --lg-switch-glow: rgba(46, 196, 108, 0.24);
    --lg-ok: #34D399;
    --lg-warn: #FBBF24;
    --lg-err: #F87171;
    --lg-shadow-pill: 0 12px 32px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.32);
    --lg-shadow-drawer: 0 32px 84px rgba(0, 0, 0, 0.72), 0 8px 24px rgba(0, 0, 0, 0.42);
    --lg-backdrop: rgba(0, 0, 0, 0.54);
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
      --lg-surface: rgba(250, 250, 252, 0.88);
      --lg-surface-elevated: rgba(255, 255, 255, 0.96);
      --lg-pill-bg: rgba(248, 249, 251, 0.88);
      --lg-well: rgba(15, 23, 42, 0.055);
      --lg-well-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.06), inset 0 0 0 1px rgba(15, 23, 42, 0.05);
      --lg-control: rgba(15, 23, 42, 0.045);
      --lg-control-hover: rgba(15, 23, 42, 0.085);
      --lg-control-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.9), inset 0 0 0 1px rgba(15, 23, 42, 0.08);
      --lg-card: rgba(255, 255, 255, 0.68);
      --lg-card-hover: rgba(255, 255, 255, 0.88);
      --lg-card-shadow: 0 1px 3px rgba(15, 23, 42, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.92), inset 0 0 0 1px rgba(15, 23, 42, 0.065);
      --lg-hairline: rgba(15, 23, 42, 0.08);
      --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(255, 255, 255, 0.65) 36%, rgba(15, 23, 42, 0.08) 72%, rgba(255, 255, 255, 0.82) 100%);
      --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(246, 247, 250, 0.92) 100%);
      --lg-lens-shadow: 0 2px 6px rgba(15, 23, 42, 0.09), inset 0 1px 0 rgba(255, 255, 255, 1), inset 0 0 0 1px rgba(15, 23, 42, 0.05);
      --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0) 24%);
      --lg-specular-top: rgba(255, 255, 255, 0.88);
      --lg-text: rgba(17, 19, 24, 0.95);
      --lg-muted: rgba(82, 88, 102, 0.78);
      --lg-primary-bg: linear-gradient(180deg, #1F222A 0%, #111318 100%);
      --lg-primary-hover: linear-gradient(180deg, #282C36 0%, #171A21 100%);
      --lg-primary-fg: #FFFFFF;
      --lg-primary-shadow: 0 6px 18px rgba(15, 23, 42, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.14);
      --lg-accent: #181A20;
      --lg-accent-bg: linear-gradient(180deg, rgba(15, 23, 42, 0.11) 0%, rgba(15, 23, 42, 0.065) 100%);
      --lg-accent-hover: linear-gradient(180deg, rgba(15, 23, 42, 0.16) 0%, rgba(15, 23, 42, 0.10) 100%);
      --lg-accent-glow: rgba(15, 23, 42, 0.14);
      --lg-accent-soft: rgba(15, 23, 42, 0.065);
      --lg-accent-border: rgba(15, 23, 42, 0.16);
      --lg-hero-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.84) 0%, rgba(248, 249, 252, 0.72) 100%);
      --lg-switch-on: linear-gradient(180deg, #22B85E 0%, #189E4E 100%);
      --lg-switch-glow: rgba(24, 158, 78, 0.20);
      --lg-ok: #16A34A;
      --lg-warn: #D97706;
      --lg-err: #DC2626;
      --lg-shadow-pill: 0 8px 24px rgba(15, 23, 42, 0.14), 0 1px 4px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.08);
      --lg-shadow-drawer: 0 24px 64px rgba(15, 23, 42, 0.16), 0 6px 18px rgba(15, 23, 42, 0.08);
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
  @keyframes gpt-pop-in {
    from { opacity: 0; transform: scale(0.96) translateY(-5px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes gpt-sheet-in {
    from { opacity: 0; transform: translateY(28px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
