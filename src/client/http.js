async function fetchRequestPromise(opts) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timeoutMs = opts.timeout || 60000;
  let timedOut = false;
  let aborted = false;
  let timer = null;
  let activeReader = null;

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

  const resetTimer = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timedOut = true;
      cancelActiveReader();
      if (ctrl) ctrl.abort();
    }, timeoutMs);
  };
  resetTimer();

  const onExternalAbort = () => {
    aborted = true;
    cancelActiveReader();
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
      referrerPolicy: 'no-referrer',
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
      activeReader = reader;
      const decoder = typeof TextDecoder === 'function' ? new TextDecoder('utf-8') : null;
      let responseText = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resetTimer();
        const delta =
          typeof value === 'string'
            ? value
            : value
              ? decoder
                ? decoder.decode(value, { stream: true })
                : String(value)
              : '';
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
      activeReader = null;
      return { status: res.status, responseText, responseHeaders };
    }

    const responseText = await res.text();
    resetTimer();
    return { status: res.status, responseText, responseHeaders };
  } catch (err) {
    cancelActiveReader();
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
    cancelActiveReader();
    if (timer) clearTimeout(timer);
    if (opts.signal) {
      opts.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

let gmStreamBroken = false;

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

  const wantsStream = typeof opts.onChunk === 'function';
  const gmSupportsStream = Boolean(
    typeof GM_xmlhttpRequest === 'function' && GM_xmlhttpRequest.RESPONSE_TYPE_STREAM
  );
  const shouldUseStream = wantsStream && gmSupportsStream && !gmStreamBroken;

  const runGmAttempt = (useStreamResponseType, allowPlainRetry) =>
    new Promise((resolve, reject) => {
      let settled = false;
      let aborted = false;
      let watchdogTimer = null;
      let streamStartTimer = null;
      let eofTimer = null;
      let onAbort = null;
      let req = null;
      let streamOffset = 0;
      let streamReaderActive = false;
      let activeReader = null;
      let streamAccumulatedText = '';
      let sawDoneMarker = false;
      let doneMarkerTail = '';
      let latestStatus = 0;
      let latestHeaders = '';
      let onloadFired = false;
      let lastOnloadRes = null;

      const trackDoneMarker = (delta) => {
        if (sawDoneMarker || !delta) return;
        const probe = doneMarkerTail + delta;
        if (/data:\s*\[DONE\]/.test(probe)) {
          sawDoneMarker = true;
          doneMarkerTail = '';
        } else {
          doneMarkerTail = probe.slice(-24);
        }
      };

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
        if (streamStartTimer) {
          clearTimeout(streamStartTimer);
          streamStartTimer = null;
        }
        if (eofTimer) {
          clearTimeout(eofTimer);
          eofTimer = null;
        }
        if (opts.signal && onAbort) {
          opts.signal.removeEventListener('abort', onAbort);
        }
      };

      const resetWatchdog = (ms) => {
        if (settled) return;
        const waitMs =
          typeof ms === 'number'
            ? ms
            : streamOffset > 0
              ? Math.min(timeoutMs, 60000) + 1500
              : timeoutMs + 1500;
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
        }, waitMs);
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

      const fallbackToPlainGm = () => {
        if (settled || aborted) return;
        gmStreamBroken = true;
        settled = true;
        cancelActiveReader();
        try {
          if (req && typeof req.abort === 'function') req.abort();
        } catch (_) {
          // Ignore
        }
        cleanup();
        runGmAttempt(false, false).then(resolve, reject);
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

      const armEofTimer = () => {
        if (!onloadFired || !streamReaderActive || settled || aborted) return;
        if (eofTimer) clearTimeout(eofTimer);
        const graceMs =
          typeof opts.streamEofGraceMs === 'number'
            ? opts.streamEofGraceMs
            : sawDoneMarker
              ? 2000
              : Math.min(timeoutMs, 45000);
        eofTimer = setTimeout(() => {
          eofTimer = null;
          if (settled || aborted) return;
          cancelActiveReader();
          const res = lastOnloadRes;
          const finalStatus = latestStatus || (res && res.status) || 0;
          const finalText =
            streamAccumulatedText ||
            (res && typeof res.responseText === 'string' ? res.responseText : '');
          if (allowPlainRetry && !finalText && finalStatus >= 200 && finalStatus < 300) {
            fallbackToPlainGm();
            return;
          }
          if (
            finalText &&
            streamOffset === 0 &&
            finalStatus >= 200 &&
            finalStatus < 300
          ) {
            emitDeltaFromText(finalText);
          }
          settleResolve({
            status: finalStatus,
            responseText: finalText,
            responseHeaders: latestHeaders || (res && res.responseHeaders) || '',
          });
        }, graceMs);
      };

      const tryStartStreamReader = (res, isLoad) => {
        if (res && res.status) latestStatus = res.status;
        if (res && res.responseHeaders) latestHeaders = res.responseHeaders;
        if (settled || aborted || streamReaderActive) return false;
        if (!isLoad && !(res && res.status)) return false;

        const reader =
          res &&
          res.response &&
          typeof res.response.getReader === 'function'
            ? res.response.getReader()
            : null;
        if (!reader) return false;

        streamReaderActive = true;
        activeReader = reader;

        if (allowPlainRetry) {
          const startWaitMs = Math.min(opts.streamStartTimeoutMs || 30000, timeoutMs);
          streamStartTimer = setTimeout(() => {
            streamStartTimer = null;
            if (!settled && !aborted && streamAccumulatedText.length === 0) {
              fallbackToPlainGm();
            }
          }, startWaitMs);
        }

        (async () => {
          const decoder = typeof TextDecoder === 'function' ? new TextDecoder('utf-8') : null;
          const status = latestStatus || (res && res.status) || 0;
          const isOk = status >= 200 && status < 300;
          try {
            while (!settled && !aborted) {
              const { done, value } = await reader.read();
              if (done || settled || aborted) break;
              if (streamStartTimer) {
                clearTimeout(streamStartTimer);
                streamStartTimer = null;
              }
              resetWatchdog(Math.min(timeoutMs, 60000) + 1500);
              if (onloadFired) {
                armEofTimer();
              }
              const delta =
                typeof value === 'string'
                  ? value
                  : value
                    ? decoder
                      ? decoder.decode(value, { stream: true })
                      : String(value)
                    : '';
              if (delta) {
                streamAccumulatedText += delta;
                trackDoneMarker(delta);
                if (isOk && typeof opts.onChunk === 'function') {
                  streamOffset += delta.length;
                  opts.onChunk(delta);
                }
              }
            }
            const tail = decoder ? decoder.decode() : '';
            if (tail && !settled && !aborted) {
              streamAccumulatedText += tail;
              trackDoneMarker(tail);
              if (isOk && typeof opts.onChunk === 'function') {
                streamOffset += tail.length;
                opts.onChunk(tail);
              }
            }
            activeReader = null;
            if (streamStartTimer) {
              clearTimeout(streamStartTimer);
              streamStartTimer = null;
            }
            if (eofTimer) {
              clearTimeout(eofTimer);
              eofTimer = null;
            }
            if (!settled && !aborted) {
              if (allowPlainRetry && isOk && streamAccumulatedText.length === 0) {
                fallbackToPlainGm();
                return;
              }
              settleResolve({
                status: latestStatus || res.status,
                responseText: streamAccumulatedText,
                responseHeaders: latestHeaders || res.responseHeaders || '',
              });
            }
          } catch (err) {
            activeReader = null;
            if (streamStartTimer) {
              clearTimeout(streamStartTimer);
              streamStartTimer = null;
            }
            if (eofTimer) {
              clearTimeout(eofTimer);
              eofTimer = null;
            }
            if (!settled && !aborted) {
              if (allowPlainRetry && streamOffset === 0) {
                fallbackToPlainGm();
                return;
              }
              const e =
                err instanceof Error ? err : new Error(String(err || 'Stream read error'));
              e.isNetwork = true;
              tryFallbackOrReject(e);
            }
          }
        })();

        return true;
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

      const gmOpts = {
        method: opts.method || 'POST',
        url: opts.url,
        headers: opts.headers || {},
        data: opts.data,
        timeout: wantsStream ? Math.max(timeoutMs, 180000) : timeoutMs,
        onloadstart: (res) => {
          if (settled || aborted) return;
          resetWatchdog();
          tryStartStreamReader(res, false);
        },
        onreadystatechange: (res) => {
          if (settled || aborted || !res) return;
          if (res.readyState === 2 || res.readyState === 3 || res.readyState === 4) {
            tryStartStreamReader(res, false);
          }
        },
        onprogress: (e) => {
          if (settled || aborted || streamReaderActive) return;
          resetWatchdog();
          const st = (e && e.status) || latestStatus || 0;
          if (st >= 400) return;
          if (e && typeof e.responseText === 'string') {
            emitDeltaFromText(e.responseText);
          }
        },
        onload: (res) => {
          onloadFired = true;
          lastOnloadRes = res;
          if (res && res.status) latestStatus = res.status;
          if (res && res.responseHeaders) latestHeaders = res.responseHeaders;

          if (streamReaderActive) {
            armEofTimer();
            return;
          }

          if (tryStartStreamReader(res, true)) return;

          if (
            res &&
            res.response &&
            typeof Blob !== 'undefined' &&
            res.response instanceof Blob &&
            !res.responseText
          ) {
            res.response.text().then(
              (text) => {
                if (settled || aborted) return;
                if (res.status >= 200 && res.status < 300) {
                  emitDeltaFromText(text);
                }
                settleResolve({
                  status: res.status,
                  responseText: text,
                  responseHeaders: res.responseHeaders || '',
                });
              },
              (err) => {
                if (settled || aborted) return;
                const e = err instanceof Error ? err : new Error('Failed to read response blob');
                e.isNetwork = true;
                tryFallbackOrReject(e);
              }
            );
            return;
          }

          if (
            allowPlainRetry &&
            res &&
            res.status >= 200 &&
            res.status < 300 &&
            !res.responseText &&
            streamOffset === 0
          ) {
            fallbackToPlainGm();
            return;
          }

          if (!settled && !aborted && res && res.status >= 200 && res.status < 300) {
            emitDeltaFromText(res.responseText);
          }
          settleResolve(res);
        },
        onerror: (err) => {
          cancelActiveReader();
          if (allowPlainRetry && streamOffset === 0 && !settled && !aborted) {
            fallbackToPlainGm();
            return;
          }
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
        onabort: () => {
          cancelActiveReader();
          const e = new Error(aborted ? 'Aborted' : 'Request aborted');
          if (aborted) e.isAbort = true;
          else e.isNetwork = true;
          settleReject(e);
        },
      };

      if (useStreamResponseType) {
        gmOpts.responseType = GM_xmlhttpRequest.RESPONSE_TYPE_STREAM || 'stream';
      }

      try {
        req = GM_xmlhttpRequest(gmOpts);
      } catch (syncErr) {
        if (allowPlainRetry) {
          fallbackToPlainGm();
          return;
        }
        throw syncErr;
      }

      if (!settled) {
        resetWatchdog();
      }
    });

  return runGmAttempt(shouldUseStream, shouldUseStream);
}

gmRequestPromise.resetStreamSupport = () => {
  gmStreamBroken = false;
};
