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
    backdrop-filter: blur(32px) saturate(210%);
    -webkit-backdrop-filter: blur(32px) saturate(210%);
    border: none;
    box-shadow: var(--lg-shadow-pill);
    color: var(--lg-text);
    touch-action: none;
    user-select: none;
    opacity: 0.94;
    transition:
      opacity 0.24s ease,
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
  .gpt-pill::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: radial-gradient(110px circle at var(--glint-x, 50%) var(--glint-y, 50%), var(--lg-glint), transparent 70%);
    opacity: 0;
    transition: opacity 0.22s ease;
    pointer-events: none;
    z-index: 0;
  }
  .gpt-pill:hover::after {
    opacity: 1;
  }

  .gpt-pill.docked {
    opacity: 0.72;
  }
  .gpt-pill.docked.side-right {
    right: 0;
    border-radius: 14px 0 0 14px;
    padding: 6px 5px 6px 7px;
  }
  .gpt-pill.docked.side-right::before {
    padding: 1px 0 1px 1px;
  }
  .gpt-pill.docked.side-left {
    left: 0;
    border-radius: 0 14px 14px 0;
    padding: 6px 7px 6px 5px;
  }
  .gpt-pill.docked.side-left::before {
    padding: 1px 1px 1px 0;
  }
  .gpt-pill.docked.translating {
    opacity: 0.98;
  }
  .gpt-pill.docked.scrolling {
    opacity: 0.20;
  }
  .gpt-pill.docked .gpt-pill-btn {
    flex-direction: column;
    gap: 4px;
    padding: 3px 2px;
    min-height: 34px;
    min-width: 18px;
  }
  .gpt-pill.docked .gpt-pill-label,
  .gpt-pill.docked .gpt-pill-gear {
    display: none;
  }
  .gpt-pill.expanded {
    opacity: 1;
    border-radius: 999px;
    padding: 4px 5px 4px 7px;
  }
  .gpt-pill.expanded .gpt-pill-glyph {
    display: none;
  }
  .gpt-pill.hidden {
    display: none;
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
    gap: 7px;
    padding: 5px 10px;
    border-radius: 999px;
    cursor: pointer;
    min-height: 30px;
    white-space: nowrap;
    transition: background 0.18s ease, transform 0.15s ease;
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
    color: var(--lg-muted);
    width: 30px;
    height: 30px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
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
    box-shadow: 0 0 8px var(--lg-accent);
    animation: gpt-pulse 1.15s infinite ease-in-out;
  }
  .gpt-dot.translated {
    background: var(--lg-ok);
    box-shadow: 0 0 7px rgba(48, 209, 88, 0.45);
  }
  .gpt-dot.original {
    background: var(--lg-warn);
    box-shadow: 0 0 7px rgba(255, 214, 10, 0.42);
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
`;
