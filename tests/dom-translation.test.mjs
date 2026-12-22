import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadUserscriptInJsdom } from './helpers/jsdom-env.mjs';
describe('DOM Translation & Language Detection', () => {
  it('skips English, URLs, numbers while keeping foreign scripts and Latin languages', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    assert.equal(api.shouldSkipText('   123.45 %  ', 'English', 'ja', true), true);
    assert.equal(api.shouldSkipText('https://example.com/abc', 'English', 'ja', true), true);
    assert.equal(
      api.shouldSkipText('This is a complete English sentence about settings.', 'English', 'en', true),
      true
    );
    assert.equal(api.shouldSkipText('Home', 'English', '', true), true);
    assert.equal(api.shouldSkipText('こんにちは世界', 'English', 'ja', true), false);
    assert.equal(api.shouldSkipText('यह एक परीक्षण है', 'English', 'hi', true), false);
    assert.equal(api.shouldSkipText('مرحبا بالعالم', 'English', 'ar', true), false);
    assert.equal(api.shouldSkipText('Привет мир', 'English', 'ru', true), false);
    assert.equal(api.shouldSkipText('Esta es una página de prueba para todos.', 'English', 'es', true), false);
    assert.equal(api.shouldSkipText('Bonjour tout le monde, comment ça va ?', 'English', 'fr', true), false);
    assert.equal(api.shouldSkipText('Das ist eine gute Seite für alle.', 'English', 'de', true), false);
    assert.equal(api.shouldSkipText('Ini adalah halaman untuk semua orang.', 'English', 'id', true), false);
    assert.equal(api.shouldSkipText('Home', 'English', 'fr', true), false);
    assert.equal(
      api.shouldSkipText('You can read more about this in the settings page.', 'English', 'fr', true),
      true
    );
  });

  it('serializes inline blocks, reorders preserving DOM element references, restores snapshots, and supports bilingual & opaque fallbacks', (t) => {
    const { api, dom, document } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p id="target">Click <a href="/go" class="cta"><b>here</b></a> for <code>x()</code> &lt;more&gt;</p></body></html>'
    );
    t.after(() => dom.window.close());

    const p = document.getElementById('target');
    const a = p.querySelector('a');
    const codeEl = p.querySelector('code');

    const unit = api.serializeInlineBlock(p);
    assert.ok(unit);
    assert.equal(unit.serialized, 'Click <0><1>here</1></0> for <2/> &lt;more&gt;');

    const snapshots = new WeakMap();
    const res = api.applyInlineBlockTranslation(
      unit,
      'Para <2/> &lt;más&gt; haz clic <0><1>aquí</1></0>',
      'replace',
      document,
      snapshots
    );
    assert.equal(res.ok, true);
    assert.equal(res.fallback, false);
    assert.equal(p.contains(a), true, 'Original <a> element instance must remain in DOM');
    assert.equal(a.getAttribute('href'), '/go');
    assert.equal(p.contains(codeEl), true);
    assert.equal(p.textContent, 'Para x() <más> haz clic aquí');

    api.restoreElementSnapshot(p, snapshots.get(p));
    assert.equal(p.textContent, 'Click here for x() <more>');

    const biRes = api.applyInlineBlockTranslation(
      unit,
      'Para <2/> &lt;más&gt; haz clic <0><1>aquí</1></0>',
      'bilingual',
      document,
      snapshots
    );
    assert.equal(biRes.ok, true);
    const biSpan = p.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(biSpan);
    assert.equal(a.textContent, 'here');

    // Malformed tag / missing opaque tag must safely reject without mutating
    const childCountBefore = p.childNodes.length;
    const badRes = api.applyInlineBlockTranslation(
      unit,
      'Broken <0>tag without opaque and <99>unknown</99>',
      'replace',
      document,
      snapshots
    );
    assert.equal(badRes.ok, false);
    assert.equal(badRes.fallback, true);
    assert.equal(p.childNodes.length, childCountBefore);

    // Empty paired opaque tag <2></2> must be accepted equivalently to <2/>
    const parsedEmptyOpaque = api.parsePlaceholderTokens(
      'See <0><1>link</1></0> <2></2>',
      unit.nodeMap
    );
    assert.ok(Array.isArray(parsedEmptyOpaque));

    const rejectedNonEmptyOpaque = api.parsePlaceholderTokens(
      'See <0><1>link</1></0> <2>oops</2>',
      unit.nodeMap
    );
    assert.equal(rejectedNonEmptyOpaque, null);
  });

  it('respects batchMaxChars and batchMaxItems in buildBatches', (t) => {
    const { api, dom } = loadUserscriptInJsdom();
    t.after(() => dom.window.close());

    const units = [
      { id: 1, text: 'a'.repeat(40) },
      { id: 2, text: 'b'.repeat(40) },
      { id: 3, text: 'c'.repeat(40) },
      { id: 4, text: 'd'.repeat(10) },
      { id: 5, text: 'e'.repeat(10) },
    ];
    const byChars = api.buildBatches(units, 85, 10);
    assert.equal(byChars.length, 2);
    assert.deepEqual(
      JSON.parse(JSON.stringify(byChars.map((b) => b.map((u) => u.id)))),
      [[1, 2], [3, 4, 5]]
    );

    const byItems = api.buildBatches(units, 10000, 2);
    assert.equal(byItems.length, 3);
    assert.deepEqual(
      JSON.parse(JSON.stringify(byItems.map((b) => b.length))),
      [2, 2, 1]
    );
  });

  it('skips hidden elements via real CSS rules, inline display:none, hidden attr, and visibility:hidden', (t) => {
    const { api, dom, document } = loadUserscriptInJsdom(`
      <!doctype html>
      <html>
        <head><style>.css-hidden { display: none; }</style></head>
        <body>
          <div class="css-hidden"><p>Menu CSS caché</p></div>
          <div style="display: none"><p>Menu inline caché</p></div>
          <p hidden>Texte caché</p>
          <p style="visibility: hidden">Invisible</p>
          <p>Visible texte</p>
        </body>
      </html>
    `);
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1') });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    const translator = new api.DomTranslator(cfgStore, cache, client);

    translator._scanRoot(document.body);
    assert.equal(translator.pendingQueue.length, 1);
    assert.equal(translator.pendingQueue[0].text, 'Visible texte');
  });

  it('discovers text & attributes cleanly when translateAttributes=true', (t) => {
    const { api, dom, document } = loadUserscriptInJsdom(
      '<!doctype html><html><body><section><p>Bonjour tout le monde</p><input placeholder="Rechercher ici"></section></body></html>'
    );
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('K1: key1'),
      translateAttributes: true,
      skipSameLang: true,
    });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    const translator = new api.DomTranslator(cfgStore, cache, client);

    translator._scanRoot(document.body);
    assert.equal(translator.pendingQueue.length, 2);
    assert.equal(translator.pendingQueue[0].kind, 'text');
    assert.equal(translator.pendingQueue[0].text, 'Bonjour tout le monde');
    assert.equal(translator.pendingQueue[1].kind, 'attr');
    assert.equal(translator.pendingQueue[1].attr, 'placeholder');
    assert.equal(translator.pendingQueue[1].text, 'Rechercher ici');
  });

  it('deduplicates 60 repeating DOM nodes + title into 1 single API call', async (t) => {
    const phrases = ['Répondre', 'Partager', 'Lire la suite', 'Paramètres', 'Accueil', 'Connexion'];
    const pHtml = Array.from({ length: 60 }, (_, i) => `<p>${phrases[i % phrases.length]}</p>`).join('');
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      `<!doctype html><html><head><title>Page de test</title></head><body>${pHtml}</body></html>`
    );
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), enableCache: false });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    let doneResolve;
    const donePromise = new Promise((r) => {
      doneResolve = r;
    });
    let toastMsg = '';
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        if (st === 'translated') doneResolve();
      },
      onToast: (msg) => {
        toastMsg = msg;
      },
    });

    let apiCallCount = 0;
    let sentItemCount = 0;
    setRequestHandler((opts) => {
      apiCallCount += 1;
      const reqBody = JSON.parse(opts.data);
      const items = JSON.parse(reqBody.contents[0].parts[0].text).items;
      sentItemCount = items.length;
      const translations = items.map((it) => ({ id: it.id, text: `EN:${it.text}` }));
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            { finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } },
          ],
        }),
      });
      return { abort() {} };
    });

    translator.start();
    await donePromise;

    assert.equal(apiCallCount, 1);
    assert.equal(sentItemCount, 7);
    assert.equal(document.title, 'EN:Page de test');
    assert.equal(translator.pageApiCalls, 1);
    assert.match(toastMsg, /1 API call/);
    const allPs = Array.from(document.querySelectorAll('p'));
    assert.equal(allPs.length, 60);
    allPs.forEach((p, idx) => {
      assert.equal(p.textContent, `EN:${phrases[idx % phrases.length]}`);
    });
  });

  it('preserves error toast on failure, resets state to idle, and succeeds on retry', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><head><title>Test Page</title></head><body><p id="msg">Bonjour</p></body></html>'
    );
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), enableCache: false });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    const states = [];
    const toasts = [];
    let resolveIdle;
    const idlePromise = new Promise((r) => {
      resolveIdle = r;
    });

    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        states.push(st);
        if (states.length >= 2 && st === 'idle') resolveIdle();
      },
      onToast: (msg, kind) => {
        toasts.push({ msg, kind });
      },
    });

    setRequestHandler((opts) => {
      opts.onload({
        status: 500,
        responseText: JSON.stringify({ error: { message: 'Internal server error' } }),
      });
      return { abort() {} };
    });

    translator.start();
    await idlePromise;

    const msgEl = document.getElementById('msg');
    assert.equal(translator.state, 'idle');
    assert.equal(msgEl.textContent, 'Bonjour');
    assert.equal(toasts.length, 1);
    assert.equal(toasts[0].kind, 'error');
    assert.doesNotMatch(toasts[0].msg, /Translated in/);

    quotaStore.resetAll();
    let resolveTranslated;
    const translatedPromise = new Promise((r) => {
      resolveTranslated = r;
    });
    translator.hooks.onStateChange = (st) => {
      if (st === 'translated') resolveTranslated();
    };
    setRequestHandler((opts) => {
      const reqBody = JSON.parse(opts.data);
      const items = JSON.parse(reqBody.contents[0].parts[0].text).items;
      const translations = items.map((it) => ({
        id: it.id,
        text: it.text === 'Bonjour' ? 'Hello' : `EN:${it.text}`,
      }));
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [
            { finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } },
          ],
        }),
      });
      return { abort() {} };
    });

    translator.start();
    await translatedPromise;
    assert.equal(msgEl.textContent, 'Hello');
  });

  it('hardens DIV qualification, computed block rejection, ruby/font inline tags, <br> segmentation, crossed/split tags, in-place text preservation, lang-detect, and cache safety', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(`
      <!doctype html>
      <html>
        <head><title>Hardening</title></head>
        <body>
          <div id="div-sentence"><span>彼は</span><a href="/tokyo">東京</a><span>に行きました</span></div>
          <div id="nav-blocks"><a style="display:block" href="/1">ホームへ</a><a style="display:block" href="/2">設定へ</a></div>
          <p id="ruby-p">彼は<ruby>東京<rt>とうきょう</rt></ruby>と<font color="red">京都</font>へ行った</p>
          <div id="chapter">第一行<br><br>第二行 <b>太字</b><br><br>第三行</div>
          <p id="inplace-p">Bonjour <a href="/x" id="orig-link">le monde</a> ici</p>
        </body>
      </html>
    `);
    t.after(() => dom.window.close());

    // 1. DIV without direct text node qualifies when >= 2 inline text nodes, while display:block children do not merge
    const divSentence = document.getElementById('div-sentence');
    const divUnit = api.serializeInlineBlock(divSentence);
    assert.ok(divUnit, 'Inline-wrapped DIV sentence should serialize as 1 block');
    assert.equal(divUnit.serialized, '<0>彼は</0><1>東京</1><2>に行きました</2>');

    const navBlocks = document.getElementById('nav-blocks');
    assert.equal(api.serializeInlineBlock(navBlocks), null, 'Computed block-display children must not merge');

    // 2. Ruby + <rt> opaque + <font> inline
    const rubyP = document.getElementById('ruby-p');
    const rubyUnit = api.serializeInlineBlock(rubyP);
    assert.ok(rubyUnit);
    assert.equal(rubyUnit.serialized, '彼は<0>東京<1/></0>と<2>京都</2>へ行った');

    // 3. Multi-<br> container segments cleanly & round-trips bilingual + replace + showOriginal/showTranslated
    const chapterEl = document.getElementById('chapter');
    assert.equal(api.serializeInlineBlock(chapterEl), null, 'Multi-<br> container defers to serializeBrSegments');
    const segs = api.serializeBrSegments(chapterEl);
    assert.equal(segs.length, 1);
    assert.equal(segs[0].serialized, '第二行 <0>太字</0>');

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), enableCache: true, displayMode: 'bilingual' });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    let doneResolve;
    const donePromise = new Promise((r) => {
      doneResolve = r;
    });
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        if (st === 'translated') doneResolve();
      },
    });

    setRequestHandler((opts) => {
      const items = JSON.parse(JSON.parse(opts.data).contents[0].parts[0].text).items;
      const translations = items.map((it) => {
        // Inject space inside tag (<1 />) and duplicate/split inline tag <0> to exercise hardening
        if (it.text.includes('<1/>')) {
          return { id: it.id, text: 'He went to <0>Tokyo<1 /></0> and <2>Kyoto</2>' };
        }
        return { id: it.id, text: `EN:${it.text}` };
      });
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } }],
        }),
      });
      return { abort() {} };
    });

    translator.start();
    await donePromise;

    // Ruby block preserved <rt> furigana untouched and inserted bilingual span
    assert.ok(rubyP.querySelector('rt').textContent === 'とうきょう');
    assert.ok(rubyP.querySelector('[data-gpt-bilingual="1"]').textContent.includes('Kyoto'));

    // Chapter <br> segment bilingual span placed directly before following <br>, not at end of #chapter
    const segSpan = chapterEl.querySelector('[data-gpt-bilingual="1"][data-gpt-bilingual-seg="0"]');
    assert.ok(segSpan);
    assert.equal(segSpan.nextSibling.tagName, 'BR');

    // Original plain text lines keep original text & get bilingual sibling spans cleanly
    assert.equal(chapterEl.firstChild.nodeValue, '第一行');
    assert.equal(chapterEl.firstChild.nextSibling.getAttribute('data-gpt-bilingual'), '1');
    assert.equal(chapterEl.firstChild.nextSibling.textContent, 'EN:第一行');

    // showOriginal() removes all bilingual spans (block + text) & restores plain text, showTranslated() restores both
    translator.showOriginal();
    assert.equal(chapterEl.querySelector('[data-gpt-bilingual="1"]'), null);
    assert.equal(chapterEl.firstChild.nodeValue, '第一行');
    translator.showTranslated();
    assert.ok(chapterEl.querySelector('[data-gpt-bilingual="1"][data-gpt-bilingual-seg="0"]'));
    assert.equal(chapterEl.firstChild.nextSibling.getAttribute('data-gpt-bilingual'), '1');

    // 4. Forgiving parsePlaceholderTokens (<2 />, crossed tags, unclosed inline tag) & strict opaque rejection
    translator.showOriginal();
    const inplaceP = document.getElementById('inplace-p');
    const inplaceUnit = api.serializeInlineBlock(inplaceP);
    const origLink = document.getElementById('orig-link');
    const origFirstTextNode = inplaceP.firstChild;

    // 5. Unchanged structure applies in-place without replacing Text node instances
    const inPlaceRes = api.applyInlineBlockTranslation(
      inplaceUnit,
      'Hello <0>world</0> here',
      'replace',
      document,
      new WeakMap()
    );
    assert.equal(inPlaceRes.ok, true);
    assert.equal(inplaceP.firstChild, origFirstTextNode, 'Text node instance should be reused in-place');
    assert.equal(inplaceP.textContent, 'Hello world here');

    // 6. Split/duplicate inline tags preserve both halves cleanly
    const splitSnapshots = new WeakMap();
    const splitRes = api.applyInlineBlockTranslation(
      inplaceUnit,
      '<0>Hello</0> everyone <0>here</0>',
      'replace',
      document,
      splitSnapshots
    );
    assert.equal(splitRes.ok, true);
    assert.equal(inplaceP.contains(origLink), true);
    assert.equal(inplaceP.textContent, 'Hello everyone here');
    api.restoreElementSnapshot(inplaceP, splitSnapshots.get(inplaceP));
    assert.equal(inplaceP.textContent, 'Hello world here');

    // Crossed inline tags & unclosed inline tags auto-repair on a 2-inline block
    const crossNodeMap = new Map([
      [0, { type: 'inline', node: origLink }],
      [1, { type: 'inline', node: document.createElement('b') }],
    ]);
    const crossed = api.parsePlaceholderTokens('<0>a <1>b</0> c</1>', crossNodeMap);
    assert.ok(Array.isArray(crossed));
    const unclosed = api.parsePlaceholderTokens('Hi <0>there', crossNodeMap);
    assert.ok(Array.isArray(unclosed));

    // Opaque tag cannot be auto-closed if non-empty/missing
    const badOpaque = api.parsePlaceholderTokens('He went <0>Tokyo</0> <2>Kyoto</2>', rubyUnit.nodeMap);
    assert.equal(badOpaque, null);

    // 7. Ambiguous Spanish/Portuguese phrases must not be skipped as English
    assert.equal(api.shouldSkipText('No me gusta nada', 'English', '', true), false);
    assert.equal(api.shouldSkipText('Do que a gente', 'English', '', true), false);

    // 8. Malformed block response via _dispatchBatch does not poison cache
    cfgStore.save({ style: 'concise', enableCache: true });
    cache.clear();
    setRequestHandler((opts) => {
      const items = JSON.parse(JSON.parse(opts.data).contents[0].parts[0].text).items;
      const translations = items.map((it) => ({ id: it.id, text: 'Broken <99/>' }));
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } }],
        }),
      });
      return { abort() {} };
    });
    const badTranslator = new api.DomTranslator(cfgStore, cache, client);
    badTranslator.state = 'translating';
    const dummyBlock = {
      id: 99,
      kind: 'block',
      element: rubyP,
      blockUnit: rubyUnit,
      text: rubyUnit.serialized,
      key: 'bad_cache_test',
    };
    await badTranslator._dispatchBatch([{ id: 99, text: rubyUnit.serialized, units: [dummyBlock] }]);
    assert.equal(cache.get('English', 'concise', rubyUnit.serialized), null);
  });

  it('excludes lowercase math/svg & KaTeX/MathJax/code trees, isolates flex/grid rows, and hardens cross-device mounting', async (t) => {
    const { UI_CSS } = await import('../src/ui/styles/index.js');
    assert.match(UI_CSS, /--gpt-css-ready:\s*1/);
    assert.match(UI_CSS, /100dvh/);

    const { api, dom, window, document } = loadUserscriptInJsdom(`
      <!doctype html>
      <html>
        <head><style>.flex-opt { display: flex; }</style></head>
        <body>
          <div class="pp-nav-dropdown">
            <a href="/a">模擬試験</a>
            <a href="/b">トピック別</a>
          </div>
          <ul>
            <li class="flex-opt"><span class="pp-opt-mark">A</span><span class="pp-opt-text">正しい出力は9です</span></li>
          </ul>
          <span class="katex"><span class="katex-mathml"><math><semantics><mrow><mi>x</mi><mo>≥</mo><mn>10</mn></mrow><annotation>(j=9!) \\wedge (i \\geq 10)</annotation></semantics></math></span></span>
          <mjx-container><math><mtext>合計</mtext></math></mjx-container>
          <pre><code class="hljs">int a = 6;</code></pre>
          <p id="prose">次の文は翻訳されるべきです</p>
        </body>
      </html>
    `);

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), targetLang: 'English', skipSameLang: true });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);
    const translator = new api.DomTranslator(cfgStore, cache, client);

    translator._scanRoot(document.body);
    const texts = translator.pendingQueue.map((u) => u.text);

    // 0 math / code / MathJax / KaTeX units extracted
    assert.equal(texts.some((x) => x.includes('wedge') || x.includes('合計') || x.includes('int a')), false);
    // Link dropdown & flex row must NOT merge into 1 block unit; child text translates individually
    assert.equal(texts.some((x) => x.includes('<0>A</0>')), false);
    assert.equal(texts.some((x) => x.includes('<0>模擬試験</0>')), false);
    assert.ok(texts.includes('模擬試験'));
    assert.ok(texts.includes('正しい出力は9です'));
    assert.ok(texts.includes('次の文は翻訳されるべきです'));

    // Cross-device host resilience, custom tag, and CSS sentinel fallback
    const ui = new api.TranslatorUI(cfgStore, quotaStore, cache, client, translator);
    // Simulate cross-realm adoptedStyleSheets silently failing to apply --gpt-css-ready
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    assert.equal(ui.host.tagName.toLowerCase(), 'gpt-translator-host');
    assert.ok(ui.shadow.querySelector('style[data-gpt-style="1"]'), 'Fallback style tag must ensure styles load');

    // Detach host -> ensureMounted restores it cleanly
    ui.host.remove();
    assert.equal(ui.host.isConnected, false);
    ui.ensureMounted();
    assert.equal(ui.host.isConnected, true);

    // Viewport vars sync on visualViewport/resize
    window.dispatchEvent(new window.Event('resize'));
    assert.ok(ui.host.style.getPropertyValue('--gpt-vvh'));
  });

  it('supports plain-text bilingual toggle, sandbox tap guard, and fetch() fallback on GM_xmlhttpRequest error', async (t) => {
    const { api, dom, window, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><p id="plain">Bonjour monde</p><button id="btn">Envoyer</button></body></html>'
    );

    const cfgStore = new api.ConfigStore();
    cfgStore.save({ apiKeys: api.parseApiKeys('K1: key1'), displayMode: 'bilingual', enableCache: false });
    const quotaStore = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, quotaStore);
    const client = new api.GeminiClient(cfgStore, quotaStore, sched);

    let translatedResolve;
    const translatedPromise = new Promise((r) => {
      translatedResolve = r;
    });
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (st) => {
        if (st === 'translated') translatedResolve();
      },
    });

    setRequestHandler((opts) => {
      const items = JSON.parse(JSON.parse(opts.data).contents[0].parts[0].text).items;
      const translations = items.map((it) => ({
        id: it.id,
        text: it.text === 'Bonjour monde' ? 'Hello world' : 'Submit',
      }));
      opts.onload({
        status: 200,
        responseText: JSON.stringify({
          candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ translations }) }] } }],
        }),
      });
      return { abort() {} };
    });

    translator.start();
    await translatedPromise;

    const p = document.getElementById('plain');
    const btn = document.getElementById('btn');
    assert.equal(p.firstChild.nodeValue, 'Bonjour monde');
    const pBi = p.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(pBi);
    assert.equal(pBi.textContent, 'Hello world');
    assert.match(pBi.getAttribute('style'), /display:block/);

    const btnBi = btn.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(btnBi);
    assert.equal(btnBi.textContent, 'Submit');
    assert.match(btnBi.getAttribute('style'), /display:inline-block/);

    // Toggle to replace mode via showOriginal -> showTranslated
    cfgStore.save({ displayMode: 'replace' });
    translator.showOriginal();
    assert.equal(p.querySelector('[data-gpt-bilingual="1"]'), null);
    translator.showTranslated();
    assert.equal(p.querySelector('[data-gpt-bilingual="1"]'), null);
    assert.equal(p.textContent, 'Hello world');
    assert.equal(btn.textContent, 'Submit');

    // Sandbox tap guard: pointerdown inside pill followed immediately by mismatched document pointerdown keeps pill expanded
    const ui = new api.TranslatorUI(cfgStore, quotaStore, cache, client, translator);
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
      dom.window.close();
    });

    ui.expandPill(0);
    assert.equal(ui.isExpanded, true);
    const pdInside = new window.Event('pointerdown', { bubbles: true, cancelable: true });
    pdInside.pointerType = 'touch';
    pdInside.pointerId = 1;
    ui.pillGearBtn.dispatchEvent(pdInside);

    const pdProxy = new window.Event('pointerdown', { bubbles: false, cancelable: true });
    pdProxy.pointerType = 'touch';
    pdProxy.composedPath = () => [];
    document.dispatchEvent(pdProxy);
    assert.equal(ui.isExpanded, true, 'Sandbox proxy pointerdown within 150ms must not self-dock pill');

    // GM_xmlhttpRequest onerror automatically falls back to CORS fetch() for Gemini API URLs
    const { gmRequestPromise } = await import('../src/client/http.js');
    const prevGM = globalThis.GM_xmlhttpRequest;
    const prevFetch = globalThis.fetch;
    globalThis.GM_xmlhttpRequest = (opts) => {
      setTimeout(() => opts.onerror && opts.onerror({ error: 'MV3 worker asleep' }), 0);
      return { abort() {} };
    };
    let fetchCalled = 0;
    globalThis.fetch = async () => {
      fetchCalled += 1;
      return {
        status: 200,
        headers: { get: () => null },
        text: async () => '{"ok":true}',
      };
    };
    try {
      const fbRes = await gmRequestPromise({
        url: 'https://generativelanguage.googleapis.com/v1beta/models',
        method: 'GET',
        headers: {},
      });
      assert.equal(fetchCalled, 1);
      assert.equal(fbRes.status, 200);
      assert.equal(fbRes.responseText, '{"ok":true}');
    } finally {
      globalThis.GM_xmlhttpRequest = prevGM;
      globalThis.fetch = prevFetch;
    }
  });

  it('preserves translated text when Chinese novel comment popups re-render DOM (0 extra API calls)', async (t) => {
    const { api, dom, document, setRequestHandler } = loadUserscriptInJsdom(
      '<!doctype html><html><body><div id="chapter"><p id="p0">第一段话</p><p id="p1">第二段话 <span class="comment-btn">12</span></p></div></body></html>'
    );
    t.after(() => dom.window.close());

    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('K1: AIzaPreserveTestKey1'),
      targetLang: 'English',
      observeDynamic: false,
      enableCache: false,
    });
    const qs = new api.QuotaStore();
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.TranslationClient(cfgStore, qs, sched);

    let apiCallCount = 0;
    let doneResolve;
    const donePromise = new Promise((r) => {
      doneResolve = r;
    });

    const cache = new api.TranslationCache(() => 100);
    const translator = new api.DomTranslator(cfgStore, cache, client, {
      onStateChange: (s) => {
        if (s === 'translated') doneResolve();
      },
    });
    t.after(() => translator.showOriginal());

    setRequestHandler((opts) => {
      apiCallCount += 1;
      const body = JSON.parse(opts.data);
      const sent = JSON.parse(body.contents[0].parts[0].text).items;
      const translations = sent.map((it) => ({
        id: it.id,
        text: it.text.includes('第一段话')
          ? 'First paragraph'
          : it.text.replace('第二段话', 'Second paragraph'),
      }));
      setTimeout(() => {
        opts.onload({
          status: 200,
          responseText: JSON.stringify({
            candidates: [
              { content: { parts: [{ text: JSON.stringify({ translations }) }] }, finishReason: 'STOP' },
            ],
          }),
        });
      }, 5);
      return { abort() {} };
    });

    translator.start();
    await donePromise;

    assert.equal(apiCallCount, 1);
    assert.equal(document.getElementById('p0').textContent, 'First paragraph');
    assert.equal(document.getElementById('p1').firstChild.nodeValue.trim(), 'Second paragraph');

    // 1. In-place characterData revert on plain paragraph text node
    const p0 = document.getElementById('p0');
    p0.firstChild.nodeValue = '第一段话';
    await new Promise((r) => setTimeout(r, 95));
    assert.equal(p0.textContent, 'First paragraph');
    assert.equal(apiCallCount, 1);

    // 2. Framework re-renders p1 children when clicking paragraph comment icon (preserving live listener)
    const p1 = document.getElementById('p1');
    p1.textContent = '';
    p1.appendChild(document.createTextNode('第二段话 '));
    const liveBadge = document.createElement('span');
    liveBadge.className = 'comment-btn active';
    liveBadge.textContent = '12';
    let badgeClicked = 0;
    liveBadge.addEventListener('click', () => {
      badgeClicked += 1;
    });
    p1.appendChild(liveBadge);

    await new Promise((r) => setTimeout(r, 95));
    assert.equal(p1.firstChild.nodeValue.trim(), 'Second paragraph');
    assert.equal(p1.contains(liveBadge), true, 'Re-rendered inline badge element must stay live');
    liveBadge.click();
    assert.equal(badgeClicked, 1);
    assert.equal(apiCallCount, 1);

    // 3. Brand-new <p> replacement + newly mounted comment modal quoting the Chinese line
    const chapter = document.getElementById('chapter');
    const replacementP = document.createElement('p');
    replacementP.id = 'p0-rerendered';
    replacementP.textContent = '第一段话';
    chapter.replaceChild(replacementP, p0);

    const commentPopup = document.createElement('div');
    commentPopup.className = 'comment-popup';
    commentPopup.innerHTML = '<p class="quoted">第一段话</p><div class="comment">Good chapter!</div>';
    document.body.appendChild(commentPopup);

    await new Promise((r) => setTimeout(r, 95));
    assert.equal(replacementP.textContent, 'First paragraph');
    assert.equal(commentPopup.querySelector('.quoted').textContent, 'First paragraph');
    assert.equal(apiCallCount, 1, 'Restoring re-rendered & quoted Chinese text must use 0 extra API calls');

    // 4. Bilingual mode: removing data-gpt-bilingual span restores it; Flush Cache vs Clear Page stay independent
    cfgStore.save({ displayMode: 'bilingual' });
    translator.showOriginal();
    translator.showTranslated();
    const biSpan = p1.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(biSpan);
    biSpan.remove();

    await new Promise((r) => setTimeout(r, 95));
    const restoredBiSpan = p1.querySelector('[data-gpt-bilingual="1"]');
    assert.ok(restoredBiSpan, 'Stripped bilingual translation span must auto-restore');
    assert.equal(apiCallCount, 1);

    const ui = new api.TranslatorUI(cfgStore, qs, cache, client, translator);
    ui.mount();
    t.after(() => {
      if (ui.hostObserver) ui.hostObserver.disconnect();
      ui.dockPill();
      if (ui.scrollFadeTimer) clearTimeout(ui.scrollFadeTimer);
    });
    ui.openDrawer('translate');

    cache.set('English', 'natural', 'cached-chapter-line', 'Translated cached line');
    assert.equal(cache.size(), 1);
    const flushBtn = ui.shadow.querySelector('[data-action="flush-cache"]');
    const clearPageBtn = ui.shadow.querySelector('[data-action="clear-session"]');
    assert.ok(flushBtn);
    assert.ok(clearPageBtn);

    flushBtn.click();
    assert.equal(cache.size(), 0, 'Flush Cache must wipe persistent cache only');
    assert.ok(translator.sessionTranslations.size > 0, 'Flush Cache must keep active page session intact');
    assert.ok(p1.querySelector('[data-gpt-bilingual="1"]'), 'Flush Cache must not revert translated page');

    cache.set('English', 'natural', 'cached-chapter-line', 'Translated cached line');
    clearPageBtn.click();
    await new Promise((r) => setTimeout(r, 95));
    assert.equal(translator.sessionTranslations.size, 0, 'Clear Page must clear in-memory session');
    assert.equal(translator.state, 'idle', 'Clear Page must reset translator state to idle');
    assert.equal(cache.size(), 1, 'Clear Page must not wipe persistent disk cache');
    assert.equal(p1.querySelector('[data-gpt-bilingual="1"]'), null);
    assert.equal(p1.firstChild.nodeValue.trim(), '第二段话');
    assert.equal(replacementP.textContent, '第一段话');
  });

  it('enforces placeholder link/self-closing/reuse/nesting guards, restores multiple attrs, isolates segment fallback, strips clone attrs, and caches computed styles', async (t) => {
    const { stripClonedAttrsRecursively } = await import('../src/dom/inline-blocks.js');
    const { beginStyleCache, endStyleCache, isDisplayNone } = await import('../src/dom/filters.js');

    const { api, dom, window, document } = loadUserscriptInJsdom(`
      <!doctype html>
      <html>
        <body>
          <input id="multi-attr" type="text" placeholder="Rechercher" title="Aide de recherche" />
          <input id="submit-btn" type="submit" value="Envoyer" />
          <p id="seg-p"><span>第一段</span><br><span id="seg-link-wrap"><a id="seg-a" href="https://example.com">リンク</a> ここ</span><br><span>第三段</span></p>
        </body>
      </html>
    `);
    t.after(() => dom.window.close());

    // 1. Placeholder guards: missing link, self-closing inline, self-nesting, >4 reuse
    const aEl = document.getElementById('seg-a');
    const bEl = document.createElement('b');
    const guardMap = new Map([
      [0, { type: 'inline', node: aEl }],
      [1, { type: 'inline', node: bEl }],
    ]);
    assert.equal(api.parsePlaceholderTokens('Dropped link <1>bold</1>', guardMap), null);
    assert.equal(api.parsePlaceholderTokens('Self-closing <0/>', guardMap), null);
    assert.equal(api.parsePlaceholderTokens('<0>outer <0>inner</0></0>', guardMap), null);
    assert.equal(
      api.parsePlaceholderTokens('<0>1</0><0>2</0><0>3</0><0>4</0><0>5</0>', guardMap),
      null
    );
    assert.ok(Array.isArray(api.parsePlaceholderTokens('<0>1</0><0>2</0><0>3</0><0>4</0>', guardMap)));

    // 2. stripClonedAttrsRecursively removes id, name, for, autofocus, popover, and on* handlers
    const cloneTarget = document.createElement('div');
    cloneTarget.innerHTML =
      '<label id="x" name="n" for="f" autofocus popover="auto" onclick="evil()"><span id="y" onmouseover="x()">Text</span></label>';
    stripClonedAttrsRecursively(cloneTarget);
    const label = cloneTarget.firstChild;
    for (const attr of ['id', 'name', 'for', 'autofocus', 'popover', 'onclick']) {
      assert.equal(label.hasAttribute(attr), false, `Expected ${attr} stripped`);
    }
    assert.equal(label.firstChild.hasAttribute('id'), false);
    assert.equal(label.firstChild.hasAttribute('onmouseover'), false);

    // 3. Multi-attribute restore (placeholder + title) & submit value NOT translated
    const cfgStore = new api.ConfigStore();
    cfgStore.save({
      apiKeys: api.parseApiKeys('K1: key1'),
      targetLang: 'English',
      translateAttributes: true,
      enableCache: false,
    });
    const qs = new api.QuotaStore();
    const cache = new api.TranslationCache(() => 100);
    const sched = new api.KeyModelScheduler(cfgStore, qs);
    const client = new api.GeminiClient(cfgStore, qs, sched);
    const translator = new api.DomTranslator(cfgStore, cache, client);

    translator._scanRoot(document.body);
    const attrUnits = translator.pendingQueue.filter((u) => u.kind === 'attr');
    assert.equal(attrUnits.some((u) => u.attr === 'value'), false, 'Submit input value must not be translated');
    const multiUnits = attrUnits.filter((u) => u.element.id === 'multi-attr');
    assert.equal(multiUnits.length, 2);
    for (const u of multiUnits) {
      translator._applyUnitTranslation(u, u.attr === 'placeholder' ? 'Search' : 'Search help');
    }
    const multiEl = document.getElementById('multi-attr');
    assert.equal(multiEl.getAttribute('placeholder'), 'Search');
    assert.equal(multiEl.getAttribute('title'), 'Search help');
    translator.showOriginal();
    assert.equal(multiEl.getAttribute('placeholder'), 'Rechercher');
    assert.equal(multiEl.getAttribute('title'), 'Aide de recherche');

    // 4. <br> segment fallback walks only segmentNodes (does not touch sibling segment text nodes)
    const segP = document.getElementById('seg-p');
    const segUnits = api.serializeBrSegments(segP);
    const linkSeg = segUnits.find((s) => s.serialized.includes('リンク'));
    assert.ok(linkSeg);
    translator.clearSession();
    translator._applyUnitTranslation(
      { id: 500, kind: 'block', element: segP, blockUnit: linkSeg, text: linkSeg.serialized, key: 'seg_fb' },
      'Broken <99/>'
    );
    const fbTexts = translator.pendingQueue.map((u) => u.text);
    assert.ok(fbTexts.includes('リンク'));
    assert.ok(fbTexts.includes('ここ'));
    assert.equal(fbTexts.includes('第一段'), false);
    assert.equal(fbTexts.includes('第三段'), false);

    // 5. beginStyleCache / endStyleCache memoizes getComputedStyle inside scan window
    const prevGlobalWindow = globalThis.window;
    let gcsCalls = 0;
    globalThis.window = {
      getComputedStyle: (el) => {
        gcsCalls += 1;
        return window.getComputedStyle(el);
      },
    };
    try {
      beginStyleCache();
      isDisplayNone(segP);
      isDisplayNone(segP);
      isDisplayNone(segP);
      assert.equal(gcsCalls, 1, 'Style cache should avoid repeated getComputedStyle on same element');
    } finally {
      endStyleCache();
      if (prevGlobalWindow === undefined) delete globalThis.window;
      else globalThis.window = prevGlobalWindow;
    }
  });
});
