export const TOKENS_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    --gpt-css-ready: 1;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    --lg-surface: #12141E;
    --lg-surface-elevated: #171A27;
    --lg-pill-bg: #141724;
    --lg-well: rgba(0, 0, 0, 0.34);
    --lg-well-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.42), inset 0 -0.5px 0 rgba(255, 255, 255, 0.10);
    --lg-control: linear-gradient(180deg, rgba(255, 255, 255, 0.125) 0%, rgba(255, 255, 255, 0.055) 100%);
    --lg-control-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.185) 0%, rgba(255, 255, 255, 0.095) 100%);
    --lg-control-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.19), 0 3px 10px rgba(0, 0, 0, 0.24);
    --lg-card: linear-gradient(180deg, rgba(255, 255, 255, 0.075) 0%, rgba(255, 255, 255, 0.032) 100%);
    --lg-card-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.115) 0%, rgba(255, 255, 255, 0.055) 100%);
    --lg-card-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.13), 0 6px 20px rgba(0, 0, 0, 0.26);
    --lg-hairline: rgba(255, 255, 255, 0.075);
    --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.30) 0%, rgba(180, 192, 255, 0.12) 34%, rgba(255, 255, 255, 0.03) 68%, rgba(255, 255, 255, 0.16) 100%);
    --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.10) 100%);
    --lg-lens-shadow: 0 3px 12px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.30);
    --lg-top-sheen: radial-gradient(120% 48% at 50% 0%, rgba(124, 138, 255, 0.13) 0%, rgba(156, 114, 255, 0.045) 42%, rgba(255, 255, 255, 0) 74%);
    --lg-specular-top: rgba(255, 255, 255, 0.22);
    --lg-text: rgba(248, 250, 255, 0.96);
    --lg-muted: rgba(194, 202, 224, 0.72);
    --lg-chip-text: rgba(236, 240, 255, 0.86);
    --lg-primary-bg: radial-gradient(85% 65% at 50% 0%, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(135deg, #5663E8 0%, #4A43C8 55%, #6144C9 100%);
    --lg-primary-hover: radial-gradient(85% 65% at 50% 0%, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(135deg, #6471F2 0%, #564FD8 55%, #6F51DA 100%);
    --lg-primary-fg: #FFFFFF;
    --lg-primary-shadow: 0 8px 24px -4px rgba(78, 70, 212, 0.52), 0 2px 6px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(0, 0, 0, 0.22);
    --lg-accent: #A5B4FC;
    --lg-accent-bg: radial-gradient(90% 70% at 50% 0%, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(135deg, rgba(94, 108, 242, 0.78) 0%, rgba(79, 70, 229, 0.72) 100%);
    --lg-accent-hover: radial-gradient(90% 70% at 50% 0%, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(135deg, rgba(108, 122, 250, 0.86) 0%, rgba(92, 82, 238, 0.80) 100%);
    --lg-accent-glow: rgba(99, 102, 241, 0.34);
    --lg-accent-soft: rgba(114, 126, 248, 0.16);
    --lg-accent-border: rgba(156, 168, 255, 0.36);
    --lg-hero-bg: radial-gradient(110% 80% at 15% 0%, rgba(114, 126, 248, 0.15) 0%, rgba(140, 104, 248, 0.05) 45%, rgba(255, 255, 255, 0.025) 100%);
    --lg-switch-on: linear-gradient(180deg, #34D379 0%, #22B562 100%);
    --lg-switch-glow: rgba(46, 204, 113, 0.28);
    --lg-ok: #34D399;
    --lg-warn: #FBBF24;
    --lg-err: #F87171;
    --lg-shadow-pill: 0 12px 34px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.32);
    --lg-shadow-drawer: 0 34px 90px rgba(0, 0, 0, 0.72), 0 10px 28px rgba(0, 0, 0, 0.42);
    --lg-backdrop: rgba(6, 7, 12, 0.62);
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
      --lg-surface: #F7F8FC;
      --lg-surface-elevated: #FFFFFF;
      --lg-pill-bg: #F9FAFE;
      --lg-well: rgba(15, 23, 42, 0.055);
      --lg-well-shadow: inset 0 1.5px 3px rgba(15, 23, 42, 0.075), inset 0 -0.5px 0 rgba(255, 255, 255, 0.88);
      --lg-control: linear-gradient(180deg, rgba(255, 255, 255, 0.94) 0%, rgba(244, 246, 255, 0.80) 100%);
      --lg-control-hover: linear-gradient(180deg, rgba(255, 255, 255, 1) 0%, rgba(248, 250, 255, 0.92) 100%);
      --lg-control-shadow: 0 2px 7px rgba(15, 23, 42, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.98);
      --lg-card: linear-gradient(180deg, rgba(255, 255, 255, 0.84) 0%, rgba(248, 250, 255, 0.66) 100%);
      --lg-card-hover: linear-gradient(180deg, rgba(255, 255, 255, 0.94) 0%, rgba(250, 251, 255, 0.82) 100%);
      --lg-card-shadow: 0 3px 10px rgba(15, 23, 42, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.96);
      --lg-hairline: rgba(15, 23, 42, 0.075);
      --lg-rim-grad: linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(255, 255, 255, 0.65) 36%, rgba(15, 23, 42, 0.08) 72%, rgba(255, 255, 255, 0.82) 100%);
      --lg-lens-bg: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(246, 247, 252, 0.90) 100%);
      --lg-lens-shadow: 0 2px 8px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 1);
      --lg-top-sheen: radial-gradient(120% 48% at 50% 0%, rgba(99, 102, 241, 0.10) 0%, rgba(255, 255, 255, 0.36) 45%, rgba(255, 255, 255, 0) 76%);
      --lg-specular-top: rgba(255, 255, 255, 0.88);
      --lg-text: rgba(17, 19, 24, 0.95);
      --lg-muted: rgba(82, 88, 108, 0.78);
      --lg-chip-text: rgba(30, 36, 54, 0.82);
      --lg-primary-bg: radial-gradient(85% 65% at 50% 0%, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(135deg, #525FE1 0%, #453EC2 55%, #5C40C4 100%);
      --lg-primary-hover: radial-gradient(85% 65% at 50% 0%, rgba(255, 255, 255, 0.30) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(135deg, #5E6BEB 0%, #5048CF 55%, #684BD0 100%);
      --lg-primary-fg: #FFFFFF;
      --lg-primary-shadow: 0 6px 20px -2px rgba(69, 62, 194, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.28);
      --lg-accent: #4F46E5;
      --lg-accent-bg: radial-gradient(90% 70% at 50% 0%, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(135deg, #525FE1 0%, #453EC2 100%);
      --lg-accent-hover: radial-gradient(90% 70% at 50% 0%, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0) 100%), linear-gradient(135deg, #5E6BEB 0%, #5048CF 100%);
      --lg-accent-glow: rgba(79, 70, 229, 0.22);
      --lg-accent-soft: rgba(79, 70, 229, 0.10);
      --lg-accent-border: rgba(79, 70, 229, 0.28);
      --lg-hero-bg: radial-gradient(110% 80% at 15% 0%, rgba(99, 102, 241, 0.10) 0%, rgba(255, 255, 255, 0.86) 55%, rgba(248, 249, 253, 0.74) 100%);
      --lg-switch-on: linear-gradient(180deg, #22B85E 0%, #189E4E 100%);
      --lg-switch-glow: rgba(24, 158, 78, 0.22);
      --lg-ok: #16A34A;
      --lg-warn: #D97706;
      --lg-err: #DC2626;
      --lg-shadow-pill: 0 8px 24px rgba(15, 23, 42, 0.14), 0 1px 4px rgba(15, 23, 42, 0.08), 0 0 0 0.5px rgba(15, 23, 42, 0.10);
      --lg-shadow-drawer: 0 24px 64px rgba(15, 23, 42, 0.16), 0 6px 18px rgba(15, 23, 42, 0.08);
      --lg-backdrop: rgba(15, 23, 42, 0.36);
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
  @keyframes gpt-fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes gpt-drawer-in {
    from { opacity: 0; transform: translateY(14px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes gpt-sheet-in {
    from { opacity: 0; transform: translateY(28px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
