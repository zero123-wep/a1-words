/* ===== b306: سلسلة مزوّدي الكوتش المجانيين (مواصفة a1-coach-failover.md) =====
   الترتيب إلزامي: بمفتاح الأول، والـkeyless آخر خط. مفيش أي طلب متوازي على المزوّدين،
   وفاصل ثانية بين كل طلبين. أي مفتاح مش موجود = تخطٍّ من غير طلب. */
(function () {
  var PROVIDERS = [
    { id: 'groq', kind: 'keyed', model: 'openai/gpt-oss-120b', url: 'https://api.groq.com/openai/v1/chat/completions', style: 'openai' },
    { id: 'gemini', kind: 'keyed', model: 'gemini-3.5-flash-lite', alt: 'gemini-3.8-flash', style: 'gemini' },
    { id: 'openrouter', kind: 'keyed', style: 'openrouter', url: 'https://openrouter.ai/api/v1/chat/completions' },
    { id: 'apiaifree', kind: 'keyless', model: 'free-ai', url: 'https://api.apiaifree.com/v1/chat/completions', style: 'openai' },
    { id: 'freeai', kind: 'keyless', model: 'auto', url: 'https://api.free.ai/v1/chat/completions', style: 'openai' },
    /* b562: apisfreellm بيفشل بانتظام — آخر القائمة، وموجود زي ما المستخدم طلب */
    { id: 'apisfreellm', kind: 'keyless', model: 'free-ai', url: 'https://api.apisfreellm.com/v1/chat/completions', style: 'openai' }
  ];
  var TIMEOUT_MS = 7000;  /* b562: مهلة صارمة لكل مزوّد — بعدها بننتقل للي بعده فورًا */
  function dbg(tag, obj) { try { if (window && (window.__a1dbg === 1 || /[?&]dbg=1\b/.test(String(location.search || '')))) console.log('%c[A1·' + tag + ']', 'color:#5B4BE0;font-weight:900', obj); } catch (e) {} }
  var GAP_MS = 1000;
  var RETRY_ON = { 429: 1, 502: 1, 503: 1 };
  var MAX_STRIKES = 3;
  var OR_TTL_MS = 24 * 60 * 60 * 1000;

  var chain = PROVIDERS.slice();
  var strikes = {};
  var lastCallAt = 0;
  var queue = Promise.resolve();
  var orIds = null;
  var disabled = {};

  function getKeys() { try { return JSON.parse(localStorage.getItem('a1.keys') || '{}') || {}; } catch (e) { return {}; } }
  function redact(t) {
    return String(t == null ? '' : t)
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
      .replace(/\+?\d[\d\s-]{7,}\d/g, '[number]')
      .slice(0, 800);
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function enqueue(task) {
    var run = queue.then(task, task);
    queue = run.then(function () {}, function () {});
    return run;
  }
  function waitGap() {
    var wait = GAP_MS - (Date.now() - lastCallAt);
    if (wait > 0) return sleep(wait).then(function () { lastCallAt = Date.now(); });
    lastCallAt = Date.now();
    return Promise.resolve();
  }
  function withTimeout(factory, signal, ms) {
    var ctrl = new AbortController();
    function onAbort() { ctrl.abort(); }
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    var timer = setTimeout(function () { ctrl.abort(); }, ms);
    return factory(ctrl.signal).then(function (v) {
      clearTimeout(timer); if (signal) signal.removeEventListener('abort', onAbort); return v;
    }, function (e) {
      clearTimeout(timer); if (signal) signal.removeEventListener('abort', onAbort); throw e;
    });
  }
  function cachedOr() {
    try {
      var raw = JSON.parse(localStorage.getItem('a1.orFreeModels') || 'null');
      if (raw && raw.ids && raw.ids.length && Date.now() - raw.at < OR_TTL_MS) return raw.ids;
    } catch (e) {}
    return null;
  }
  function refreshOr() {
    return fetch('https://openrouter.ai/api/v1/models').then(function (r) { return r.json(); }).then(function (data) {
      var ids = (data.data || []).map(function (m) { return m.id; })
        .filter(function (id) { return typeof id === 'string' && id.slice(-5) === ':free'; }).slice(0, 5);
      try { localStorage.setItem('a1.orFreeModels', JSON.stringify({ at: Date.now(), ids: ids })); } catch (e) {}
      return ids;
    });
  }
  function orModel() {
    if (!orIds) orIds = cachedOr() || [];
    return orIds[0] || null;
  }
  function buildRequest(p, key, messages, userText, opts) {
    if (p.style === 'gemini') {
      return {
        url: 'https://generativelanguage.googleapis.com/v1beta/models/' + p.model + ':generateContent',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: {
          contents: messages.map(function (m) {
            return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content || '') }] };
          }),
          generationConfig: { temperature: 0.3, maxOutputTokens: 600, responseMimeType: 'application/json' }
        }
      };
    }
    var headers = { 'Content-Type': 'application/json' };
    if (key) headers.Authorization = 'Bearer ' + key;
    if (p.style === 'openrouter') { headers['HTTP-Referer'] = location.origin; headers['X-Title'] = 'A1 Coach'; }
    var model = p.style === 'openrouter' ? orModel() : p.model;
    var body = { model: model, messages: messages, max_tokens: p.id === 'freeai' ? 500 : 400 };
    /* b560: Structured Outputs — المزوّد المتوافق مع OpenAI (Groq وغيره) بيضمن الـschema */
    if (opts && opts.jsonSchema) {
      body.response_format = { type: 'json_schema', json_schema: { name: String(opts.schemaName || 'reply'), strict: true, schema: opts.jsonSchema } };
    } else if (opts && opts.json) {
      body.response_format = { type: 'json_object' };
    }
    return { url: p.url, headers: headers, body: body };
  }
  function extractText(p, data) {
    if (p.style === 'gemini') {
      var parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
      return parts.map(function (x) { return x.text || ''; }).join('');
    }
    return (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
  }
  function askProvider(p, key, messages, opts) {
    opts = opts || {};
    var req = buildRequest(p, key, messages, '', opts);
    return waitGap().then(function () {
      return withTimeout(function (sig) {
        return fetch(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(req.body), signal: (opts && opts.signal) || sig });
      }, null, TIMEOUT_MS);
    }).then(function (res) {
      return res.text().then(function (raw) {
        if (!res.ok) {
          var e = new Error('http ' + res.status);
          e.status = res.status;
          e.retryAfter = Number(res.headers.get('retry-after') || 0);
          throw e;
        }
        var data = null;
        try { data = JSON.parse(raw); } catch (e2) { throw Object.assign(new Error('bad-envelope'), { status: 200 }); }
        var text = extractText(p, data);
        if (!String(text || '').trim()) throw Object.assign(new Error('bad-shape'), { status: 200 });
        return text;
      });
    });
  }
  /* بيرجع {ok, text, provider} — أو {ok:false} بعد ما السلسلة كلها تفشل */
  function ask(messages, opts) {
    /* b600: التسخين مابيحجزش الطابور — نداء منفصل تمامًا */
    var _run = function () {
      var keys = getKeys();
      var order = chain.slice();
      var idx = 0;
      function step() {
        if (idx >= order.length) return { ok: false };
        var p = order[idx++];
        var key = p.kind === 'keyed' ? keys[p.id] : null;
        if (p.kind === 'keyed' && !key) return step();          /* مفيش مفتاح: تخطٍّ بدون طلب */
        if (p.style === 'openrouter' && !orModel()) {
          return refreshOr().catch(function () { return []; }).then(function (ids) {
            orIds = ids || [];
            if (!orModel()) return step();
            return attempt(p, key);
          });
        }
        return attempt(p, key);
      }
      function attempt(p, key) {
        var _t0 = Date.now();
        return askProvider(p, key, messages, opts).then(function (text) {
          dbg('coach.t', { provider: p.id, ms: Date.now() - _t0, ok: true });
          strikes[p.id] = 0;
          return { ok: true, text: text, provider: p.id };
        }, function (e) {
          dbg('coach.t', { provider: p.id, ms: Date.now() - _t0, ok: false, status: (e && e.status) || 0 });
          dbg('coach.fail', { provider: p.id, status: (e && e.status) || 0, reason: String((e && e.message) || e) });
          var retryable = RETRY_ON[e.status] || e.message === 'bad-shape' || e.message === 'bad-envelope';
          if (!retryable) return failed(p, e);
          var backoff = e.retryAfter && e.retryAfter <= 5 ? e.retryAfter * 1000 : 1500;
          return sleep(backoff).then(function () { return askProvider(p, key, messages); }).then(function (text) {
            strikes[p.id] = 0;
            return { ok: true, text: text, provider: p.id };
          }, function (e2) { return failed(p, e2); });
        });
      }
      function failed(p, e) {
        try { console.debug('coach: provider failed', p.id, e && e.message, e && e.status); } catch (x) {}
        strikes[p.id] = (strikes[p.id] || 0) + 1;
        var badKey = e && (e.status === 401 || e.status === 403);
        if (strikes[p.id] >= MAX_STRIKES || badKey) {
          chain = chain.filter(function (x) { return x.id !== p.id; }).concat([p]);
        }
        return step();
      }
      return step();
    };
    if (opts && opts.race) {
      /* b600: أول رسالة — أول مزوّدين بالتوازي، وأول رد صالح بيكسب */
      return Promise.resolve().then(function () {
        var keys = getKeys();
        var live = chain.filter(function (p) { return p.kind !== 'keyed' || keys[p.id]; }).slice(0, 2);
        if (live.length < 2) return _run();
        var settled = false;
        var tries = live.map(function (p) {
          var t0 = Date.now();
          return askProvider(p, p.kind === 'keyed' ? keys[p.id] : null, messages, opts).then(function (text) {
            dbg('coach.t', { provider: p.id, ms: Date.now() - t0, ok: true, race: true });
            return { ok: true, text: text, provider: p.id };
          }, function (e) {
            dbg('coach.t', { provider: p.id, ms: Date.now() - t0, ok: false, race: true });
            throw e;
          });
        });
        return new Promise(function (resolve) {
          var done = 0;
          tries.forEach(function (pr) {
            pr.then(function (r) { if (!settled) { settled = true; resolve(r); } },
              function () { done++; if (done === tries.length && !settled) { settled = true; resolve(null); } });
          });
        }).then(function (r) { return r || _run(); });
      });
    }
    return (opts && opts.noQueue) ? Promise.resolve().then(_run) : enqueue(_run);
  }
  function askMessages(msgs, opt) {
    var clean = (msgs || []).slice(-8).map(function (m) {
      return { role: m.role === 'assistant' ? 'assistant' : (m.role === 'system' ? 'system' : 'user'), content: redact(m.content) };
    });
    return ask(clean, opt);
  }
  window.CoachChain = {
    ask: ask,
    askMessages: askMessages,
    redact: redact,
    order: function () { return chain.map(function (p) { return p.id; }); },
    reset: function () { chain = PROVIDERS.slice(); strikes = {}; orIds = null; },
    keys: getKeys,
    setGap: function (ms) { GAP_MS = Number(ms) || 0; }
  };
})();
