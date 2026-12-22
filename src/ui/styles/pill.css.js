export const PILL_CSS = `
  /* Floating Liquid Glass Capsule & Edge Tab */
  .gpt-pill {
    position: fixed;
    z-index: 1;
    pointer-events: auto;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px;
    border-radius: 999px;
    background: var(--lg-top-sheen), var(--lg-pill-bg);
    border: none;
    box-shadow: var(--lg-shadow-pill);
    color: var(--lg-text);
    touch-action: none;
    user-select: none;
    opacity: 0.96;
    visibility: visible;
    transition:
      opacity 0.24s ease,
      visibility 0.24s ease,
      left 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      right 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      border-radius 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      padding 0.24s cubic-bezier(0.22, 1, 0.36, 1),
      transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-pill::before {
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
    z-index: 2;
  }

  .gpt-pill.docked {
    opacity: 0.78;
  }
  .gpt-pill.docked.side-right {
    right: 0;
    border-radius: 14px 0 0 14px;
    padding: 6px calc(5px + env(safe-area-inset-right, 0px)) 6px 8px;
  }
  .gpt-pill.docked.side-right::before {
    padding: 1px 0 1px 1px;
  }
  .gpt-pill.docked.side-left {
    left: 0;
    border-radius: 0 14px 14px 0;
    padding: 6px 8px 6px calc(5px + env(safe-area-inset-left, 0px));
  }
  .gpt-pill.docked.side-left::before {
    padding: 1px 1px 1px 0;
  }
  .gpt-pill.docked.translating {
    opacity: 0.98;
  }
  .gpt-pill.docked.scrolling {
    opacity: 0.22;
  }
  .gpt-pill.docked .gpt-pill-btn {
    flex-direction: column;
    gap: 0;
    padding: 4px 2px;
    min-height: 40px;
    min-width: 24px;
  }
  .gpt-pill.docked .gpt-pill-glyph {
    margin-top: 4px;
  }
  .gpt-pill.docked .gpt-pill-label {
    max-width: 0;
    max-height: 0;
    margin: 0;
    opacity: 0;
    transform: translateX(-4px);
    pointer-events: none;
  }
  .gpt-pill.docked .gpt-pill-gear {
    width: 0;
    height: 0;
    margin-left: -4px;
    opacity: 0;
    transform: scale(0.65);
    box-shadow: none;
    overflow: hidden;
    pointer-events: none;
  }
  .gpt-pill.expanded {
    opacity: 1;
    border-radius: 999px;
    padding: 4px 5px 4px 7px;
  }
  .gpt-pill.expanded .gpt-pill-glyph {
    width: 0;
    height: 0;
    margin: 0;
    opacity: 0;
    transform: scale(0.6);
    overflow: hidden;
    pointer-events: none;
  }
  .gpt-pill.expanded .gpt-pill-label {
    margin-left: 7px;
  }
  .gpt-pill.hidden {
    opacity: 0;
    visibility: hidden;
    transform: scale(0.84);
    pointer-events: none;
  }

  .gpt-pill-glyph {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    color: var(--lg-text);
    opacity: 0.92;
    transition:
      opacity 0.18s ease,
      transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      width 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      margin 0.2s ease;
  }
  .gpt-pill-label {
    display: inline-block;
    max-width: 180px;
    max-height: 24px;
    overflow: hidden;
    opacity: 1;
    transform: translateX(0);
    transition:
      max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1),
      max-height 0.2s ease,
      opacity 0.18s ease,
      transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      margin 0.2s ease;
  }
  .gpt-pill.translating .gpt-pill-glyph svg {
    animation: gpt-spin 1.1s linear infinite;
  }

  .gpt-pill-btn {
    position: relative;
    z-index: 1;
    appearance: none;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: -0.01em;
    display: inline-flex;
    align-items: center;
    gap: 0;
    padding: 5px 10px;
    border-radius: 999px;
    cursor: pointer;
    min-height: 30px;
    white-space: nowrap;
    transition: background 0.18s ease, transform 0.15s ease, padding 0.24s cubic-bezier(0.22, 1, 0.36, 1), min-height 0.22s ease, min-width 0.22s ease;
  }
  .gpt-pill-btn:hover {
    background: var(--lg-well);
  }
  .gpt-pill-btn:active {
    background: var(--lg-well);
    transform: scale(0.96);
  }

  .gpt-pill-gear {
    position: relative;
    z-index: 1;
    appearance: none;
    border: 0;
    background: var(--lg-well);
    box-shadow: inset 0 0 0 0.5px var(--lg-hairline);
    color: var(--lg-muted);
    width: 30px;
    height: 30px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition:
      background 0.18s ease,
      color 0.18s ease,
      transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
      width 0.24s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.2s ease,
      opacity 0.18s ease,
      margin 0.24s ease;
  }
  .gpt-pill-gear:hover {
    background: var(--lg-card-hover);
    color: var(--lg-text);
  }
  .gpt-pill-gear:active {
    transform: scale(0.91);
  }

  .gpt-dot {
    width: 7.5px;
    height: 7.5px;
    border-radius: 50%;
    background: var(--lg-muted);
    flex-shrink: 0;
    transition: background 0.2s ease, box-shadow 0.2s ease;
  }
  .gpt-dot.translating {
    background: var(--lg-accent);
    box-shadow: 0 0 8px var(--lg-accent-glow);
    animation: gpt-pulse 1.15s infinite ease-in-out;
  }
  .gpt-dot.translated {
    background: var(--lg-ok);
    box-shadow: 0 0 7px rgba(52, 211, 153, 0.42);
  }
  .gpt-dot.original {
    background: var(--lg-warn);
    box-shadow: 0 0 7px rgba(251, 191, 36, 0.40);
  }

  .gpt-pill-progress {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2.5px;
    background: transparent;
    opacity: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 3;
    transition: opacity 0.2s ease;
  }
  .gpt-pill.translating .gpt-pill-progress {
    opacity: 1;
  }
  .gpt-pill-progress-fill {
    height: 100%;
    width: 0%;
    border-radius: 999px;
    background: var(--lg-accent);
    transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-pill-progress-fill.indeterminate {
    width: 42%;
    animation: gpt-progress-sweep 1.25s infinite ease-in-out;
  }

  /* Docked edge tab: vertical bottom-to-top progress along the flat screen edge */
  .gpt-pill.docked .gpt-pill-progress {
    top: 0;
    bottom: 0;
    width: 2.5px;
    height: auto;
  }
  .gpt-pill.docked.side-right .gpt-pill-progress {
    right: 0;
    left: auto;
  }
  .gpt-pill.docked.side-left .gpt-pill-progress {
    left: 0;
    right: auto;
  }
  .gpt-pill.docked .gpt-pill-progress-fill {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100% !important;
    height: var(--gpt-progress, 0%);
    transition: height 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-pill.docked .gpt-pill-progress-fill.indeterminate {
    width: 100% !important;
    height: 42%;
    animation: gpt-progress-sweep-y 1.25s infinite ease-in-out;
  }
`;
