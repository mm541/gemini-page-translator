export const CONTROLS_CSS = `
  /* Hero Liquid Glass Action Card */
  .gpt-hero-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    border-radius: 20px;
    background: var(--lg-sheen), var(--lg-card-strong);
    border: 1px solid var(--lg-border);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.14), inset 0 1px 0.5px var(--lg-specular-top);
  }
  .gpt-hero-status {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .gpt-hero-orb {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    flex-shrink: 0;
    background: var(--lg-accent);
    box-shadow: 0 0 12px var(--lg-accent-glow);
  }
  .gpt-hero-orb.translating {
    background: var(--lg-accent);
    box-shadow: 0 0 14px var(--lg-accent);
    animation: gpt-pulse 1.15s infinite ease-in-out;
  }
  .gpt-hero-orb.translated {
    background: var(--lg-ok);
    box-shadow: 0 0 12px rgba(52, 211, 153, 0.5);
  }
  .gpt-hero-orb.original {
    background: var(--lg-warn);
    box-shadow: 0 0 12px rgba(251, 191, 36, 0.45);
  }
  .gpt-hero-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .gpt-hero-title {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: var(--lg-text);
  }
  .gpt-hero-sub {
    font-size: 12px;
    color: var(--lg-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* iOS-Style Grouped Glass Sections */
  .gpt-group {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .gpt-group-title {
    font-size: 11px;
    font-weight: 700;
    color: var(--lg-muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    padding: 0 4px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .gpt-group-card {
    background: var(--lg-card);
    border: 1px solid var(--lg-border-subtle);
    border-radius: 18px;
    padding: 12px 13px;
    display: flex;
    flex-direction: column;
    gap: 11px;
    box-shadow: inset 0 1px 0.5px var(--lg-specular-top);
  }
  .gpt-group-card.flush {
    padding: 0;
    gap: 0;
    overflow: hidden;
  }
  .gpt-group-row {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .gpt-group-card > .gpt-group-row + .gpt-group-row,
  .gpt-group-card > .gpt-row-inline + .gpt-row-inline,
  .gpt-group-card > .gpt-switch.grouped + .gpt-switch.grouped {
    border-top: 1px solid var(--lg-hairline);
  }
  .gpt-group-card > .gpt-group-row + .gpt-group-row {
    padding-top: 11px;
  }
  .gpt-group-card.flush > .gpt-row-inline {
    padding: 10px 13px;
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
    font-size: 13px;
    color: var(--lg-text);
  }
  .gpt-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--lg-muted);
    text-transform: uppercase;
    letter-spacing: 0.055em;
  }
  .gpt-field-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--lg-muted);
  }
  .gpt-chain-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    color: var(--lg-muted);
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    border-radius: 10px;
    padding: 6px 10px;
    line-height: 1.4;
    word-break: break-word;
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

  /* Tactile Glass Buttons */
  .gpt-btn-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
  }
  .gpt-btn {
    position: relative;
    overflow: hidden;
    appearance: none;
    border: 1px solid var(--lg-border);
    background: var(--lg-card);
    color: var(--lg-text);
    border-radius: 14px;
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
    transform: scale(0.975);
  }
  .gpt-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    transform: none;
  }
  .gpt-btn.primary {
    background: var(--lg-accent-grad);
    border-color: rgba(255, 255, 255, 0.26);
    color: #ffffff;
    box-shadow: 0 8px 24px var(--lg-accent-glow), inset 0 1px 0.5px rgba(255, 255, 255, 0.46);
  }
  .gpt-btn.primary::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 45%;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
    transform: translateX(-140%) skewX(-22deg);
    pointer-events: none;
  }
  .gpt-btn.primary:hover {
    filter: brightness(1.06);
    background: var(--lg-accent-grad);
  }
  .gpt-btn.primary:hover::after {
    animation: gpt-cta-sheen 0.8s ease;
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
    border-radius: 11px;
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
    transform: scale(0.91);
  }
  .gpt-icon-btn:disabled {
    opacity: 0.34;
    cursor: not-allowed;
  }
  .gpt-icon-btn.danger {
    background: rgba(244, 63, 94, 0.14);
    border-color: rgba(244, 63, 94, 0.30);
    color: var(--lg-err);
  }

  /* Sliding Liquid Glass Segmented Control */
  .gpt-seg {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--seg-count, 2), 1fr);
    gap: 0;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    padding: 4px;
    border-radius: 14px;
  }
  .gpt-seg-indicator {
    position: absolute;
    top: 4px;
    left: 4px;
    bottom: 4px;
    width: calc((100% - 8px) / var(--seg-count, 2));
    border-radius: 10px;
    background: var(--lg-lens-bg);
    border: 1px solid var(--lg-lens-border);
    box-shadow: var(--lg-lens-shadow);
    transform: translateX(calc(var(--seg-index, 0) * 100%));
    transition: transform 0.32s cubic-bezier(0.22, 1.12, 0.36, 1);
    pointer-events: none;
    z-index: 0;
  }
  .gpt-seg-btn {
    position: relative;
    z-index: 1;
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--lg-muted);
    padding: 7px 6px;
    border-radius: 10px;
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: color 0.18s ease;
  }
  .gpt-seg-btn:hover {
    color: var(--lg-text);
  }
  .gpt-seg-btn.active {
    color: var(--lg-text);
  }

  /* Custom Liquid Glass Pill Switch */
  .gpt-switch {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 13px;
    background: var(--lg-card);
    border: 1px solid var(--lg-border-subtle);
    border-radius: 15px;
    cursor: pointer;
    transition: background 0.18s ease, border-color 0.18s ease;
  }
  .gpt-switch.grouped {
    background: transparent;
    border: 0;
    border-radius: 0;
    padding: 12px 13px;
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
    width: 46px;
    height: 27px;
    border-radius: 999px;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    position: relative;
    flex-shrink: 0;
    transition: background 0.24s ease, border-color 0.24s ease, box-shadow 0.24s ease;
  }
  .gpt-toggle-thumb {
    width: 21px;
    height: 21px;
    border-radius: 50%;
    position: absolute;
    top: 2px;
    left: 2px;
    background: #ffffff;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28), inset 0 1px 0.5px rgba(255, 255, 255, 0.94);
    transition: transform 0.28s cubic-bezier(0.22, 1.15, 0.36, 1);
  }
  .gpt-switch-input:checked + .gpt-toggle-track {
    background: var(--lg-accent-grad);
    border-color: rgba(255, 255, 255, 0.28);
    box-shadow: 0 0 16px var(--lg-accent-glow);
  }
  .gpt-switch-input:checked + .gpt-toggle-track .gpt-toggle-thumb {
    transform: translateX(19px);
  }
  .gpt-switch-input:focus-visible + .gpt-toggle-track {
    box-shadow: 0 0 0 2px var(--lg-accent);
  }

  /* Telemetry Cards, Badges & Quota Bars */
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
  .gpt-summary-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    padding: 8px 10px;
    border-radius: 12px;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
    font-size: 12px;
    color: var(--lg-muted);
  }
  .gpt-card-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .gpt-card {
    background: var(--lg-card);
    border: 1px solid var(--lg-border-subtle);
    border-radius: 16px;
    padding: 12px 13px;
    font-size: 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    box-shadow: inset 0 1px 0.5px var(--lg-specular-top);
  }
  .gpt-key-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    color: var(--lg-muted);
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--lg-well);
    border: 1px solid var(--lg-border-subtle);
  }
  .gpt-quota-item {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .gpt-quota-bar {
    height: 4.5px;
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
    border-radius: 14px;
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

  @media (prefers-reduced-motion: reduce) {
    .gpt-pill,
    .gpt-pill-btn,
    .gpt-pill-gear,
    .gpt-backdrop,
    .gpt-drawer,
    .gpt-toast,
    .gpt-tab-indicator,
    .gpt-seg-indicator,
    .gpt-toggle-track,
    .gpt-toggle-thumb,
    .gpt-pill-progress-fill,
    .gpt-quota-fill,
    .gpt-panel.active {
      transition: none !important;
      animation: none !important;
    }
    .gpt-pill.translating .gpt-pill-glyph svg,
    .gpt-dot.translating,
    .gpt-hero-orb.translating,
    .gpt-btn.primary:hover::after {
      animation: none !important;
    }
  }
`;
