import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

export const SCRIPT_PATH = fileURLToPath(
  new URL('../../dist/gemini-page-translator.user.js', import.meta.url)
);

export function readBundle() {
  return fs.readFileSync(SCRIPT_PATH, 'utf8');
}

export function loadUserscriptInJsdom(
  html = '<!doctype html><html><head><title>Test Page</title></head><body></body></html>',
  opts = {}
) {
  const dom = new JSDOM(html, {
    url: opts.url || 'https://example.com/',
    runScripts: 'outside-only',
  });
  const { window } = dom;
  const { document } = window;
  const gmStore = opts.gmStore || new Map();
  let gmRequestHandler = null;
  let exported = null;

  if (!window.AbortController) {
    window.AbortController = globalThis.AbortController;
  }

  window.GM_getValue = (k, def) => (gmStore.has(k) ? gmStore.get(k) : def);
  window.GM_setValue = (k, v) => gmStore.set(k, v);
  window.GM_deleteValue = (k) => gmStore.delete(k);
  window.GM_registerMenuCommand = opts.onRegisterMenu || (() => {});
  window.GM_xmlhttpRequest = (reqOpts) => {
    if (gmRequestHandler) {
      return gmRequestHandler(reqOpts);
    }
    if (reqOpts.onerror) reqOpts.onerror({ error: 'No mock handler' });
    return { abort() {} };
  };

  if (!opts.runBootstrap) {
    window.__GPT_TEST_HOOK__ = (api) => {
      exported = api;
    };
  }

  const bundleCode = readBundle();
  window.eval(bundleCode);

  if (!opts.runBootstrap) {
    assert.ok(exported, 'Test hook should export internals');
  }

  return {
    api: exported,
    dom,
    window,
    document,
    gmStore,
    bundleCode,
    setRequestHandler: (fn) => {
      gmRequestHandler = fn;
    },
  };
}
