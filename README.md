# Gemini Page Translator

Whole-page, structure-preserving Tampermonkey userscript translator powered by **Google Gemini**, **NVIDIA NIM**, and any **OpenAI-compatible endpoint** (**OpenRouter, Groq, Cerebras, DeepSeek, Ollama, LM Studio**, etc.), featuring live SSE streaming, multi-key rotation, persistent caching, and a mobile-first Liquid Glass Shadow DOM UI for **Microsoft Edge on Android** and desktop browsers.

## Features

- **Multi-Provider Support**
  - **Gemini:** `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` (Flash-Lite Duo alternating), `gemini-3.8-flash`, `gemini-4-hydrogen`, `gemini-3.6-flash`
  - **NVIDIA NIM:** `nvidia/nemotron-3.5-super-vl-120b-a12b` ↔ `nvidia/nemotron-3.5-bolt-e4b` Duo with `nvidia/nemotron-3-ultra-550b-a55b` fallback
  - **OpenAI-Compatible Custom Endpoints:** 1-tap presets for **OpenRouter**, **Groq**, **Cerebras**, **DeepSeek**, **Ollama**, and **LM Studio**, or any custom `http(s)://.../v1` Base URL + Model ID(s) (with optional API key for local servers)
- **Live SSE Streaming & Auto-Failover:** Streams translations item-by-item into the DOM while automatically finishing incomplete streams, retrying transient errors, and rotating across healthy keys and fallback models
- **Structure-Preserving DOM Translation:** Keeps links, inline formatting, `<br>` segments, KaTeX/MathJax/SVG formulas, and code blocks intact; preserves translations across dynamic comment/popup re-renders
- **Replace & Bilingual Modes:** Toggle between in-place replacement and original + translated bilingual view, plus 1-tap **Flush Cache**, **Clear Page**, **Auto-translate per host**, and **Desktop ↔ Mobile JSON Sync**
- **Liquid Glass UI:** Edge-docked draggable pill, responsive mobile bottom-sheet / desktop side drawer, Liquid Glass picker popovers, and per-key/model quota telemetry

## Install / Auto-Update (Desktop & Edge Android)

1. Install **Tampermonkey** in Chrome, Edge, Brave, Firefox, or **Microsoft Edge on Android**.
2. Open the raw userscript URL below — Tampermonkey will prompt to install (and will automatically check for updates whenever `@version` is bumped on `main`):

   ```text
   https://raw.githubusercontent.com/mm541/gemini-page-translator/main/dist/gemini-page-translator.user.js
   ```

## Quick Setup

1. Tap the docked edge pill → open **Settings (sliders icon)** → **Keys & Models**.
2. Paste one or more keys in the **API Key Vault** (one per line — providers are auto-detected):
   ```text
   Gemini1: AIzaSy...
   Nvidia1: nvapi-...
   OpenRouter1: sk-or-v1-...
   ```
   Or configure **OpenAI-Compatible Endpoint**: tap a quick preset (**OpenRouter**, **Groq**, **Cerebras**, **DeepSeek**, **Ollama**, **LM Studio**), adjust the Base URL / Model ID(s) / optional API Key, and click **Save & Use** (or **Fetch Models**).
3. Configure once on desktop and use **Advanced → Export & Copy**, then paste into **Advanced → Import JSON** on Android.

## Development

```bash
npm install
npm run build      # Assemble dist/gemini-page-translator.user.js (+ node --check)
npm run build:dev  # Build with inline source maps
npm run watch      # Rebuild automatically on edits in src/
npm test           # Build and run node:test + jsdom suite
```

### Source Layout (`src/`)

- `src/providers/` — Modular API adapters (`gemini.js`, `nvidia-nim.js`, `openai-compat.js`, registry in `index.js`)
- `src/client/` — Request scheduler, HTTP/MV3 streaming reader, SSE incremental JSON scanner, `TranslationClient`
- `src/dom/` — DOM filters, inline-block/placeholder serializer, language detection, comment-popup preservation, `DomTranslator`
- `src/core/` — Config/Quota/LRU Cache stores, constants, and utilities
- `src/ui/` — Shadow DOM Liquid Glass styles, docked edge pill, drawer, custom picker, and panels (`translate`, `keys`, `advanced`)
