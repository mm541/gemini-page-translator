async function fetchRequestPromise(opts) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timedOut = false;
  let aborted = false;
  const timer = setTimeout(() => {
    timedOut = true;
    if (ctrl) ctrl.abort();
  }, opts.timeout || 60000);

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
    const responseText = await res.text();
    const retryAfter =
      res.headers && typeof res.headers.get === 'function' ? res.headers.get('retry-after') : null;
    const responseHeaders = retryAfter ? `retry-after: ${retryAfter}` : '';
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
    clearTimeout(timer);
    if (opts.signal) {
      opts.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function gmRequestPromise(opts) {
  const canFetchFallback =
    opts &&
    opts.allowFetchFallback !== false &&
    typeof fetch === 'function' &&
    /^https:\/\/generativelanguage\.googleapis\.com\//.test(String(opts.url || ''));

  if (typeof GM_xmlhttpRequest !== 'function') {
    if (canFetchFallback) {
      return fetchRequestPromise(opts);
    }
    return Promise.reject(new Error('GM_xmlhttpRequest is unavailable.'));
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    let aborted = false;
    let watchdogTimer = null;
    let onAbort = null;
    let req = null;

    const cleanup = () => {
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (opts.signal && onAbort) {
        opts.signal.removeEventListener('abort', onAbort);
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
      if (canFetchFallback) {
        settled = true;
        cleanup();
        fetchRequestPromise(opts).then(resolve, reject);
        return;
      }
      settleReject(err);
    };

    const timeoutMs = opts.timeout || 60000;

    if (opts.signal) {
      onAbort = () => {
        if (settled) return;
        aborted = true;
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

    req = GM_xmlhttpRequest({
      method: opts.method || 'POST',
      url: opts.url,
      headers: opts.headers || {},
      data: opts.data,
      timeout: timeoutMs,
      onload: (res) => {
        settleResolve(res);
      },
      onerror: (err) => {
        const e = new Error((err && err.error) || 'Network error');
        e.isNetwork = true;
        tryFallbackOrReject(e);
      },
      ontimeout: () => {
        const e = new Error('Request timed out');
        e.isTimeout = true;
        settleReject(e);
      },
    });

    if (!settled) {
      watchdogTimer = setTimeout(() => {
        if (settled) return;
        try {
          if (req && typeof req.abort === 'function') req.abort();
        } catch (_) {
          // Ignore
        }
        const e = new Error('Request timed out');
        e.isTimeout = true;
        settleReject(e);
      }, timeoutMs + 1500);
    }
  });
}
