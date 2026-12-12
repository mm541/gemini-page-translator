export const TOKENS_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    --gpt-css-ready: 1;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    --lg-surface: rgba(13, 15, 22, 0.84);
    --lg-surface-elevated: rgba(17, 20, 29, 0.93);
    --lg-pill-bg: rgba(14, 17, 25, 0.82);
    --lg-well: rgba(0, 0, 0, 0.32);
    --lg-well-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.34), inset 0 0 0 0.5px rgba(255, 255, 255, 0.06);
    --lg-control: rgba(255, 255, 255, 0.072);
    --lg-control-hover: rgba(255, 255, 255, 0.128);
    --lg-control-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.15), inset 0 0 0 0.5px rgba(255, 255, 255, 0.08), 0 2px 8px rgba(0, 0, 0, 0.18);
    --lg-card: rgba(255, 255, 255, 0.048);
    --lg-card-hover: rgba(255, 255, 255, 0.095);
    --lg-card-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.10), inset 0 0 0 0.5px rgba(255, 255, 255, 0.055), 0 4px 16px rgba(0, 0, 0, 0.22);
    --lg-hairline: rgba(255, 255, 255, 0.075);
    --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.08) 34%, rgba(255, 255, 255, 0.025) 68%, rgba(255, 255, 255, 0.15) 100%);
    --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.17) 0%, rgba(255, 255, 255, 0.085) 100%);
    --lg-lens-shadow: 0 2px 10px rgba(0, 0, 0, 0.36), inset 0 0.5px 0 rgba(255, 255, 255, 0.28), inset 0 0 0 0.5px rgba(255, 255, 255, 0.08);
    --lg-top-sheen: linear-gradient(180deg, rgba(255, 255, 255, 0.055) 0%, rgba(255, 255, 255, 0) 24%);
    --lg-specular-top: rgba(255, 255, 255, 0.22);
    --lg-text: rgba(255, 255, 255, 0.96);
    --lg-muted: rgba(235, 240, 252, 0.62);
    --lg-accent: #3B9EFF;
    --lg-accent-bg: linear-gradient(180deg, #2790FF 0%, #0D6EF2 100%);
    --lg-accent-hover: linear-gradient(180deg, #3A9BFF 0%, #1979FA 100%);
    --lg-accent-glow: rgba(13, 110, 242, 0.34);
    --lg-accent-soft: rgba(59, 158, 255, 0.14);
    --lg-accent-border: rgba(59, 158, 255, 0.34);
    --lg-hero-bg: linear-gradient(165deg, rgba(59, 158, 255, 0.085) 0%, rgba(255, 255, 255, 0.038) 48%, rgba(255, 255, 255, 0.022) 100%);
    --lg-ok: #30D158;
    --lg-warn: #FFD60A;
    --lg-err: #FF453A;
    --lg-shadow-pill: 0 12px 34px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.32);
    --lg-shadow-drawer: 0 34px 90px rgba(0, 0, 0, 0.74), 0 10px 28px rgba(0, 0, 0, 0.44);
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
      --lg-surface: rgba(246, 248, 255, 0.78);
      --lg-surface-elevated: rgba(252, 253, 255, 0.94);
      --lg-pill-bg: rgba(244, 246, 252, 0.82);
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
      --lg-accent-bg: linear-gradient(180deg, #1E88FF 0%, #0066E8 100%);
      --lg-accent-hover: linear-gradient(180deg, #107CF2 0%, #005AD0 100%);
      --lg-accent-glow: rgba(0, 122, 255, 0.24);
      --lg-accent-soft: rgba(0, 122, 255, 0.11);
      --lg-accent-border: rgba(0, 122, 255, 0.28);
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
