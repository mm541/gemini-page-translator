export const TOKENS_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    --gpt-css-ready: 1;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    --lg-surface: rgba(16, 18, 26, 0.74);
    --lg-surface-elevated: rgba(20, 23, 34, 0.80);
    --lg-pill-bg: rgba(16, 19, 28, 0.76);
    --lg-well: rgba(0, 0, 0, 0.34);
    --lg-well-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.36), inset 0 0 0 0.5px rgba(255, 255, 255, 0.05);
    --lg-control: rgba(255, 255, 255, 0.08);
    --lg-control-hover: rgba(255, 255, 255, 0.135);
    --lg-control-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.18), inset 0 0 0 0.5px rgba(255, 255, 255, 0.09), 0 2px 8px rgba(0, 0, 0, 0.20);
    --lg-card: rgba(255, 255, 255, 0.06);
    --lg-card-hover: rgba(255, 255, 255, 0.105);
    --lg-card-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.12), inset 0 0 0 0.5px rgba(255, 255, 255, 0.065), 0 4px 14px rgba(0, 0, 0, 0.24);
    --lg-hairline: rgba(255, 255, 255, 0.085);
    --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.34) 0%, rgba(255, 255, 255, 0.09) 36%, rgba(255, 255, 255, 0.03) 70%, rgba(255, 255, 255, 0.18) 100%);
    --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.21) 0%, rgba(255, 255, 255, 0.11) 100%);
    --lg-lens-shadow: 0 3px 12px rgba(0, 0, 0, 0.40), inset 0 0.5px 0.5px rgba(255, 255, 255, 0.34);
    --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0) 30%);
    --lg-specular-top: rgba(255, 255, 255, 0.22);
    --lg-text: rgba(255, 255, 255, 0.96);
    --lg-muted: rgba(235, 240, 252, 0.62);
    --lg-accent: #2997FF;
    --lg-accent-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0) 48%), linear-gradient(135deg, #2FA0FF 0%, #0A74FF 55%, #0058D8 100%);
    --lg-accent-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0) 48%), linear-gradient(135deg, #42ABFF 0%, #1981FF 55%, #0666EC 100%);
    --lg-accent-glow: rgba(10, 132, 255, 0.36);
    --lg-hero-bg: linear-gradient(158deg, rgba(41, 151, 255, 0.13) 0%, rgba(255, 255, 255, 0.05) 48%, rgba(255, 255, 255, 0.03) 100%);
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
      --lg-surface: rgba(246, 248, 255, 0.68);
      --lg-surface-elevated: rgba(255, 255, 255, 0.80);
      --lg-pill-bg: rgba(244, 246, 252, 0.78);
      --lg-well: rgba(15, 23, 42, 0.065);
      --lg-well-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.06), inset 0 0 0 0.5px rgba(15, 23, 42, 0.04);
      --lg-control: rgba(255, 255, 255, 0.72);
      --lg-control-hover: rgba(255, 255, 255, 0.92);
      --lg-control-shadow: 0 2px 7px rgba(15, 23, 42, 0.07), inset 0 0.5px 0 rgba(255, 255, 255, 0.96), inset 0 0 0 0.5px rgba(15, 23, 42, 0.07);
      --lg-card: rgba(255, 255, 255, 0.58);
      --lg-card-hover: rgba(255, 255, 255, 0.80);
      --lg-card-shadow: 0 2px 6px rgba(15, 23, 42, 0.045), inset 0 0.5px 0 rgba(255, 255, 255, 0.92), inset 0 0 0 0.5px rgba(15, 23, 42, 0.055);
      --lg-hairline: rgba(15, 23, 42, 0.08);
      --lg-rim-grad: linear-gradient(150deg, rgba(255, 255, 255, 0.98) 0%, rgba(255, 255, 255, 0.65) 36%, rgba(15, 23, 42, 0.08) 72%, rgba(255, 255, 255, 0.82) 100%);
      --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 250, 255, 0.88) 100%);
      --lg-lens-shadow: 0 2px 8px rgba(15, 23, 42, 0.11), inset 0 0.5px 0 rgba(255, 255, 255, 1);
      --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0) 30%);
      --lg-specular-top: rgba(255, 255, 255, 0.88);
      --lg-text: rgba(15, 23, 42, 0.94);
      --lg-muted: rgba(15, 23, 42, 0.56);
      --lg-accent: #007AFF;
      --lg-accent-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0) 48%), linear-gradient(135deg, #218EFF 0%, #0070F0 100%);
      --lg-accent-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 48%), linear-gradient(135deg, #1082FA 0%, #0063D8 100%);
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
  @keyframes gpt-pop-in {
    from { opacity: 0; transform: scale(0.95) translateY(-6px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes gpt-sheet-in {
    from { opacity: 0; transform: translateY(28px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
