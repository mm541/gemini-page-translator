import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadUserscriptInJsdom } from './helpers/jsdom-env.mjs';
describe('Streaming & MV3 GM_xmlhttpRequest', () => {
  it('streams SSE incrementally for both Gemini and NVIDIA NIM, updates DOM live, survives truncation & resets idle watchdog', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p id="p1">First sentence</p><p id="p2">Second sentence</p></body></html>'
    );
    t.after(() => dom.window.close());

    // 1. SseLineDecoder + IncrementalTranslationScanner edge cases (split CRLF, escaped quotes, LaTeX braces, <think>)
    const sse = new api.SseLineDecoder();
    const d1 = sse.push('data: {"a":1}\r\n\r\n: keepalive\n');
    const d2 = sse.push('data: {"b":2}\ndata: [DO');
    const d3 = sse.push('NE]\n');
    assert.deepEqual(Array.from(d1), ['{"a":1}']);
    assert.deepEqual(Array.from(d2), ['{"b":2}']);
    assert.deepEqual(Array.from(d3), []);

    const scanner = new api.IncrementalTranslationScanner();
    const s1 = scanner.push('<think>reasoning {not json}</think>\n```json\n{"translations":[{"id":0,"text":"Hi \\"brace\\""');
    assert.equal(s1.length, 0);
    const s2 = scanner.push(',"extra":{"nested":1}},{"id":1,"text":"$a_{1}$"}');
    assert.equal(s2.length, 2);
    assert.equal(s2[0].text, 'Hi "brace"');
    assert.equal(s2[1].text, '$a_{1}$');

    // 2. gmRequestPromise ReadableStream SSE via fetch() + idle-timer reset across delayed chunks
    const { gmRequestPromise } = await import('../src/client/http.js');
    const prevGM = globalThis.GM_xmlhttpRequest;
    const prevFetch = globalThis.fetch;
    try {
      const chunks = [];
      const encoder = new TextEncoder();
      globalThis.fetch = async () => ({
        status: 200,
        headers: { get: () => null },
        body: {
          getReader() {
            const parts = [
              'data: {"c":1}\n\n',
              'data: {"c":2}\n\n',
              'data: {"c":3}\n\n',
            ];
            let idx = 0;
            return {
              async read() {
                if (idx >= parts.length) return { done: true, value: undefined };
                await new Promise((r) => setTimeout(r, 20));
                return { done: false, value: encoder.encode(parts[idx++]) };
              },
            };
          },
        },
      });
      const res = await gmRequestPromise({
        url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse',
        method: 'POST',
        headers: {},
        data: '{}',
        timeout: 45, // Total > 60ms across 3 chunks, succeeds because idle timer resets per chunk
        preferFetchStream: true,
        onChunk: (c) => chunks.push(c),
      });
      assert.equal(res.status, 200);
      assert.equal(chunks.length, 3);
    } finally {
      globalThis.GM_xmlhttpRequest = prevGM;
      globalThis.fetch = prevFetch;
    }

    // 3. Gemini DomTranslator updates #p1 BEFORE #p2 finishes arriving over SSE onprogress
    const cfgStore = new api.ConfigStore();
    const keys = api.parseApiKeys('Gem1: AIzaStreamGem1\nNim1: nvapi-StreamNim1');
    cfgStore.save({ apiKeys: keys, modelPreset: 'lite', enableCache: true, targetLang: 'Hindi' });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    let doneResolve;
    const donePromise = new Promise((r) => {
      doneResolve = r;
    });
    const translator = new api.DomTranslator(cfgStore, new api.TranslationCache(() => 100), client, {
      onStateChange: (st) => {
        if (st === 'translated') doneResolve();
      },
    });

    let sawP1BeforeFinish = false;
    let gemStreamUrl = '';
    setRequestHandler((opts) => {
      gemStreamUrl = opts.url;
      let acc = '';
      setTimeout(() => {
        acc +=
          'data: ' +
          JSON.stringify({
            candidates: [
              { content: { parts: [{ text: '{"translations":[{"id":0,"text":"पहला वाक्य"}' }] } },
            ],
          }) +
          '\n\n';
        opts.onprogress({ responseText: acc });
        // #p1 should already be updated live before #p2 is even sent!
        setTimeout(() => {
          sawP1BeforeFinish = document.getElementById('p1').textContent === 'पहला वाक्य';
          assert.equal(document.getElementById('p2').textContent, 'Second sentence');
          acc +=
            'data: ' +
            JSON.stringify({
              candidates: [
                {
                  finishReason: 'STOP',
                  content: { parts: [{ text: ',{"id":1,"text":"दूसरा वाक्य"}]}' }] },
                },
              ],
            }) +
            '\n\n';
          opts.onprogress({ responseText: acc });
          opts.onload({ status: 200, responseText: acc });
        }, 5);
      }, 5);
      return { abort() {} };
    });

    translator.start();
    await donePromise;
    assert.match(gemStreamUrl, /:streamGenerateContent\?alt=sse$/);
    assert.equal(sawP1BeforeFinish, true);
    assert.equal(document.getElementById('p1').textContent, 'पहला वाक्य');
    assert.equal(document.getElementById('p2').textContent, 'दूसरा वाक्य');

    // 4. NVIDIA NIM SSE streaming + truncation survival (keeps streamed item 0 and retries ONLY item 1)
    cfgStore.save({ modelPreset: 'nim' });
    const nimRequests = [];
    setRequestHandler((opts) => {
      const body = JSON.parse(opts.data);
      const sentItems = JSON.parse(body.messages[1].content).items;
      nimRequests.push({ model: body.model, stream: body.stream, itemCount: sentItems.length });
      if (sentItems.length === 2) {
        let acc =
          'data: ' +
          JSON.stringify({
            choices: [{ delta: { content: '{"translations":[{"id":0,"text":"NIM-0"}' }, finish_reason: null }],
          }) +
          '\n\n' +
          'data: ' +
          JSON.stringify({
            choices: [{ delta: { content: ',{"id":1,"text":"cut' }, finish_reason: 'length' }],
          }) +
          '\n\n';
        setTimeout(() => {
          opts.onprogress({ responseText: acc });
          opts.onload({ status: 200, responseText: acc });
        }, 0);
        return { abort() {} };
      }
      const acc =
        'data: ' +
        JSON.stringify({
          choices: [
            { delta: { content: '{"translations":[{"id":0,"text":"NIM-1"}]}' }, finish_reason: 'stop' },
          ],
        }) +
        '\n\ndata: [DONE]\n\n';
      setTimeout(() => {
        opts.onprogress({ responseText: acc });
        opts.onload({ status: 200, responseText: acc });
      }, 0);
      return { abort() {} };
    });

    const streamedItems = [];
    const nimOut = await client.translateBatch(
      [
        { id: 101, text: 'One' },
        { id: 102, text: 'Two' },
      ],
      'Title',
      {
        onItem: (id, txt) => streamedItems.push([id, txt]),
      }
    );
    assert.equal(nimOut.get(101), 'NIM-0');
    assert.equal(nimOut.get(102), 'NIM-1');
    assert.equal(nimRequests.length, 2);
    assert.equal(nimRequests[0].stream, true);
    assert.equal(nimRequests[0].itemCount, 2);
    assert.equal(nimRequests[1].itemCount, 1, 'Truncation retry must request ONLY missing item');
    assert.deepEqual(streamedItems, [
      [101, 'NIM-0'],
      [102, 'NIM-1'],
    ]);
  });

  it('gmRequestPromise uses responseType: "stream" + onloadstart getReader() for live MV3 SSE chunks', async (t) => {
    const encoder = new TextEncoder();
    const { api, dom, window, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p>Hello</p></body></html>'
    );
    t.after(() => dom.window.close());
    window.GM_xmlhttpRequest.RESPONSE_TYPE_STREAM = 'stream';

    const seenGmOpts = [];
    const emittedItemsBeforeEnd = [];
    let resolvedEarly = false;

    setRequestHandler((opts) => {
      seenGmOpts.push(opts);
      const sseChunks = [
        'data: {"choices":[{"delta":{"content":"{\\"translations\\":[{\\"id\\":0,\\"text\\":\\"NIM-live-0\\"},"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"{\\"id\\":1,\\"text\\":\\"NIM-live-1\\"}]}"}}]}\n\n',
        'data: [DONE]\n\n',
      ];
      let idx = 0;
      let finishStream = null;

      const pullChunk = () =>
        new Promise((resolve) => {
          if (idx < sseChunks.length) {
            const value = encoder.encode(sseChunks[idx++]);
            setTimeout(() => resolve({ done: false, value }), 5);
          } else {
            finishStream = resolve;
          }
        });

      setTimeout(() => {
        opts.onloadstart?.({
          status: 200,
          responseHeaders: 'content-type: text/event-stream',
          response: {
            getReader() {
              return {
                read: pullChunk,
                cancel: async () => {},
              };
            },
          },
        });

        // Simulate a premature onload firing mid-stream: must be ignored until EOF / grace
        setTimeout(() => {
          opts.onload?.({
            status: 200,
            responseText: '',
          });
        }, 12);

        // Close ReadableStream after item 0 has had time to stream live
        setTimeout(() => {
          if (finishStream) finishStream({ done: true, value: undefined });
        }, 55);
      }, 5);

      return { abort() {} };
    });

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('Nim1: nvapi-test-stream-key'),
      modelPreset: 'nim',
      targetLang: 'English',
      style: 'Natural',
    });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    let finished = false;
    const reqPromise = client
      .translateBatch(
        [
          { id: 201, text: 'Source 0' },
          { id: 202, text: 'Source 1' },
        ],
        'Title',
        {
          onItem(id, text) {
            if (!finished) emittedItemsBeforeEnd.push([id, text]);
          },
        }
      )
      .then((res) => {
        finished = true;
        return res;
      });

    // Past first chunk (5ms + 5ms) and premature onload (5ms + 12ms), well before stream done (5ms + 55ms)
    await new Promise((r) => setTimeout(r, 28));
    resolvedEarly = emittedItemsBeforeEnd.length >= 1 && !finished;

    const result = await reqPromise;

    assert.equal(seenGmOpts.length, 1);
    assert.equal(seenGmOpts[0].responseType, 'stream');
    assert.equal(
      resolvedEarly,
      true,
      'First item must emit live from onloadstart reader before stream completes or onload fires'
    );
    assert.equal(result.get(201), 'NIM-live-0');
    assert.equal(result.get(202), 'NIM-live-1');
    assert.deepEqual(emittedItemsBeforeEnd, [
      [201, 'NIM-live-0'],
      [202, 'NIM-live-1'],
    ]);
  });

  it('gmRequestPromise handles missing RESPONSE_TYPE_STREAM, status:0 onloadstart -> onreadystatechange, stalled MV3 stream fallback, unclosed EOF grace, and onabort', async () => {
    const { gmRequestPromise } = await import('../src/client/http.js');
    const prevGM = globalThis.GM_xmlhttpRequest;
    const encoder = new TextEncoder();

    try {
      // 1. Missing RESPONSE_TYPE_STREAM (Violentmonkey/older manager): never sends responseType: 'stream'
      gmRequestPromise.resetStreamSupport();
      const optsNoStream = [];
      const chunks1 = [];
      globalThis.GM_xmlhttpRequest = (opts) => {
        optsNoStream.push(opts);
        setTimeout(() => {
          opts.onprogress?.({ responseText: 'chunk-a ' });
          opts.onload?.({ status: 200, responseText: 'chunk-a chunk-b' });
        }, 5);
        return { abort() {} };
      };
      const r1 = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        onChunk: (c) => chunks1.push(c),
      });
      assert.equal(optsNoStream[0].responseType, undefined);
      assert.equal(r1.responseText, 'chunk-a chunk-b');
      assert.deepEqual(chunks1, ['chunk-a ', 'chunk-b']);

      // 2. status: 0 at onloadstart -> onreadystatechange readyState 2 with status 200 exposes stream
      gmRequestPromise.resetStreamSupport();
      const chunks2 = [];
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          setTimeout(() => {
            opts.onloadstart?.({ status: 0, response: null });
          }, 2);
          setTimeout(() => {
            let i = 0;
            const parts = ['part-1|', 'part-2'];
            opts.onreadystatechange?.({
              readyState: 2,
              status: 200,
              responseHeaders: 'content-type: text/event-stream',
              response: {
                getReader() {
                  return {
                    async read() {
                      if (i < parts.length) {
                        return { done: false, value: encoder.encode(parts[i++]) };
                      }
                      return { done: true, value: undefined };
                    },
                    cancel: async () => {},
                  };
                },
              },
            });
          }, 6);
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );
      const r2 = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        onChunk: (c) => chunks2.push(c),
      });
      assert.equal(r2.status, 200);
      assert.equal(r2.responseText, 'part-1|part-2');
      assert.deepEqual(chunks2, ['part-1|', 'part-2']);

      // 3. Stalled MV3 stream (0 bytes after onloadstart) auto-falls back to plain GM_xmlhttpRequest and caches gmStreamBroken
      gmRequestPromise.resetStreamSupport();
      const seenResponseTypes = [];
      let readerCancelled = false;
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          seenResponseTypes.push(opts.responseType);
          if (opts.responseType === 'stream') {
            setTimeout(() => {
              opts.onloadstart?.({
                status: 200,
                response: {
                  getReader() {
                    return {
                      read: () => new Promise(() => {}),
                      cancel: async () => {
                        readerCancelled = true;
                      },
                    };
                  },
                },
              });
            }, 3);
          } else {
            setTimeout(() => {
              opts.onload?.({ status: 200, responseText: 'plain-fallback-ok' });
            }, 5);
          }
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );
      const r3 = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        streamStartTimeoutMs: 30,
        timeout: 500,
        onChunk: () => {},
      });
      assert.equal(r3.responseText, 'plain-fallback-ok');
      assert.equal(readerCancelled, true);
      assert.deepEqual(seenResponseTypes, ['stream', undefined]);

      // Subsequent call remembers gmStreamBroken and skips responseType: 'stream' immediately
      const r3b = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        onChunk: () => {},
      });
      assert.equal(r3b.responseText, 'plain-fallback-ok');
      assert.deepEqual(seenResponseTypes, ['stream', undefined, undefined]);

      // 4. Unclosed EOF after onload (reader.read never returns done: true) finishes via streamEofGraceMs
      gmRequestPromise.resetStreamSupport();
      const chunks4 = [];
      let eofCancelled = false;
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          let readCount = 0;
          setTimeout(() => {
            opts.onloadstart?.({
              status: 200,
              response: {
                getReader() {
                  return {
                    read() {
                      if (readCount++ === 0) {
                        return Promise.resolve({ done: false, value: encoder.encode('hello-eof') });
                      }
                      return new Promise(() => {});
                    },
                    cancel: async () => {
                      eofCancelled = true;
                    },
                  };
                },
              },
            });
            setTimeout(() => {
              opts.onload?.({ status: 200, responseText: '' });
            }, 8);
          }, 2);
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );
      const r4 = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        streamEofGraceMs: 25,
        timeout: 5000,
        onChunk: (c) => chunks4.push(c),
      });
      assert.equal(r4.status, 200);
      assert.equal(r4.responseText, 'hello-eof');
      assert.equal(eofCancelled, true);
      assert.deepEqual(chunks4, ['hello-eof']);

      // 5. Unexpected onabort rejects promptly instead of hanging until watchdog timeout
      gmRequestPromise.resetStreamSupport();
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          setTimeout(() => {
            opts.onabort?.();
          }, 5);
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );
      await assert.rejects(
        () =>
          gmRequestPromise({
            url: 'https://integrate.api.nvidia.com/v1/chat/completions',
            method: 'POST',
            data: '{}',
            timeout: 10000,
            onChunk: () => {},
          }),
        /Request aborted/
      );
    } finally {
      gmRequestPromise.resetStreamSupport();
      globalThis.GM_xmlhttpRequest = prevGM;
    }
  });

  it('resets eofTimer while chunks keep arriving after onload, retries missing items on mid-JSON SSE cutoff & surfaces failover failures', async (t) => {
    // 1. eofTimer resets on every live chunk after onload so active slow streams are never cut off mid-way
    const { gmRequestPromise } = await import('../src/client/http.js');
    const prevGM = globalThis.GM_xmlhttpRequest;
    const encoder = new TextEncoder();
    try {
      gmRequestPromise.resetStreamSupport();
      const chunks = [];
      globalThis.GM_xmlhttpRequest = Object.assign(
        (opts) => {
          let step = 0;
          const parts = ['chunk-0|', 'chunk-1|', 'chunk-2|', 'chunk-3'];
          setTimeout(() => {
            opts.onloadstart?.({
              status: 200,
              response: {
                getReader() {
                  return {
                    read() {
                      if (step < parts.length) {
                        const value = encoder.encode(parts[step++]);
                        return new Promise((resolve) =>
                          setTimeout(() => resolve({ done: false, value }), 20)
                        );
                      }
                      return Promise.resolve({ done: true, value: undefined });
                    },
                    cancel: async () => {},
                  };
                },
              },
            });
            // Early onload fires after 10ms while chunks continue every 20ms (> 30ms streamEofGraceMs total!)
            setTimeout(() => {
              opts.onload?.({ status: 200, responseText: '' });
            }, 10);
          }, 2);
          return { abort() {} };
        },
        { RESPONSE_TYPE_STREAM: 'stream' }
      );

      const res = await gmRequestPromise({
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        method: 'POST',
        data: '{}',
        streamEofGraceMs: 32,
        timeout: 5000,
        onChunk: (c) => chunks.push(c),
      });
      assert.equal(res.responseText, 'chunk-0|chunk-1|chunk-2|chunk-3');
      assert.equal(chunks.length, 4);
    } finally {
      gmRequestPromise.resetStreamSupport();
      globalThis.GM_xmlhttpRequest = prevGM;
    }

    // 2. Partial SSE cut off mid-JSON (even without finish_reason: 'length') auto-retries ONLY missing items
    const { api, dom, setRequestHandler } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('Nim1: nvapi-PartialFix1'),
      modelPreset: 'nim',
      targetLang: 'English',
    });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    const calls = [];
    setRequestHandler((opts) => {
      const body = JSON.parse(opts.data);
      const sentItems = JSON.parse(body.messages[1].content).items;
      calls.push({ model: body.model, ids: sentItems.map((it) => it.id), count: sentItems.length });
      if (calls.length === 1) {
        // Cutoff with finish_reason: 'stop' or empty after only item 0
        const partial =
          'data: ' +
          JSON.stringify({
            choices: [{ delta: { content: '{"translations":[{"id":0,"text":"First-OK"},{"id":1,"text":"half-' }, finish_reason: null }],
          }) +
          '\n\n';
        setTimeout(() => {
          opts.onprogress?.({ responseText: partial });
          opts.onload?.({ status: 200, responseText: partial });
        }, 0);
        return { abort() {} };
      }
      const rest =
        'data: ' +
        JSON.stringify({
          choices: [
            {
              delta: {
                content: '{"translations":[{"id":0,"text":"Second-OK"},{"id":1,"text":"Third-OK"}]}',
              },
              finish_reason: 'stop',
            },
          ],
        }) +
        '\n\ndata: [DONE]\n\n';
      setTimeout(() => {
        opts.onprogress?.({ responseText: rest });
        opts.onload?.({ status: 200, responseText: rest });
      }, 0);
      return { abort() {} };
    });

    const out = await client.translateBatch(
      [
        { id: 10, text: 'A' },
        { id: 11, text: 'B' },
        { id: 12, text: 'C' },
      ],
      'Title',
      { onItem: () => {} }
    );
    assert.equal(calls.length, 2);
    assert.equal(calls[0].count, 3);
    assert.equal(calls[1].count, 2, 'Retry must request only the 2 missing items');
    assert.equal(out.get(10), 'First-OK');
    assert.equal(out.get(11), 'Second-OK');
    assert.equal(out.get(12), 'Third-OK');

    // 3. Mid-stream network error after item 0 -> if all fallback models also fail on remaining items, error surfaces (never silently succeeds partial)
    const cfgStore2 = new api.ConfigStore();
    cfgStore2.save({
      apiKeys: api.parseApiKeys('Nim2: nvapi-PartialFail2'),
      modelPreset: 'nim',
    });
    const qs2 = new api.QuotaStore();
    const sched2 = new api.KeyModelScheduler(cfgStore2, qs2);
    const client2 = new api.TranslationClient(cfgStore2, qs2, sched2);

    let failAttempt = 0;
    setRequestHandler((opts) => {
      failAttempt += 1;
      if (failAttempt === 1) {
        const partial =
          'data: ' +
          JSON.stringify({
            choices: [{ delta: { content: '{"translations":[{"id":0,"text":"Item0-Done"},' }, finish_reason: null }],
          }) +
          '\n\n';
        setTimeout(() => {
          opts.onprogress?.({ responseText: partial });
          opts.onerror?.({ error: 'Stream dropped mid-response' });
        }, 0);
        return { abort() {} };
      }
      setTimeout(() => {
        opts.onload?.({ status: 404, responseText: '{"error":{"message":"Fallback unavailable"}}' });
      }, 0);
      return { abort() {} };
    });

    await assert.rejects(
      () =>
        client2.translateBatch(
          [
            { id: 20, text: 'X' },
            { id: 21, text: 'Y' },
          ],
          'Title',
          { onItem: () => {} }
        ),
      /Fallback unavailable|Stream dropped|Failed to translate/
    );
  });
});
