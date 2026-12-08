export const UI_CSS = `
  :host {
    all: initial;
    display: block;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #f1f5f9;
    z-index: 2147483647;
    position: fixed;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
    pointer-events: none;
  }
  * { box-sizing: border-box; }
  .gpt-pill {
    position: fixed;
    z-index: 1;
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 5px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.88);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(148, 163, 184, 0.28);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    color: #f8fafc;
    touch-action: none;
    user-select: none;
    opacity: 0.82;
    transition: opacity 0.22s ease, left 0.2s ease, right 0.2s ease, border-radius 0.2s ease, padding 0.2s ease, border-color 0.2s ease;
  }
  .gpt-pill.docked {
    opacity: 0.48;
  }
  .gpt-pill.docked.side-right {
    right: 0;
    border-radius: 14px 0 0 14px;
    border-right: 0;
    padding: 6px 5px 6px 7px;
  }
  .gpt-pill.docked.side-left {
    left: 0;
    border-radius: 0 14px 14px 0;
    border-left: 0;
    padding: 6px 7px 6px 5px;
  }
  .gpt-pill.docked.translating {
    opacity: 0.88;
    border-color: rgba(56, 189, 248, 0.55);
  }
  .gpt-pill.docked.scrolling {
    opacity: 0.18;
  }
  .gpt-pill.docked .gpt-pill-btn {
    flex-direction: column;
    gap: 3px;
    padding: 4px 2px;
    min-height: 36px;
    min-width: 18px;
  }
  .gpt-pill.docked .gpt-pill-label,
  .gpt-pill.docked .gpt-pill-gear {
    display: none;
  }
  .gpt-pill.expanded {
    opacity: 1;
    border-radius: 999px;
    padding: 5px;
    border-color: rgba(56, 189, 248, 0.6);
  }
  .gpt-pill.expanded .gpt-pill-glyph {
    display: none;
  }
  .gpt-pill:hover, .gpt-pill.active {
    border-color: rgba(56, 189, 248, 0.65);
  }
  .gpt-pill.hidden { display: none; }
  .gpt-pill-glyph {
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
    color: #e2e8f0;
  }
  .gpt-pill-btn {
    appearance: none;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 999px;
    cursor: pointer;
    min-height: 32px;
    white-space: nowrap;
  }
  .gpt-pill-btn:active { background: rgba(255, 255, 255, 0.12); }
  .gpt-pill-gear {
    appearance: none;
    border: 0;
    background: rgba(255, 255, 255, 0.08);
    color: #cbd5e1;
    width: 32px;
    height: 32px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 15px;
  }
  .gpt-pill-gear:active { background: rgba(255, 255, 255, 0.2); }
  .gpt-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #94a3b8;
    flex-shrink: 0;
  }
  .gpt-dot.translating {
    background: #38bdf8;
    box-shadow: 0 0 8px #38bdf8;
    animation: gpt-pulse 1s infinite ease-in-out;
  }
  .gpt-dot.translated { background: #22c55e; }
  .gpt-dot.original { background: #f59e0b; }
  @keyframes gpt-pulse {
    0%, 100% { transform: scale(0.9); opacity: 0.7; }
    50% { transform: scale(1.25); opacity: 1; }
  }
  .gpt-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2;
    background: rgba(2, 6, 23, 0.58);
    backdrop-filter: blur(4px);
    pointer-events: auto;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .gpt-backdrop.open { display: flex; }
  .gpt-drawer {
    width: 100%;
    max-width: 480px;
    max-height: 86vh;
    background: #0f172a;
    color: #f1f5f9;
    border: 1px solid rgba(148, 163, 184, 0.24);
    border-radius: 18px;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-size: 14px;
  }
  @media (max-width: 640px) {
    .gpt-backdrop {
      align-items: flex-end;
      padding: 0;
    }
    .gpt-drawer {
      max-width: 100%;
      max-height: 88vh;
      border-radius: 20px 20px 0 0;
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }
  }
  .gpt-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px 10px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.16);
  }
  .gpt-title {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.01em;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .gpt-close {
    appearance: none;
    border: 0;
    background: rgba(255, 255, 255, 0.08);
    color: #e2e8f0;
    width: 32px;
    height: 32px;
    border-radius: 10px;
    font-size: 16px;
    cursor: pointer;
  }
  .gpt-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    padding: 8px 16px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    background: rgba(15, 23, 42, 0.6);
  }
  .gpt-tab {
    appearance: none;
    border: 0;
    background: transparent;
    color: #94a3b8;
    padding: 8px 6px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .gpt-tab.active {
    background: rgba(56, 189, 248, 0.16);
    color: #38bdf8;
  }
  .gpt-body {
    padding: 14px 16px 18px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .gpt-panel { display: none; flex-direction: column; gap: 12px; }
  .gpt-panel.active { display: flex; }
  .gpt-row { display: flex; flex-direction: column; gap: 6px; }
  .gpt-row-inline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .gpt-label {
    font-size: 12px;
    font-weight: 600;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .gpt-input, .gpt-select, .gpt-textarea {
    width: 100%;
    background: #1e293b;
    color: #f8fafc;
    border: 1px solid rgba(148, 163, 184, 0.25);
    border-radius: 10px;
    padding: 10px 12px;
    font: inherit;
    font-size: 14px;
    outline: none;
  }
  .gpt-input:focus, .gpt-select:focus, .gpt-textarea:focus {
    border-color: #38bdf8;
  }
  .gpt-textarea {
    min-height: 92px;
    resize: vertical;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    line-height: 1.45;
  }
  .gpt-btn-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .gpt-btn {
    appearance: none;
    border: 1px solid rgba(148, 163, 184, 0.25);
    background: #1e293b;
    color: #f8fafc;
    border-radius: 10px;
    padding: 10px 14px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    min-height: 40px;
    flex: 1;
    text-align: center;
  }
  .gpt-btn.primary {
    background: linear-gradient(135deg, #0284c7, #2563eb);
    border-color: transparent;
    color: #ffffff;
  }
  .gpt-btn.danger {
    background: rgba(239, 68, 68, 0.16);
    border-color: rgba(239, 68, 68, 0.4);
    color: #fca5a5;
  }
  .gpt-btn.sm {
    flex: 0 0 auto;
    min-height: 32px;
    padding: 6px 10px;
    font-size: 12px;
  }
  .gpt-seg {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(90px, 1fr));
    gap: 6px;
    background: #1e293b;
    padding: 4px;
    border-radius: 12px;
  }
  .gpt-seg-btn {
    appearance: none;
    border: 0;
    background: transparent;
    color: #94a3b8;
    padding: 8px 6px;
    border-radius: 8px;
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .gpt-seg-btn.active {
    background: #0f172a;
    color: #38bdf8;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
  }
  .gpt-switch {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 10px;
    background: rgba(30, 41, 59, 0.6);
    border-radius: 10px;
    cursor: pointer;
  }
  .gpt-switch input {
    width: 18px;
    height: 18px;
    accent-color: #38bdf8;
  }
  .gpt-hint {
    font-size: 12px;
    color: #94a3b8;
    line-height: 1.4;
  }
  .gpt-card-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .gpt-card {
    background: rgba(30, 41, 59, 0.75);
    border: 1px solid rgba(148, 163, 184, 0.16);
    border-radius: 10px;
    padding: 10px;
    font-size: 12px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .gpt-badge {
    display: inline-block;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    background: rgba(56, 189, 248, 0.16);
    color: #38bdf8;
  }
  .gpt-badge.ok { background: rgba(34, 197, 94, 0.18); color: #4ade80; }
  .gpt-badge.warn { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
  .gpt-badge.err { background: rgba(239, 68, 68, 0.2); color: #f87171; }
  .gpt-model-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    background: rgba(30, 41, 59, 0.75);
    border: 1px solid rgba(148, 163, 184, 0.16);
    border-radius: 10px;
    padding: 8px 10px;
    font-size: 13px;
  }
  .gpt-toast {
    position: fixed;
    z-index: 3;
    left: 50%;
    bottom: calc(20px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%) translateY(20px);
    background: rgba(15, 23, 42, 0.94);
    color: #f8fafc;
    border: 1px solid rgba(148, 163, 184, 0.3);
    padding: 10px 16px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 500;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.2s ease, transform 0.2s ease;
    max-width: calc(100vw - 32px);
    text-align: center;
  }
  .gpt-toast.show {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  .gpt-toast.warn {
    border-color: rgba(245, 158, 11, 0.55);
    color: #fde68a;
  }
  .gpt-toast.error {
    border-color: rgba(239, 68, 68, 0.65);
    color: #fecaca;
  }
`;
