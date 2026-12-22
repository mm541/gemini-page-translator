export const CONTROLS_CSS = `
  /* Elevated Obsidian & Satin Hero Action Card */
  .gpt-hero-card {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 11px;
    padding: 14px 14px 15px;
    border-radius: 22px;
    background: var(--lg-hero-bg);
    box-shadow: var(--lg-card-shadow);
  }
  .gpt-hero-progress {
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: 0;
    height: 2px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    opacity: 0;
    pointer-events: none;
    overflow: hidden;
    transition: opacity 0.2s ease;
  }
  .gpt-hero-card.translating .gpt-hero-progress {
    opacity: 1;
  }
  .gpt-hero-progress-fill {
    height: 100%;
    width: 0%;
    border-radius: 999px;
    background: var(--lg-accent);
    box-shadow: 0 0 8px rgba(255, 255, 255, 0.35);
    transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-hero-progress-fill.indeterminate {
    width: 42%;
    animation: gpt-progress-sweep 1.25s infinite ease-in-out;
  }
  .gpt-hero-btn-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: color 0.22s ease, transform 0.2s ease;
  }
  .gpt-hero-status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-width: 0;
  }
  .gpt-hero-left {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .gpt-hero-orb {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
    background: var(--lg-accent);
    opacity: 0.72;
    transition: background 0.24s ease, box-shadow 0.24s ease, opacity 0.24s ease;
  }
  .gpt-hero-orb.translating {
    opacity: 1;
    background: var(--lg-accent);
    box-shadow: 0 0 10px rgba(255, 255, 255, 0.45);
    animation: gpt-pulse 1.15s infinite ease-in-out;
  }
  .gpt-hero-orb.translated {
    opacity: 1;
    background: var(--lg-ok);
    box-shadow: 0 0 8px rgba(52, 211, 153, 0.42);
  }
  .gpt-hero-orb.original {
    opacity: 1;
    background: var(--lg-warn);
    box-shadow: 0 0 8px rgba(251, 191, 36, 0.40);
  }
  .gpt-hero-title {
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: -0.015em;
    color: var(--lg-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .gpt-hero-sub {
    font-size: 11px;
    font-weight: 500;
    color: var(--lg-muted);
    background: var(--lg-well);
    box-shadow: inset 0 0 0 0.5px var(--lg-hairline);
    padding: 3px 9px;
    border-radius: 999px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 55%;
    flex-shrink: 0;
  }

  /* 3-Column Utility Dock */
  .gpt-util-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 7px;
  }
  .gpt-util-btn {
    appearance: none;
    border: 0;
    background: var(--lg-control);
    box-shadow: var(--lg-control-shadow);
    color: var(--lg-text);
    border-radius: 15px;
    padding: 7px 6px;
    min-height: 50px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    cursor: pointer;
    font: inherit;
    transition: background 0.16s ease, transform 0.14s ease, box-shadow 0.16s ease;
  }
  .gpt-util-btn:hover {
    background: var(--lg-control-hover);
    transform: translateY(-0.5px);
  }
  .gpt-util-btn:active {
    transform: scale(0.975);
  }
  .gpt-util-icon {
    width: 25px;
    height: 25px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: var(--lg-muted);
    transition: color 0.16s ease, background 0.16s ease;
  }
  .gpt-util-btn:hover .gpt-util-icon {
    color: var(--lg-text);
    background: var(--lg-well);
  }
  .gpt-util-btn.util-rerun:hover .gpt-util-icon {
    color: var(--lg-accent);
    background: var(--lg-accent-soft);
  }
  .gpt-util-btn.util-cache:hover .gpt-util-icon {
    color: var(--lg-warn);
    background: rgba(251, 191, 36, 0.12);
  }
  .gpt-util-btn.util-clear:hover .gpt-util-icon {
    color: var(--lg-err);
    background: rgba(248, 113, 113, 0.12);
  }
  .gpt-util-label {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--lg-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
    line-height: 1.15;
  }

  /* Grouped Architectural Glass Sections */
  .gpt-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .gpt-group-title {
    font-size: 10.5px;
    font-weight: 600;
    color: var(--lg-muted);
    text-transform: uppercase;
    letter-spacing: 0.065em;
    opacity: 0.78;
    padding: 0 6px;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .gpt-group-card {
    background: var(--lg-card);
    border: none;
    border-radius: 18px;
    padding: 12px 13px;
    display: flex;
    flex-direction: column;
    gap: 11px;
    box-shadow: var(--lg-card-shadow);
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
  .gpt-inline-field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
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
    font-weight: 600;
    color: var(--lg-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .gpt-field-label {
    font-size: 12px;
    font-weight: 500;
    color: var(--lg-chip-text);
    padding-left: 2px;
  }
  .gpt-field-stack {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .gpt-chain-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    color: var(--lg-muted);
    background: transparent;
    border: none;
    padding: 0 2px;
    line-height: 1.35;
    word-break: break-word;
  }

  /* Inputs, Liquid Glass Select Trigger & Popover/Bottom-Sheet Picker */
  .gpt-select-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
    width: 100%;
    min-width: 0;
  }
  .gpt-inline-field .gpt-select-wrap {
    width: auto;
    min-width: 150px;
    max-width: 66%;
  }
  .gpt-select-native {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
    padding: 0;
    border: 0;
    pointer-events: none;
  }
  .gpt-select-trigger {
    width: 100%;
    appearance: none;
    -webkit-appearance: none;
    background: var(--lg-control);
    box-shadow: var(--lg-control-shadow);
    color: var(--lg-text);
    border: 1px solid transparent;
    border-radius: 999px;
    min-height: 36px;
    padding: 6px 12px 6px 14px;
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: pointer;
    outline: none;
    text-align: left;
    min-width: 0;
    transition: border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease, transform 0.14s ease;
  }
  .gpt-select-trigger:hover {
    background: var(--lg-control-hover);
  }
  .gpt-select-trigger:active {
    transform: scale(0.985);
  }
  .gpt-select-trigger.open,
  .gpt-select-trigger:focus-visible {
    border-color: var(--lg-accent-border);
    box-shadow: 0 0 0 3px var(--lg-accent-glow);
  }
  .gpt-select-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .gpt-select-chevron {
    color: var(--lg-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: color 0.16s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .gpt-select-trigger.open .gpt-select-chevron {
    transform: rotate(180deg);
  }
  .gpt-select-trigger:hover .gpt-select-chevron,
  .gpt-select-trigger.open .gpt-select-chevron {
    color: var(--lg-accent);
  }

  .gpt-picker-backdrop {
    position: fixed;
    inset: 0;
    z-index: 4;
    pointer-events: auto;
    background: transparent;
  }
  .gpt-picker-backdrop.closing {
    pointer-events: none;
  }
  .gpt-picker-menu {
    position: fixed;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--lg-top-sheen), var(--lg-surface-elevated);
    border-radius: 18px;
    box-shadow: 0 26px 70px rgba(0, 0, 0, 0.64), 0 6px 20px rgba(0, 0, 0, 0.34);
    color: var(--lg-text);
    animation: gpt-pop-in 0.2s cubic-bezier(0.22, 1, 0.36, 1) backwards;
    transform-origin: top center;
  }
  .gpt-picker-backdrop.closing .gpt-picker-menu {
    animation: gpt-pop-out 0.16s ease both;
  }
  .gpt-picker-backdrop.closing .gpt-picker-menu.drag-closing {
    animation: none;
  }
  .gpt-picker-menu.flip-up {
    transform-origin: bottom center;
  }
  .gpt-picker-menu.dragging {
    transition: none;
    animation: none !important;
  }
  .gpt-picker-menu::before {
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
  .gpt-picker-grabber,
  .gpt-picker-head {
    display: none;
  }
  .gpt-picker-search-wrap {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 8px 8px 2px;
    padding: 0 10px;
    min-height: 34px;
    border-radius: 10px;
    background: var(--lg-well);
    box-shadow: var(--lg-well-shadow);
    color: var(--lg-muted);
    flex-shrink: 0;
    border: 1px solid transparent;
    transition: border-color 0.16s ease, box-shadow 0.16s ease, color 0.16s ease;
  }
  .gpt-picker-search-wrap:focus-within {
    border-color: var(--lg-accent-border);
    box-shadow: 0 0 0 2.5px var(--lg-accent-glow);
    color: var(--lg-text);
  }
  .gpt-picker-search {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--lg-text);
    font: inherit;
    font-size: 13px;
    width: 100%;
    outline: none;
    padding: 5px 0;
    min-width: 0;
  }
  .gpt-picker-search::placeholder {
    color: var(--lg-muted);
    opacity: 0.78;
  }
  .gpt-picker-empty {
    padding: 16px 12px;
    font-size: 12.5px;
    color: var(--lg-muted);
    text-align: center;
  }
  .gpt-picker-empty:not([hidden]) {
    animation: gpt-fade-in 0.16s ease both;
  }
  .gpt-reveal-in {
    animation: gpt-panel-in 0.2s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .gpt-picker-list {
    position: relative;
    z-index: 1;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    scrollbar-width: thin;
    scrollbar-color: var(--lg-hairline) transparent;
  }
  .gpt-picker-list::-webkit-scrollbar {
    width: 4px;
  }
  .gpt-picker-list::-webkit-scrollbar-track {
    background: transparent;
  }
  .gpt-picker-list::-webkit-scrollbar-thumb {
    background: var(--lg-hairline);
    border-radius: 999px;
  }
  .gpt-picker-group {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex-shrink: 0;
  }
  .gpt-picker-group + .gpt-picker-group:not([hidden]) {
    border-top: 1px solid var(--lg-hairline);
    padding-top: 6px;
  }
  .gpt-picker-group-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--lg-muted);
    padding: 2px 8px;
  }
  .gpt-picker-group-card {
    background: transparent;
    box-shadow: none;
    border-radius: 0;
    overflow: visible;
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex-shrink: 0;
  }
  .gpt-picker-option {
    appearance: none;
    border: 0;
    background: transparent;
    color: var(--lg-text);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    padding: 7px 10px;
    min-height: 35px;
    border-radius: 9px;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    text-align: left;
    flex-shrink: 0;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, transform 0.12s ease;
  }
  .gpt-picker-option:hover,
  .gpt-picker-option.focused {
    background: var(--lg-control-hover);
  }
  .gpt-picker-option:active {
    transform: scale(0.985);
  }
  .gpt-picker-option.selected {
    background: var(--lg-accent-soft);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 0 0 0.5px var(--lg-accent-border);
    color: var(--lg-text);
    font-weight: 600;
  }
  .gpt-picker-opt-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .gpt-picker-opt-right {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .gpt-picker-opt-meta {
    font-size: 10.5px;
    font-weight: 600;
    color: var(--lg-muted);
    background: var(--lg-well);
    box-shadow: inset 0 0 0 0.5px var(--lg-hairline);
    padding: 2px 7px;
    border-radius: 999px;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .gpt-picker-option.selected .gpt-picker-opt-meta {
    color: var(--lg-accent);
    background: var(--lg-accent-soft);
    box-shadow: inset 0 0 0 0.5px var(--lg-accent-border);
  }
  .gpt-picker-opt-check {
    width: 16px;
    height: 16px;
    border-radius: 999px;
    background: transparent;
    color: var(--lg-accent);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transform: scale(0.75);
    transition: opacity 0.14s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
    flex-shrink: 0;
  }
  .gpt-picker-option.selected .gpt-picker-opt-check {
    opacity: 1;
    transform: scale(1);
  }

  @media (max-width: 640px) {
    .gpt-picker-backdrop {
      background: var(--lg-backdrop);
      display: flex;
      align-items: flex-end;
      justify-content: stretch;
      animation: gpt-fade-in 0.2s ease both;
    }
    .gpt-picker-backdrop.closing {
      animation: gpt-fade-out 0.2s ease both;
    }
    .gpt-picker-menu {
      position: relative !important;
      inset: auto !important;
      width: 100% !important;
      max-height: 76dvh !important;
      border-radius: 26px 26px 0 0;
      padding-bottom: calc(14px + env(safe-area-inset-bottom, 0px));
      animation: gpt-sheet-in 0.26s cubic-bezier(0.22, 1, 0.36, 1) backwards;
      transform-origin: bottom center;
    }
    .gpt-picker-backdrop.closing .gpt-picker-menu {
      animation: gpt-sheet-out 0.2s cubic-bezier(0.4, 0, 1, 1) both;
    }
    .gpt-picker-backdrop.closing .gpt-picker-menu.drag-closing {
      animation: none;
    }
    .gpt-picker-menu::before {
      padding: 1px 1px 0 1px;
    }
    .gpt-picker-grabber {
      display: block;
      width: 36px;
      height: 4px;
      border-radius: 999px;
      background: var(--lg-muted);
      opacity: 0.42;
      margin: 10px auto 2px;
      flex-shrink: 0;
      touch-action: none;
      cursor: grab;
    }
    .gpt-picker-head {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 16px 10px;
      border-bottom: 1px solid var(--lg-hairline);
      flex-shrink: 0;
      touch-action: none;
    }
    .gpt-picker-title {
      font-size: 15.5px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--lg-text);
    }
    .gpt-picker-close {
      appearance: none;
      border: 0;
      background: var(--lg-control);
      box-shadow: var(--lg-control-shadow);
      color: var(--lg-muted);
      width: 31px;
      height: 31px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .gpt-picker-search-wrap {
      margin: 10px 12px 2px;
      min-height: 38px;
      border-radius: 12px;
    }
    .gpt-picker-list {
      padding: 10px 12px 14px;
      gap: 10px;
    }
    .gpt-picker-group + .gpt-picker-group:not([hidden]) {
      border-top: 0;
      padding-top: 0;
    }
    .gpt-picker-group-card {
      background: var(--lg-card);
      box-shadow: var(--lg-card-shadow);
      border-radius: 14px;
      padding: 4px;
      gap: 2px;
    }
    .gpt-picker-option {
      min-height: 44px;
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 14.5px;
    }
  }

  .gpt-input,
  .gpt-textarea {
    width: 100%;
    background: var(--lg-well);
    box-shadow: var(--lg-well-shadow);
    color: var(--lg-text);
    border: 1px solid transparent;
    border-radius: 12px;
    padding: 9px 12px;
    font: inherit;
    font-size: 13.5px;
    outline: none;
    transition: border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
  }
  .gpt-input::placeholder,
  .gpt-textarea::placeholder {
    color: var(--lg-muted);
    opacity: 0.72;
  }
  .gpt-input:focus,
  .gpt-textarea:focus {
    border-color: var(--lg-accent-border);
    box-shadow: var(--lg-well-shadow), 0 0 0 3px var(--lg-accent-glow);
  }
  .gpt-textarea {
    min-height: 92px;
    resize: vertical;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    line-height: 1.48;
  }

  /* Precision Monochrome & Tactile Buttons */
  .gpt-btn-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
  }
  .gpt-btn {
    appearance: none;
    border: 0;
    background: var(--lg-control);
    color: var(--lg-text);
    border-radius: 999px;
    padding: 9px 14px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: -0.01em;
    cursor: pointer;
    min-height: 40px;
    flex: 1;
    text-align: center;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
    box-shadow: var(--lg-control-shadow);
    transition: background 0.16s ease, transform 0.14s ease, box-shadow 0.16s ease;
  }
  .gpt-btn:hover {
    background: var(--lg-control-hover);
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
    background: var(--lg-primary-bg);
    color: var(--lg-primary-fg);
    box-shadow: var(--lg-primary-shadow);
  }
  .gpt-btn.primary:hover {
    background: var(--lg-primary-hover);
    transform: translateY(-1px);
  }
  .gpt-btn.primary:active {
    transform: scale(0.98);
  }
  .gpt-btn.primary.hero {
    width: 100%;
    flex: none;
    min-height: 46px;
    border-radius: 999px;
    font-size: 14.5px;
    font-weight: 600;
    letter-spacing: -0.012em;
    gap: 8px;
  }
  .gpt-btn.primary.hero[data-state="translating"] {
    background: rgba(248, 113, 113, 0.14);
    color: var(--lg-err);
    box-shadow: inset 0 0 0 1px rgba(248, 113, 113, 0.34);
  }
  .gpt-btn.primary.hero[data-state="translating"]:hover {
    background: rgba(248, 113, 113, 0.20);
  }
  .gpt-btn.primary.hero[data-state="translated"] {
    background: var(--lg-control);
    color: var(--lg-text);
    box-shadow: var(--lg-control-shadow);
  }
  .gpt-btn.primary.hero[data-state="translated"]:hover {
    background: var(--lg-control-hover);
  }
  .gpt-btn.primary.hero[data-state="translated"] .gpt-hero-btn-icon {
    color: var(--lg-ok);
  }
  .gpt-btn.danger {
    background: rgba(248, 113, 113, 0.13);
    color: var(--lg-err);
    box-shadow: inset 0 0 0 1px rgba(248, 113, 113, 0.24);
  }
  .gpt-btn.danger:hover {
    background: rgba(248, 113, 113, 0.20);
  }
  .gpt-btn.sm {
    flex: 0 0 auto;
    min-height: 32px;
    border-radius: 999px;
    padding: 6px 12px;
    font-size: 12px;
  }

  .gpt-icon-btn {
    appearance: none;
    border: 0;
    background: var(--lg-well);
    color: var(--lg-text);
    width: 28px;
    height: 28px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.16s ease, color 0.16s ease, transform 0.14s ease;
  }
  .gpt-icon-btn:hover:not(:disabled) {
    background: var(--lg-card-hover);
  }
  .gpt-icon-btn:active:not(:disabled) {
    transform: scale(0.91);
  }
  .gpt-icon-btn:disabled {
    opacity: 0.34;
    cursor: not-allowed;
  }
  .gpt-icon-btn.danger {
    background: rgba(255, 69, 58, 0.14);
    color: var(--lg-err);
  }

  /* Smooth Pill Segmented Control */
  .gpt-seg {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--seg-count, 2), 1fr);
    gap: 0;
    background: var(--lg-well);
    box-shadow: var(--lg-well-shadow);
    border: none;
    padding: 3px;
    border-radius: 999px;
  }
  .gpt-seg-indicator {
    position: absolute;
    top: 3px;
    left: 3px;
    bottom: 3px;
    width: calc((100% - 6px) / var(--seg-count, 2));
    border-radius: 999px;
    background: var(--lg-lens-bg);
    border: none;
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
    padding: 6px 8px;
    border-radius: 999px;
    font: inherit;
    font-size: 12.5px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
    transition: color 0.18s ease;
  }
  .gpt-seg-btn:hover {
    color: var(--lg-text);
  }
  .gpt-seg-btn.active {
    color: var(--lg-text);
  }

  /* Symmetrical Model Quick-Pick Chip Grid */
  .gpt-chip-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .gpt-chip {
    appearance: none;
    border: 0;
    background: var(--lg-control);
    box-shadow: var(--lg-control-shadow);
    color: var(--lg-chip-text);
    min-height: 34px;
    padding: 7px 6px;
    border-radius: 12px;
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    text-align: center;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: background 0.16s ease, color 0.16s ease, transform 0.14s ease, box-shadow 0.16s ease;
  }
  .gpt-chip:hover {
    background: var(--lg-control-hover);
    color: var(--lg-text);
    transform: translateY(-1px);
  }
  .gpt-chip:active {
    transform: scale(0.975);
  }
  .gpt-chip.active {
    background: var(--lg-accent-bg);
    color: #FFFFFF;
    font-weight: 600;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.26), inset 0 0 0 0.5px var(--lg-accent-border);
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
    border: none;
    border-radius: 15px;
    cursor: pointer;
    transition: background 0.18s ease;
  }
  .gpt-switch.grouped {
    background: transparent;
    border-radius: 0;
    padding: 11px 13px;
  }
  .gpt-switch:hover {
    background: var(--lg-card-hover);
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
    box-shadow: var(--lg-well-shadow);
    border: none;
    position: relative;
    flex-shrink: 0;
    transition: background 0.24s ease;
  }
  .gpt-toggle-thumb {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    position: absolute;
    top: 2px;
    left: 2px;
    background: linear-gradient(180deg, #ffffff 0%, #eaeaf2 100%);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28), inset 0 0.5px 0 rgba(255, 255, 255, 0.9);
    transition: transform 0.26s cubic-bezier(0.22, 1.15, 0.36, 1), width 0.18s ease;
  }
  .gpt-switch:active .gpt-toggle-thumb {
    width: 25px;
  }
  .gpt-switch-input:checked + .gpt-toggle-track {
    background: var(--lg-switch-on);
    box-shadow: 0 2px 10px var(--lg-switch-glow), inset 0 1px 0 rgba(255, 255, 255, 0.24);
  }
  .gpt-switch-input:checked + .gpt-toggle-track .gpt-toggle-thumb {
    transform: translateX(18px);
  }
  .gpt-switch:active .gpt-switch-input:checked + .gpt-toggle-track .gpt-toggle-thumb {
    transform: translateX(15px);
  }
  .gpt-switch-input:focus-visible + .gpt-toggle-track {
    box-shadow: 0 0 0 2px var(--lg-accent-border);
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
    padding: 8px 11px;
    border-radius: 12px;
    background: var(--lg-well);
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
    border: none;
    border-radius: 16px;
    padding: 12px 13px;
    font-size: 12px;
    display: flex;
    flex-direction: column;
    gap: 9px;
    box-shadow: var(--lg-card-shadow);
  }
  .gpt-key-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    color: var(--lg-muted);
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--lg-well);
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
    background: var(--lg-accent-soft);
    color: var(--lg-accent);
    box-shadow: inset 0 0 0 0.5px var(--lg-accent-border);
  }
  .gpt-badge.ok {
    background: rgba(52, 211, 153, 0.14);
    color: var(--lg-ok);
    box-shadow: inset 0 0 0 0.5px rgba(52, 211, 153, 0.28);
  }
  .gpt-badge.warn {
    background: rgba(251, 191, 36, 0.14);
    color: var(--lg-warn);
    box-shadow: inset 0 0 0 0.5px rgba(251, 191, 36, 0.28);
  }
  .gpt-badge.err {
    background: rgba(248, 113, 113, 0.14);
    color: var(--lg-err);
    box-shadow: inset 0 0 0 0.5px rgba(248, 113, 113, 0.28);
  }

  /* Model Chain Rows */
  .gpt-model-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    background: var(--lg-card);
    border: none;
    border-radius: 14px;
    padding: 8px 10px;
    font-size: 13px;
    box-shadow: var(--lg-card-shadow);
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
    .gpt-pill-label,
    .gpt-pill-glyph,
    .gpt-pill.hidden,
    .gpt-util-btn,
    .gpt-hero-orb,
    .gpt-hero-btn-icon,
    .gpt-select-trigger,
    .gpt-select-chevron,
    .gpt-picker-backdrop,
    .gpt-picker-backdrop.closing,
    .gpt-picker-menu,
    .gpt-picker-backdrop.closing .gpt-picker-menu,
    .gpt-picker-option,
    .gpt-picker-empty:not([hidden]),
    .gpt-reveal-in,
    .gpt-backdrop,
    .gpt-backdrop.open,
    .gpt-backdrop.closing,
    .gpt-drawer,
    .gpt-backdrop.open .gpt-drawer,
    .gpt-backdrop.closing .gpt-drawer,
    .gpt-toast,
    .gpt-toast.show,
    .gpt-toast.closing,
    .gpt-tab-indicator,
    .gpt-seg-indicator,
    .gpt-toggle-track,
    .gpt-toggle-thumb,
    .gpt-pill-progress-fill,
    .gpt-hero-progress-fill,
    .gpt-quota-fill,
    .gpt-panel.active,
    .gpt-panel.leaving {
      transition: none !important;
      animation: none !important;
    }
    .gpt-pill.translating .gpt-pill-glyph svg,
    .gpt-dot.translating,
    .gpt-hero-orb.translating {
      animation: none !important;
    }
  }
`;
