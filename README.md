# Gemini Page Translator

Whole-page, structure-preserving Tampermonkey translator powered by the Gemini API (`gemini-3.5-flash-lite`, `gemini-3.8-flash`, `gemini-4-hydrogen`), with multi-key round-robin, model waterfall failover, persistent caching, and a mobile-first Shadow DOM UI built for **Microsoft Edge on Android** and desktop browsers.

## Install / Auto-Update (Desktop & Edge Android)

1. Install **Tampermonkey** in Chrome, Edge, or Microsoft Edge on Android.
2. Open the raw userscript URL below — Tampermonkey will prompt to install (and will automatically check for updates whenever `@version` is bumped on `main`):

   ```text
   https://raw.githubusercontent.com/mm541/gemini-page-translator/main/dist/gemini-page-translator.user.js
   ```

3. Tap the floating **Translate** pill → **⚙** → **Keys & Models** and paste one or more Gemini API keys (one per line, e.g. `Account1: AIza...`).
   - Tip: Configure keys once on desktop, use **Advanced → Export & Copy**, then paste into **Advanced → Import JSON** on Android.

## Development

```bash
npm install
npm run build      # Assemble dist/gemini-page-translator.user.js (+ node --check)
npm run build:dev  # Build with inline source maps
npm run watch      # Rebuild automatically on edits in src/
npm test           # Build and run node:test + jsdom suite
```
