async function fetchRequestPromise(opts) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timeoutMs = opts.timeout || 60000;
  let timedOut = false;
  let aborted = false;
  let timer = null;

  const resetTimer = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timedOut = true;
      if (ctrl) ctrl.abort();
    }, timeoutMs);
  };
  resetTimer();

  const onExternalAbort = () => {
    aborted = true;
    if (ctrl) ctrl.abort();
  };
  if (opts.signal) {
    if (opts.signal.aborted) {
      clearTimeout(timer);
      const e = new Error('Aborted');
      e.isAbort = true;
      throw e;
    }
    opts.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(opts.url, {
      method: opts.method || 'POST',
      headers: opts.headers || {},
      body: opts.data,
      signal: ctrl ? ctrl.signal : undefined,
      mode: 'cors',
      credentials: 'omit',
    });

    const retryAfter =
      res.headers && typeof res.headers.get === 'function' ? res.headers.get('retry-after') : null;
    const responseHeaders = retryAfter ? `retry-after: ${retryAfter}` : '';

    if (
      typeof opts.onChunk === 'function' &&
      res.status >= 200 &&
      res.status < 300 &&
      res.body &&
      typeof res.body.getReader === 'function'
    ) {
      const reader = res.body.getReader();
      const decoder = typeof TextDecoder === 'function' ? new TextDecoder('utf-8') : null;
      let responseText = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resetTimer();
        const delta = decoder ? decoder.decode(value, { stream: true }) : String(value || '');
        if (delta) {
          responseText += delta;
          opts.onChunk(delta);
        }
      }
      if (decoder) {
        const tail = decoder.decode();
        if (tail) {
          responseText += tail;
          opts.onChunk(tail);
        }
      }
      return { status: res.status, responseText, responseHeaders };
    }

    const responseText = await res.text();
    resetTimer();
    return { status: res.status, responseText, responseHeaders };
  } catch (err) {
    if (aborted || (opts.signal && opts.signal.aborted)) {
      const e = new Error('Aborted');
      e.isAbort = true;
      throw e;
    }
    if (timedOut) {
      const e = new Error('Request timed out');
      e.isTimeout = true;
      throw e;
    }
    const e = new Error((err && err.message) || 'Network error');
    e.isNetwork = true;
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
    if (opts.signal) {
      opts.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function gmRequestPromise(opts) {
  const canFetchFallback =
    opts &&
    opts.allowFetchFallback !== false &&
    typeof fetch === 'function' &&
    /^https:\/\/generativelanguage\.googleapis\.com\//.test(String(opts.url || ''));

  if (opts && opts.preferFetchStream && canFetchFallback) {
    let emittedChunk = false;
    const wrappedOpts = {
      ...opts,
      onChunk:
        typeof opts.onChunk === 'function'
          ? (chunk) => {
              emittedChunk = true;
              opts.onChunk(chunk);
            }
          : undefined,
    };
    try {
      return await fetchRequestPromise(wrappedOpts);
    } catch (err) {
      if (emittedChunk || !(err && err.isNetwork) || typeof GM_xmlhttpRequest !== 'function') {
        throw err;
      }
      // Strict page CSP blocked fetch(); fall through to GM_xmlhttpRequest
    }
  }

  if (typeof GM_xmlhttpRequest !== 'function') {
    if (canFetchFallback) {
      return fetchRequestPromise(opts);
    }
    throw new Error('GM_xmlhttpRequest is unavailable.');
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let aborted = false;
    let watchdogTimer = null;
    let onAbort = null;
    let req = null;
    let streamOffset = 0;
    let streamReaderActive = false;
    let activeReader = null;

    const timeoutMs = opts.timeout || 60000;

    const cancelActiveReader = () => {
      if (activeReader && typeof activeReader.cancel === 'function') {
        try {
          activeReader.cancel().catch(() => {});
        } catch (_) {
          // Ignore
        }
      }
      activeReader = null;
    };

    const cleanup = () => {
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (opts.signal && onAbort) {
        opts.signal.removeEventListener('abort', onAbort);
      }
    };

    const resetWatchdog = () => {
      if (settled) return;
      if (watchdogTimer) clearTimeout(watchdogTimer);
      watchdogTimer = setTimeout(() => {
        if (settled) return;
        cancelActiveReader();
        try {
          if (req && typeof req.abort === 'function') req.abort();
        } catch (_) {
          // Ignore
        }
        const e = new Error('Request timed out');
        e.isTimeout = true;
        settleReject(e);
      }, timeoutMs + 1500);
    };

    const emitDeltaFromText = (fullText) => {
      if (typeof opts.onChunk !== 'function' || typeof fullText !== 'string') return;
      if (fullText.length > streamOffset) {
        const delta = fullText.slice(streamOffset);
        streamOffset = fullText.length;
        opts.onChunk(delta);
      }
    };

    const settleResolve = (val) => {
      if (settled || aborted) return;
      settled = true;
      cleanup();
      resolve(val);
    };

    const settleReject = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const tryFallbackOrReject = (err) => {
      if (settled || aborted) return;
      if (canFetchFallback && streamOffset === 0) {
        settled = true;
        cleanup();
        fetchRequestPromise(opts).then(resolve, reject);
        return;
      }
      settleReject(err);
    };

    if (opts.signal) {
      onAbort = () => {
        if (settled) return;
        aborted = true;
        cancelActiveReader();
        try {
          if (req && typeof req.abort === 'function') req.abort();
        } catch (_) {
          // Ignore
        }
        const e = new Error('Aborted');
        e.isAbort = true;
        settleReject(e);
      };
      if (opts.signal.aborted) {
        onAbort();
        return;
      }
      opts.signal.addEventListener('abort', onAbort, { once: true });
    }

    const wantsStream = typeof opts.onChunk === 'function';
    const buildGmOpts = (useStreamResponseType) => {
      const gmOpts = {
        method: opts.method || 'POST',
        url: opts.url,
        headers: opts.headers || {},
        data: opts.data,
        timeout: timeoutMs,
        onloadstart: (res) => {
          if (settled || aborted) return;
          resetWatchdog();
          const reader =
            res &&
            res.response &&
            typeof res.response.getReader === 'function'
              ? res.response.getReader()
              : null;
          if (!reader) return;
          streamReaderActive = true;
          activeReader = reader;
          (async () => {
            const decoder = new TextDecoder('utf-8');
            let responseText = '';
            const isOk = !!(res && res.status >= 200 && res.status < 300);
            try {
              while (!settled && !aborted) {
                const { done, value } = await reader.read();
                if (done || settled || aborted) break;
                resetWatchdog();
                if (value) {
                  const delta = decoder.decode(value, { stream: true });
                  if (delta) {
                    responseText += delta;
                    if (isOk && typeof opts.onChunk === 'function') {
                      streamOffset += delta.length;
                      opts.onChunk(delta);
                    }
                  }
                }
              }
              const tail = decoder.decode();
              if (tail && !settled && !aborted) {
                responseText += tail;
                if (isOk && typeof opts.onChunk === 'function') {
                  streamOffset += tail.length;
                  opts.onChunk(tail);
                }
              }
              activeReader = null;
              if (!settled && !aborted) {
                settleResolve({
                  status: res.status,
                  responseText,
                  responseHeaders: res.responseHeaders || '',
                });
              }
            } catch (err) {
              activeReader = null;
              if (!settled && !aborted) {
                const e =
                  err instanceof Error ? err : new Error(String(err || 'Stream read error'));
                e.isNetwork = true;
                tryFallbackOrReject(e);
              }
            }
          })();
        },
        onprogress: (e) => {
          if (settled || aborted || streamReaderActive) return;
          resetWatchdog();
          if (e && typeof e.responseText === 'string') {
            emitDeltaFromText(e.responseText);
          }
        },
        onload: (res) => {
          if (streamReaderActive) return;
          if (!settled && !aborted && res && res.status >= 200 && res.status < 300) {
            emitDeltaFromText(res.responseText);
          }
          settleResolve(res);
        },
        onerror: (err) => {
          cancelActiveReader();
          const e = new Error((err && err.error) || 'Network error');
          e.isNetwork = true;
          tryFallbackOrReject(e);
        },
        ontimeout: () => {
          cancelActiveReader();
          const e = new Error('Request timed out');
          e.isTimeout = true;
          settleReject(e);
        },
      };
      if (useStreamResponseType) {
        gmOpts.responseType = 'stream';
      }
      return gmOpts;
    };

    try {
      req = GM_xmlhttpRequest(buildGmOpts(wantsStream));
    } catch (syncErr) {
      if (!wantsStream) throw syncErr;
      req = GM_xmlhttpRequest(buildGmOpts(false));
    }

    if (!settled) {
      resetWatchdog();
    }
  });
}
