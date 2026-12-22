export const TOKENS_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    --gpt-css-ready: 1;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    --lg-surface: #131418;
    --lg-surface-elevated: #191B21;
    --lg-pill-bg: #15171C;
    --lg-well: rgba(0, 0, 0, 0.34);
    --lg-well-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.42), inset 0 -0.5px 0 rgba(255, 255, 255, 0.10);
    --lg-control: linear-gradient(180deg, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0.045) 100%);
    --lg-control-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.08) 100%);
    --lg-control-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.17), 0 3px 10px rgba(0, 0, 0, 0.24);
    --lg-card: linear-gradient(180deg, rgba(255, 255, 255, 0.075) 0%, rgba(255, 255, 255, 0.032) 100%);
    --lg-card-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.115) 0%, rgba(255, 255, 255, 0.055) 100%);
    --lg-card-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.13), 0 6px 20px rgba(0, 0, 0, 0.26);
    --lg-hairline: rgba(255, 255, 255, 0.075);
    --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.09) 34%, rgba(255, 255, 255, 0.025) 68%, rgba(255, 255, 255, 0.13) 100%);
    --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.10) 100%);
    --lg-lens-shadow: 0 3px 12px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.30);
    --lg-top-sheen: radial-gradient(120% 45% at 50% 0%, rgba(255, 255, 255, 0.065) 0%, rgba(255, 255, 255, 0) 72%);
    --lg-specular-top: rgba(255, 255, 255, 0.22);
    --lg-text: rgba(247, 248, 250, 0.96);
    --lg-muted: rgba(188, 193, 206, 0.72);
    --lg-chip-text: rgba(232, 235, 242, 0.86);
    --lg-primary-bg: linear-gradient(180deg, #3A3E4A 0%, #272A34 100%);
    --lg-primary-hover: linear-gradient(180deg, #454A58 0%, #303440 100%);
    --lg-primary-fg: #F7F8FA;
    --lg-primary-shadow: 0 6px 18px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.26), inset 0 -1px 0 rgba(0, 0, 0, 0.32), inset 0 0 0 0.5px rgba(255, 255, 255, 0.14);
    --lg-accent: #E4E7EF;
    --lg-accent-bg: linear-gradient(180deg, #363A46 0%, #262933 100%);
    --lg-accent-hover: linear-gradient(180deg, #424654 0%, #303440 100%);
    --lg-accent-glow: rgba(255, 255, 255, 0.14);
    --lg-accent-soft: rgba(255, 255, 255, 0.10);
    --lg-accent-border: rgba(255, 255, 255, 0.22);
    --lg-hero-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.07) 0%, rgba(255, 255, 255, 0.028) 100%);
    --lg-switch-on: linear-gradient(180deg, #34D379 0%, #22B562 100%);
    --lg-switch-glow: rgba(46, 204, 113, 0.26);
    --lg-ok: #34D399;
    --lg-warn: #FBBF24;
    --lg-err: #F87171;
    --lg-shadow-pill: 0 12px 34px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.32);
    --lg-shadow-drawer: 0 34px 90px rgba(0, 0, 0, 0.72), 0 10px 28px rgba(0, 0, 0, 0.42);
    --lg-backdrop: rgba(8, 9, 12, 0.62);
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
      --lg-surface: #F6F7F9;
      --lg-surface-elevated: #FFFFFF;
      --lg-pill-bg: #F9FAFB;
      --lg-well: rgba(15, 18, 26, 0.055);
      --lg-well-shadow: inset 0 1.5px 3px rgba(15, 18, 26, 0.075), inset 0 -0.5px 0 rgba(255, 255, 255, 0.88);
      --lg-control: linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(244, 245, 248, 0.88) 100%);
      --lg-control-hover: linear-gradient(180deg, rgba(255, 255, 255, 1) 0%, rgba(248, 249, 251, 0.95) 100%);
      --lg-control-shadow: 0 2px 7px rgba(15, 18, 26, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.98);
      --lg-card: linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(248, 249, 251, 0.78) 100%);
      --lg-card-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(250, 251, 252, 0.90) 100%);
      --lg-card-shadow: 0 3px 10px rgba(15, 18, 26, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.96);
      --lg-hairline: rgba(15, 18, 26, 0.075);
      --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(255, 255, 255, 0.65) 36%, rgba(15, 18, 26, 0.08) 72%, rgba(255, 255, 255, 0.82) 100%);
      --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(246, 247, 250, 0.92) 100%);
      --lg-lens-shadow: 0 2px 8px rgba(15, 18, 26, 0.10), inset 0 1px 0 rgba(255, 255, 255, 1);
      --lg-top-sheen: radial-gradient(120% 45% at 50% 0%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0) 76%);
      --lg-specular-top: rgba(255, 255, 255, 0.88);
      --lg-text: rgba(17, 19, 24, 0.95);
      --lg-muted: rgba(82, 88, 102, 0.78);
      --lg-chip-text: rgba(30, 34, 44, 0.84);
      --lg-primary-bg: linear-gradient(180deg, #2D303A 0%, #1D1F27 100%);
      --lg-primary-hover: linear-gradient(180deg, #383C48 0%, #252832 100%);
      --lg-primary-fg: #FFFFFF;
      --lg-primary-shadow: 0 6px 18px rgba(15, 18, 26, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.18);
      --lg-accent: #1F222A;
      --lg-accent-bg: linear-gradient(180deg, #2F333E 0%, #1E2028 100%);
      --lg-accent-hover: linear-gradient(180deg, #3A3F4C 0%, #272A34 100%);
      --lg-accent-glow: rgba(15, 18, 26, 0.14);
      --lg-accent-soft: rgba(15, 18, 26, 0.08);
      --lg-accent-border: rgba(15, 18, 26, 0.18);
      --lg-hero-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.94) 0%, rgba(248, 249, 251, 0.84) 100%);
      --lg-switch-on: linear-gradient(180deg, #22B85E 0%, #189E4E 100%);
      --lg-switch-glow: rgba(24, 158, 78, 0.22);
      --lg-ok: #16A34A;
      --lg-warn: #D97706;
      --lg-err: #DC2626;
      --lg-shadow-pill: 0 8px 24px rgba(15, 18, 26, 0.14), 0 1px 4px rgba(15, 18, 26, 0.08), 0 0 0 0.5px rgba(15, 18, 26, 0.10);
      --lg-shadow-drawer: 0 24px 64px rgba(15, 18, 26, 0.16), 0 6px 18px rgba(15, 18, 26, 0.08);
      --lg-backdrop: rgba(15, 18, 26, 0.34);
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
  @keyframes gpt-progress-sweep-y {
    0% { transform: translateY(110%); }
    100% { transform: translateY(-260%); }
  }
  @keyframes gpt-panel-in {
    from { opacity: 0; transform: translateY(5px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes gpt-panel-out {
    from { opacity: 1; transform: translateY(0); }
    to { opacity: 0; transform: translateY(-4px); }
  }
  @keyframes gpt-pop-in {
    from { opacity: 0; transform: scale(0.96) translateY(-5px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes gpt-pop-out {
    from { opacity: 1; transform: scale(1) translateY(0); }
    to { opacity: 0; transform: scale(0.96) translateY(-4px); }
  }
  @keyframes gpt-fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes gpt-fade-out {
    from { opacity: 1; }
    to { opacity: 0; }
  }
  @keyframes gpt-drawer-in {
    from { opacity: 0; transform: translateY(14px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes gpt-drawer-out {
    from { opacity: 1; transform: translateY(0) scale(1); }
    to { opacity: 0; transform: translateY(12px) scale(0.97); }
  }
  @keyframes gpt-sheet-in {
    from { opacity: 0; transform: translateY(28px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes gpt-sheet-out {
    from { opacity: 1; transform: translateY(0); }
    to { opacity: 0; transform: translateY(32px); }
  }
  @keyframes gpt-toast-in {
    from { opacity: 0; transform: translateX(-50%) translateY(10px) scale(0.95); }
    to { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
  }
  @keyframes gpt-toast-out {
    from { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
    to { opacity: 0; transform: translateX(-50%) translateY(8px) scale(0.96); }
  }
`;
