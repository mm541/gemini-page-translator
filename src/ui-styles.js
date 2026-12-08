export const UI_CSS = `
  :host {
    all: initial;
    display: block;
    color-scheme: dark;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    --lg-surface: rgba(18, 22, 34, 0.74);
    --lg-surface-elevated: rgba(28, 34, 52, 0.78);
    --lg-well: rgba(8, 11, 20, 0.44);
    --lg-card: rgba(255, 255, 255, 0.045);
    --lg-tab-active: rgba(255, 255, 255, 0.14);
    --lg-hover: rgba(255, 255, 255, 0.09);
    --lg-border: rgba(255, 255, 255, 0.19);
    --lg-border-subtle: rgba(255, 255, 255, 0.10);
    --lg-border-active: rgba(124, 179, 255, 0.56);
    --lg-specular-top: rgba(255, 255, 255, 0.34);
    --lg-specular-bottom: rgba(255, 255, 255, 0.07);
    --lg-sheen: linear-gradient(155deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.03) 36%, rgba(255, 255, 255, 0) 64%, rgba(255, 255, 255, 0.06) 100%);
    --lg-text: #f4f7ff;
    --lg-muted: #9aa8c4;
    --lg-accent: #7cb3ff;
    --lg-accent-grad: linear-gradient(135deg, #4f8dff 0%, #7d6dff 100%);
    --lg-accent-glow: rgba(102, 152, 255, 0.36);
    --lg-ok: #34d399;
    --lg-warn: #fbbf24;
    --lg-err: #fb7185;
    --lg-shadow-pill: 0 12px 32px rgba(0, 0, 0, 0.42), 0 2px 8px rgba(0, 0, 0, 0.24), inset 0 1px 0.5px var(--lg-specular-top), inset 0 -1px 1px var(--lg-specular-bottom);
    --lg-shadow-drawer: 0 28px 72px rgba(0, 0, 0, 0.58), 0 8px 24px rgba(0, 0, 0, 0.35), inset 0 1px 0.5px var(--lg-specular-top), inset 0 -1px 1px var(--lg-specular-bottom);
    --lg-shadow-tab: 0 4px 12px rgba(0, 0, 0, 0.28), inset 0 1px 0.5px rgba(255, 255, 255, 0.28);
    --lg-backdrop: rgba(4, 7, 15, 0.48);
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
      --lg-surface: rgba(246, 248, 254, 0.78);
      --lg-surface-elevated: rgba(255, 255, 255, 0.84);
      --lg-well: rgba(15, 23, 42, 0.06);
      --lg-card: rgba(255, 255, 255, 0.54);
      --lg-tab-active: rgba(255, 255, 255, 0.92);
      --lg-hover: rgba(15, 23, 42, 0.055);
      --lg-border: rgba(15, 23, 42, 0.11);
      --lg-border-subtle: rgba(15, 23, 42, 0.07);
      --lg-border-active: rgba(37, 99, 235, 0.42);
      --lg-specular-top: rgba(255, 255, 255, 0.96);
      --lg-specular-bottom: rgba(15, 23, 42, 0.05);
      --lg-sheen: linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.18) 38%, rgba(255, 255, 255, 0) 68%, rgba(255, 255, 255, 0.32) 100%);
      --lg-text: #0f172a;
      --lg-muted: #55637c;
      --lg-accent: #2563eb;
      --lg-accent-grad: linear-gradient(135deg, #2b6dff 0%, #635bff 100%);
      --lg-accent-glow: rgba(59, 114, 246, 0.28);
      --lg-ok: #059669;
      --lg-warn: #d97706;
      --lg-err: #e11d48;
      --lg-shadow-pill: 0 12px 30px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(15, 23, 42, 0.08), inset 0 1px 0.5px var(--lg-specular-top), inset 0 -1px 1px var(--lg-specular-bottom);
      --lg-shadow-drawer: 0 26px 64px rgba(15, 23, 42, 0.20), 0 6px 20px rgba(15, 23, 42, 0.10), inset 0 1px 0.5px var(--lg-specular-top), inset 0 -1px 1px var(--lg-specular-bottom);
      --lg-shadow-tab: 0 3px 10px rgba(15, 23, 42, 0.09), inset 0 1px 0.5px rgba(255, 255, 255, 0.98);
      --lg-backdrop: rgba(15, 23, 42, 0.28);
    }
  }

  * {
    box-sizing: border-box;
    -webkit-tap-highlight-color: transparent;
  }

  /* Floating Liquid Glass Capsule / Edge Tab */
  .gpt-pill {
    position: fixed;
    z-index: 1;
    pointer-events: auto;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 5px;
    border-radius: 999px;
    background: var(--lg-sheen), var(--lg-surface);
    backdrop-filter: blur(26px) saturate(190%);
    -webkit-backdrop-filter: blur(26px) saturate(190%);
    border: 1px solid var(--lg-border);
    box-shadow: var(--lg-shadow-pill);
    color: var(--lg-text);
    touch-action: none;
    user-select: none;
    opacity: 0.88;
    transition:
      opacity 0.24s ease,
      left 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      right 0.28s cubic-bezier(0.22, 1, 0.36, 1),
      border-radius 0.26s cubic-bezier(0.22, 1, 0.36, 1),
      padding 0.24s cubic-bezier(0.22, 1, 0.36, 1),
      border-color 0.22s ease,
      transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-pill.docked {
    opacity: 0.56;
  }
  .gpt-pill.docked.side-right {
    right: 0;
    border-radius: 16px 0 0 16px;
    border-right: 0;
    padding: 7px 6px 7px 8px;
  }
  .gpt-pill.docked.side-left {
    left: 0;
    border-radius: 0 16px 16px 0;
    border-left: 0;
    padding: 7px 8px 7px 6px;
  }
  .gpt-pill.docked.translating {
    opacity: 0.94;
    border-color: var(--lg-border-active);
  }
  .gpt-pill.docked.scrolling {
    opacity: 0.20;
  }
  .gpt-pill.docked .gpt-pill-btn {
    flex-direction: column;
    gap: 4px;
    padding: 3px 2px;
    min-height: 36px;
    min-width: 20px;
  }
  .gpt-pill.docked .gpt-pill-label,
  .gpt-pill.docked .gpt-pill-gear {
    display: none;
  }
  .gpt-pill.expanded {
    opacity: 1;
    border-radius: 999px;
    padding: 5px 6px 5px 7px;
    border-color: var(--lg-border-active);
  }
  .gpt-pill.expanded .gpt-pill-glyph {
    display: none;
  }
  .gpt-pill:hover,
  .gpt-pill.active {
    border-color: var(--lg-border-active);
  }
  .gpt-pill.hidden {
    display: none;
  }

  .gpt-pill-glyph {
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
    padding: 6px 10px;
    border-radius: 999px;
    cursor: pointer;
    min-height: 32px;
    white-space: nowrap;
    transition: background 0.18s ease, transform 0.15s ease;
  }
  .gpt-pill-btn:hover {
    background: var(--lg-hover);
  }
  .gpt-pill-btn:active {
    background: var(--lg-hover);
    transform: scale(0.97);
  }

  .gpt-pill-gear {
    appearance: none;
    border: 1px solid var(--lg-border-subtle);
    background: var(--lg-card);
    color: var(--lg-muted);
    width: 32px;
    height: 32px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
  }
  .gpt-pill-gear:hover {
    background: var(--lg-hover);
    color: var(--lg-text);
  }
  .gpt-pill-gear:active {
    transform: scale(0.92);
  }

  .gpt-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--lg-muted);
    flex-shrink: 0;
    transition: background 0.2s ease, box-shadow 0.2s ease;
  }
  .gpt-dot.translating {
    background: var(--lg-accent);
    box-shadow: 0 0 10px var(--lg-accent);
    animation: gpt-pulse 1.15s infinite ease-in-out;
  }
  .gpt-dot.translated {
    background: var(--lg-ok);
    box-shadow: 0 0 8px rgba(52, 211, 153, 0.45);
  }
  .gpt-dot.original {
    background: var(--lg-warn);
    box-shadow: 0 0 8px rgba(251, 191, 36, 0.42);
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
    transition: opacity 0.2s ease;
  }
  .gpt-pill.translating .gpt-pill-progress {
    opacity: 1;
  }
  .gpt-pill-progress-fill {
    height: 100%;
    width: 0%;
    border-radius: 999px;
    background: var(--lg-accent-grad);
    transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-pill-progress-fill.indeterminate {
    width: 42%;
    animation: gpt-progress-sweep 1.25s infinite ease-in-out;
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

  /* Animated Liquid Glass Backdrop & Drawer / Bottom Sheet */
  .gpt-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2;
    background: var(--lg-backdrop);
    backdrop-filter: blur(8px) saturate(130%);
    -webkit-backdrop-filter: blur(8px) saturate(130%);
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    transition: opacity 0.24s ease, visibility 0.24s ease;
  }
  .gpt-backdrop.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }
  .gpt-drawer {
    position: relative;
    width: 100%;
    max-width: 480px;
    max-height: 86vh;
    background: var(--lg-sheen), var(--lg-surface);
    backdrop-filter: blur(32px) saturate(200%);
    -webkit-backdrop-filter: blur(32px) saturate(200%);
    color: var(--lg-text);
    border: 1px solid var(--lg-border);
    border-radius: 26px;
    box-shadow: var(--lg-shadow-drawer);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-size: 14px;
    transform: translateY(14px) scale(0.97);
    opacity: 0;
    transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease;
  }
  .gpt-backdrop.open .gpt-drawer {
    transform: translateY(0) scale(1);
    opacity: 1;
  }

  .gpt-grabber-wrap {
    display: none;
    justify-content: center;
    padding: 9px 0 2px;
    flex-shrink: 0;
  }
  .gpt-grabber {
    width: 38px;
    height: 4px;
    border-radius: 999px;
    background: var(--lg-border);
  }

  @media (max-width: 640px) {
    .gpt-backdrop {
      align-items: flex-end;
      padding: 0;
    }
    .gpt-drawer {
      max-width: 100%;
      max-height: 88vh;
      border-radius: 28px 28px 0 0;
      border-bottom: 0;
      padding-bottom: env(safe-area-inset-bottom, 0px);
      transform: translateY(36px);
    }
    .gpt-grabber-wrap {
      display: flex;
    }
  }

  /* Header, Brand Emblem & Status Chip */
  .gpt-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px 12px;
  }
  .gpt-title-group {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .gpt-brand-badge {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--lg-accent-grad);
    color: #ffffff;
    box-shadow: 0 4px 14px var(--lg-accent-glow), inset 0 1px 0.5px rgba(255, 255, 255, 0.45);
  }
  .gpt-title-stack {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
  }
  .gpt-title {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.015em;
    line-height: 1.2;
    color: var(--lg-text);
  }
  .gpt-status-chip {
    appearance: none;
    border: 1px solid var(--lg-border-subtle);
    background: var(--lg-card);
    color: var(--lg-muted);
    font: inherit;
    font-size: 11px;
    font-weight: 600;
    line-height: 1;
    padding: 3px 8px;
    border-radius: 999px;
    cursor: pointer;
    transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
  }
  .gpt-status-chip:hover {
    background: var(--lg-hover);
    color: var(--lg-text);
  }
  .gpt-status-chip.warn {
    color: var(--lg-warn);
    border-color: rgba(251, 191, 36, 0.38);
    background: rgba(251, 191, 36, 0.10);
  }

  .gpt-close {
    appearance: none;
    border: 1px solid var(--lg-border-subtle);
    background: var(--lg-card);
    color: var(--lg-muted);
    width: 32px;
    height: 32px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.18s ease, color 0.18s ease, transform 0.16s ease;
  }
  .gpt-close:hover {
    background: var(--lg-hover);
    color: var(--lg-text);
  }
  .gpt-close:active {
    transform: scale(0.92);
  }

  /* Segmented Glass Tabs */
  .gpt-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
    margin: 0 16px 4px;
    padding: 4px;
    border-radius: 14px;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    flex-shrink: 0;
  }
  .gpt-tab {
    appearance: none;
    border: 1px solid transparent;
    background: transparent;
    color: var(--lg-muted);
    padding: 7px 6px;
    border-radius: 10px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .gpt-tab:hover {
    color: var(--lg-text);
  }
  .gpt-tab.active {
    background: var(--lg-tab-active);
    color: var(--lg-text);
    border-color: var(--lg-border);
    box-shadow: var(--lg-shadow-tab);
  }

  /* Body & Custom Scrollbar */
  .gpt-body {
    padding: 12px 16px 18px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scrollbar-color: var(--lg-border) transparent;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .gpt-body::-webkit-scrollbar {
    width: 6px;
  }
  .gpt-body::-webkit-scrollbar-track {
    background: transparent;
  }
  .gpt-body::-webkit-scrollbar-thumb {
    background: var(--lg-border);
    border-radius: 999px;
  }

  .gpt-panel {
    display: none;
    flex-direction: column;
    gap: 13px;
  }
  .gpt-panel.active {
    display: flex;
  }
  .gpt-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .gpt-row-inline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .gpt-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--lg-muted);
    text-transform: uppercase;
    letter-spacing: 0.055em;
  }

  /* Inputs, Wrapped Selects & Textareas */
  .gpt-select-wrap {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
  }
  .gpt-select-chevron {
    position: absolute;
    right: 11px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    color: var(--lg-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .gpt-input,
  .gpt-select,
  .gpt-textarea {
    width: 100%;
    background: var(--lg-well);
    color: var(--lg-text);
    border: 1px solid var(--lg-border-subtle);
    border-radius: 12px;
    padding: 10px 12px;
    font: inherit;
    font-size: 14px;
    outline: none;
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.08);
    transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
  }
  .gpt-select {
    appearance: none;
    -webkit-appearance: none;
    padding-right: 34px;
    cursor: pointer;
  }
  .gpt-input::placeholder,
  .gpt-textarea::placeholder {
    color: var(--lg-muted);
    opacity: 0.72;
  }
  .gpt-input:focus,
  .gpt-select:focus,
  .gpt-textarea:focus {
    border-color: var(--lg-accent);
    box-shadow: 0 0 0 3px var(--lg-accent-glow);
  }
  .gpt-textarea {
    min-height: 92px;
    resize: vertical;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    line-height: 1.48;
  }

  /* Buttons */
  .gpt-btn-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
  }
  .gpt-btn {
    appearance: none;
    border: 1px solid var(--lg-border);
    background: var(--lg-card);
    color: var(--lg-text);
    border-radius: 13px;
    padding: 10px 14px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    min-height: 41px;
    flex: 1;
    text-align: center;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    box-shadow: inset 0 1px 0.5px var(--lg-specular-top);
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.15s ease, box-shadow 0.18s ease;
  }
  .gpt-btn:hover {
    background: var(--lg-hover);
  }
  .gpt-btn:active {
    transform: scale(0.985);
  }
  .gpt-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    transform: none;
  }
  .gpt-btn.primary {
    background: var(--lg-accent-grad);
    border-color: rgba(255, 255, 255, 0.24);
    color: #ffffff;
    box-shadow: 0 8px 22px var(--lg-accent-glow), inset 0 1px 0.5px rgba(255, 255, 255, 0.42);
  }
  .gpt-btn.primary:hover {
    filter: brightness(1.06);
    background: var(--lg-accent-grad);
  }
  .gpt-btn.danger {
    background: rgba(244, 63, 94, 0.14);
    border-color: rgba(244, 63, 94, 0.34);
    color: var(--lg-err);
    box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.12);
  }
  .gpt-btn.danger:hover {
    background: rgba(244, 63, 94, 0.22);
  }
  .gpt-btn.sm {
    flex: 0 0 auto;
    min-height: 33px;
    padding: 6px 11px;
    font-size: 12px;
    border-radius: 10px;
  }

  .gpt-icon-btn {
    appearance: none;
    border: 1px solid var(--lg-border-subtle);
    background: var(--lg-card);
    color: var(--lg-text);
    width: 30px;
    height: 30px;
    border-radius: 9px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: inset 0 1px 0.5px var(--lg-specular-top);
    transition: background 0.16s ease, color 0.16s ease, transform 0.14s ease;
  }
  .gpt-icon-btn:hover:not(:disabled) {
    background: var(--lg-hover);
  }
  .gpt-icon-btn:active:not(:disabled) {
    transform: scale(0.92);
  }
  .gpt-icon-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
  .gpt-icon-btn.danger {
    background: rgba(244, 63, 94, 0.14);
    border-color: rgba(244, 63, 94, 0.30);
    color: var(--lg-err);
  }

  /* Segmented Control */
  .gpt-seg {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
    gap: 4px;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    padding: 4px;
    border-radius: 13px;
  }
  .gpt-seg-btn {
    appearance: none;
    border: 1px solid transparent;
    background: transparent;
    color: var(--lg-muted);
    padding: 7px 6px;
    border-radius: 9px;
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
  }
  .gpt-seg-btn:hover {
    color: var(--lg-text);
  }
  .gpt-seg-btn.active {
    background: var(--lg-tab-active);
    color: var(--lg-text);
    border-color: var(--lg-border);
    box-shadow: var(--lg-shadow-tab);
  }

  /* Custom Liquid Glass Pill Toggle Switch */
  .gpt-switch {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    background: var(--lg-card);
    border: 1px solid var(--lg-border-subtle);
    border-radius: 14px;
    cursor: pointer;
    transition: background 0.18s ease, border-color 0.18s ease;
  }
  .gpt-switch:hover {
    background: var(--lg-hover);
  }
  .gpt-switch-text {
    font-size: 13px;
    font-weight: 500;
    color: var(--lg-text);
    line-height: 1.35;
  }
  .gpt-switch-input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
    pointer-events: none;
  }
  .gpt-toggle-track {
    width: 44px;
    height: 26px;
    border-radius: 999px;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    position: relative;
    flex-shrink: 0;
    transition: background 0.24s ease, border-color 0.24s ease, box-shadow 0.24s ease;
  }
  .gpt-toggle-thumb {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    position: absolute;
    top: 2px;
    left: 2px;
    background: #ffffff;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28), inset 0 1px 0.5px rgba(255, 255, 255, 0.92);
    transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-switch-input:checked + .gpt-toggle-track {
    background: var(--lg-accent-grad);
    border-color: rgba(255, 255, 255, 0.25);
    box-shadow: 0 0 14px var(--lg-accent-glow);
  }
  .gpt-switch-input:checked + .gpt-toggle-track .gpt-toggle-thumb {
    transform: translateX(18px);
  }
  .gpt-switch-input:focus-visible + .gpt-toggle-track {
    box-shadow: 0 0 0 2px var(--lg-accent);
  }

  /* Hints, Cards & Quota Progress Bars */
  .gpt-hint {
    font-size: 12px;
    color: var(--lg-muted);
    line-height: 1.45;
  }
  .gpt-error-hint {
    font-size: 11px;
    color: var(--lg-err);
    line-height: 1.4;
  }
  .gpt-card-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .gpt-card {
    background: var(--lg-card);
    border: 1px solid var(--lg-border-subtle);
    border-radius: 14px;
    padding: 11px 12px;
    font-size: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    box-shadow: inset 0 1px 0.5px var(--lg-specular-top);
  }
  .gpt-quota-item {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .gpt-quota-bar {
    height: 4px;
    width: 100%;
    border-radius: 999px;
    background: var(--lg-well);
    overflow: hidden;
  }
  .gpt-quota-fill {
    height: 100%;
    border-radius: 999px;
    background: var(--lg-ok);
    transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-quota-fill.ok {
    background: var(--lg-ok);
  }
  .gpt-quota-fill.warn {
    background: var(--lg-warn);
  }
  .gpt-quota-fill.err {
    background: var(--lg-err);
  }

  .gpt-badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    background: rgba(124, 179, 255, 0.16);
    color: var(--lg-accent);
  }
  .gpt-badge.ok {
    background: rgba(52, 211, 153, 0.16);
    color: var(--lg-ok);
  }
  .gpt-badge.warn {
    background: rgba(251, 191, 36, 0.18);
    color: var(--lg-warn);
  }
  .gpt-badge.err {
    background: rgba(251, 113, 133, 0.18);
    color: var(--lg-err);
  }

  /* Model Chain Rows */
  .gpt-model-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--lg-card);
    border: 1px solid var(--lg-border-subtle);
    border-radius: 13px;
    padding: 8px 10px;
    font-size: 13px;
    box-shadow: inset 0 1px 0.5px var(--lg-specular-top);
  }
  .gpt-model-info {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .gpt-step-num {
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    color: var(--lg-muted);
    font-size: 11px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .gpt-model-id {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    color: var(--lg-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Floating Liquid Glass Toast */
  .gpt-toast {
    position: fixed;
    z-index: 3;
    left: 50%;
    bottom: calc(20px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%) translateY(20px) scale(0.96);
    background: var(--lg-sheen), var(--lg-surface-elevated);
    backdrop-filter: blur(26px) saturate(190%);
    -webkit-backdrop-filter: blur(26px) saturate(190%);
    color: var(--lg-text);
    border: 1px solid var(--lg-border);
    padding: 10px 18px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    box-shadow: var(--lg-shadow-pill);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    max-width: calc(100vw - 32px);
    text-align: center;
  }
  .gpt-toast.show {
    opacity: 1;
    transform: translateX(-50%) translateY(0) scale(1);
  }
  .gpt-toast.warn {
    border-color: rgba(251, 191, 36, 0.56);
    color: var(--lg-warn);
  }
  .gpt-toast.error {
    border-color: rgba(251, 113, 133, 0.62);
    color: var(--lg-err);
  }

  @media (prefers-reduced-motion: reduce) {
    .gpt-pill,
    .gpt-pill-btn,
    .gpt-pill-gear,
    .gpt-backdrop,
    .gpt-drawer,
    .gpt-toast,
    .gpt-toggle-track,
    .gpt-toggle-thumb,
    .gpt-pill-progress-fill,
    .gpt-quota-fill {
      transition: none !important;
      animation: none !important;
    }
    .gpt-pill.translating .gpt-pill-glyph svg,
    .gpt-dot.translating {
      animation: none !important;
    }
  }
`;
