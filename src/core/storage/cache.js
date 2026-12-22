import { STORAGE_KEYS } from '../constants.js';
import { hashPair, gmGet, gmSet, gmDelete } from '../utils.js';

export class TranslationCache {
  constructor(getMaxEntries) {
    this.getMaxEntries = typeof getMaxEntries === 'function' ? getMaxEntries : () => 2000;
    this.map = null;
    this.dirty = false;
    this.dirtyKeys = new Set();
    this.saveTimer = null;
  }

  _ensureLoaded() {
    if (this.map !== null) return;
    this.map = new Map();
    const raw = gmGet(STORAGE_KEYS.CACHE, null);
    let entries = raw;
    if (typeof raw === 'string') {
      try {
        entries = JSON.parse(raw);
      } catch (_) {
        entries = null;
      }
    }
    if (Array.isArray(entries)) {
      for (const pair of entries) {
        if (Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string' && typeof pair[1] === 'string') {
          this.map.set(pair[0], pair[1]);
        }
      }
    }
    this._evictIfNeeded();
  }

  _makeKey(targetLang, style, sourceText) {
    return `${targetLang}|${style}|${hashPair(sourceText)}|${sourceText.length}`;
  }

  _evictIfNeeded() {
    const max = Math.max(100, this.getMaxEntries());
    while (this.map.size > max) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey === undefined) break;
      this.map.delete(oldestKey);
    }
  }

  get(targetLang, style, sourceText) {
    this._ensureLoaded();
    const k = this._makeKey(targetLang, style, sourceText);
    if (!this.map.has(k)) return null;
    const val = this.map.get(k);
    // LRU promotion
    this.map.delete(k);
    this.map.set(k, val);
    return val;
  }

  set(targetLang, style, sourceText, translatedText) {
    this._ensureLoaded();
    const k = this._makeKey(targetLang, style, sourceText);
    if (this.map.has(k)) {
      this.map.delete(k);
    }
    this.map.set(k, translatedText);
    this.dirtyKeys.add(k);
    this._evictIfNeeded();
    this._scheduleSave();
  }

  _scheduleSave() {
    this.dirty = true;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flush();
    }, 1500);
  }

  flush() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (!this.dirty || this.map === null) return;
    // Merge entries written by other tabs before saving so concurrent tabs don't clobber each other
    const rawFresh = gmGet(STORAGE_KEYS.CACHE, null);
    let freshEntries = rawFresh;
    if (typeof rawFresh === 'string') {
      try {
        freshEntries = JSON.parse(rawFresh);
      } catch (_) {
        freshEntries = null;
      }
    }
    if (Array.isArray(freshEntries) && freshEntries.length > 0) {
      const merged = new Map();
      for (const pair of freshEntries) {
        if (
          Array.isArray(pair) &&
          pair.length === 2 &&
          typeof pair[0] === 'string' &&
          typeof pair[1] === 'string'
        ) {
          merged.set(pair[0], pair[1]);
        }
      }
      for (const [k, v] of this.map.entries()) {
        if (this.dirtyKeys.has(k) || !merged.has(k)) {
          if (merged.has(k)) merged.delete(k);
          merged.set(k, v);
        }
      }
      this.map = merged;
    }
    this._evictIfNeeded();
    gmSet(STORAGE_KEYS.CACHE, Array.from(this.map.entries()));
    this.dirtyKeys.clear();
    this.dirty = false;
  }

  size() {
    this._ensureLoaded();
    return this.map.size;
  }

  clear() {
    this.map = new Map();
    this.dirty = false;
    this.dirtyKeys.clear();
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    gmDelete(STORAGE_KEYS.CACHE);
  }
}
