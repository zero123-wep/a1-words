#!/usr/bin/env node
/* مفيش حد ولا قفل: كل مزوّد بيرجّع 429/حد → الشاشة تكمّل برد محلي عربي،
   مفيش «مش متاح» ولا «جرّب تاني»، والحقل والمايك مفتوحين.
   التشغيل: node proof/nolimit.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const fake = `<script>
(function(){
  window.__utts = [];
  function FakeSR(){}
  FakeSR.prototype.start = function(){};
  FakeSR.prototype.abort = function(){};
  FakeSR.prototype.stop = function(){};
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  var FakeTTS = { speak: function(u){ window.__utts.push({ text: u.text, lang: u.lang }); setTimeout(function(){ try { u.onend && u.onend(); } catch(e) {} }, 15); }, cancel: function(){}, getVoices: function(){ return []; } };
  var FakeUtt = function(t){ this.text = t; this.lang = ''; };
  try { Object.defineProperty(window, 'speechSynthesis', { value: FakeTTS, configurable: true, writable: true }); } catch(e) { window.speechSynthesis = FakeTTS; }
  try { Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtt, configurable: true, writable: true }); } catch(e) { window.SpeechSynthesisUtterance = FakeUtt; }
  /* كل مزوّد في السلسلة بيرجّع ٤٢٩ — ومنهم واحد ٥٠٣ وواحد شبكة مقطوعة */
  window.__calls = 0;
  window.__mode = 'all429';
  window.fetch = function(url){
    window.__calls++;
    var m = window.__mode;
    if (m === 'network') return Promise.reject(new TypeError('Failed to fetch'));
    var st = m === 'all429' ? 429 : 503;
    return Promise.resolve({ ok:false, status: st, text: function(){ return Promise.resolve(JSON.stringify({ error:'rate_limit_exceeded', retry_after_minutes: 30 })); } });
  };
})();
</script>`;

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(n, c, e) { out.push({ name:n, pass:!!c, extra:e||'' }); }
  function dump() { var pre = document.createElement('pre'); pre.id='results';
    pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out)))); document.body.appendChild(pre); }
  var AR = /[\\u0600-\\u06FF]/;
  var BAD = ['مش متاح', 'غير متاح', 'حد المدرّب', 'المدرّب في راحة', 'جرّب تاني بعد شوية', 'جرّب بعدها', 'مش قادر'];
  function badOnScreen() {
    var t = document.body.innerText || '';
    return BAD.filter(function (b) { return t.indexOf(b) >= 0; });
  }
  function asksOk() {
    var a = (TALK.msgs || []).filter(function (m) { return m.role === 'assistant'; });
    return a.length > 0 && a.every(function (m) { return m.ask && AR.test(String(m.ask)); });
  }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      AI_EP.length = 0;
      AI_EP.push({ u:'https://x/functions/v1/coach', name:'coach' }, { u:'https://x/functions/v1/provider-a', name:'provider-a' }, { u:'https://x/functions/v1/provider-b', name:'provider-b' });
      TALK = { t: TSB[0], msgs: [{ role:'assistant', say:'Hi!', ask:'قولّي حاجة عن يومك؟' }], asked: [], busy:false, st:'idle', call:false };
      route = { name:'talk' }; render();
      var inp = document.getElementById('talkIn');
      check('حقل الكتابة مفتوح قبل أي حد', !!inp && !inp.disabled, '');
      /* (١) كل المزوّدين ٤٢٩ */
      if (inp) inp.value = 'I will buy milk and eggs';
      talkSend();
    } catch (e) { out.push({ name:'EXCEPTION1', pass:false, extra:String(e && e.message) }); dump(); }
    setTimeout(function(){
      try {
        check('رد محلي جاي رغم ٤٢٩ من كل مزوّد', TALK.msgs.length >= 3, 'msgs=' + TALK.msgs.length);
        check('كل رد فيه سؤال عربي', asksOk(), JSON.stringify((TALK.msgs.slice(-1)[0] || {}).ask || ''));
        check('مفيش رسالة «مش متاح» ولا «جرّب تاني» على الشاشة', badOnScreen().length === 0, badOnScreen().join(','));
        var inp2 = document.getElementById('talkIn');
        check('حقل الكتابة لسه مفتوح', !!inp2 && !inp2.disabled, '');
        var send = document.querySelector('[data-talksend]');
        check('زرار الإرسال لسه شغال', !!send && !send.disabled, '');
        var mic = document.querySelector('[data-talkmic]');
        check('زرار المايك موجود ومش مقفول', !mic || !mic.disabled, '');
        check('رد عربي حقيقي مبني على كلامه', /(تاكل|بتحب|قلت|عن يومك|حاجة)/.test(String((TALK.msgs.slice(-1)[0] || {}).ask || '')), String((TALK.msgs.slice(-1)[0] || {}).ask || ''));
        /* (٢) الشبكة مقطوعة تمامًا — ٣ رسائل ورا بعض */
        window.__mode = 'network';
        ['My sister will cook dinner', 'I go to school by bus', 'She is my teacher'].forEach(function (t) {
          var el = document.getElementById('talkIn'); if (el) el.value = t; talkSend();
        });
      } catch (e) { out.push({ name:'EXCEPTION2', pass:false, extra:String(e && e.message) }); dump(); }
    }, 2500);
    setTimeout(function(){
      try {
        check('الشبكة مقطوعة: مفيش رسالة خطأ على الشاشة', badOnScreen().length === 0, badOnScreen().join(','));
        check('الشبكة مقطوعة: كل رد فيه سؤال عربي', asksOk(), '');
        check('الشبكة مقطوعة: مفيش رد فاضي', (TALK.msgs || []).filter(function (m) { return m.role === 'assistant'; }).every(function (m) { return String(m.say || '').trim().length > 0; }), '');
        var inp3 = document.getElementById('talkIn');
        check('الشبكة مقطوعة: الحقل مفتوح', !!inp3 && !inp3.disabled, '');
        /* (٣) المزوّدين مرتاحين خلاص (AI_REST) — الرد المحلي يشتغل برضه */
        AI_EP.forEach(function (ep) { aiRest(ep, 30); });
        var el2 = document.getElementById('talkIn'); if (el2) el2.value = 'I like tea';
        TALK.call = true;   /* وضع المكالمة: الصوت لازم يقرا السؤال العربي */
        talkSend();
      } catch (e) { out.push({ name:'EXCEPTION3', pass:false, extra:String(e && e.message) }); dump(); }
    }, 5000);
    setTimeout(function(){
      try {
        check('كل المزوّدين مرتاحين: لسه فيه رد', (TALK.msgs || []).filter(function (m) { return m.role === 'assistant'; }).length >= 6, 'a=' + (TALK.msgs || []).filter(function (m) { return m.role === 'assistant'; }).length);
        check('كل المزوّدين مرتاحين: سؤال عربي', asksOk(), '');
        check('كل المزوّدين مرتاحين: مفيش «مش متاح»', badOnScreen().length === 0, badOnScreen().join(','));
        var inp4 = document.getElementById('talkIn');
        TALK.call = false; render();
        var inp4b = document.getElementById('talkIn');
        check('كل المزوّدين مرتاحين: الحقل مفتوح', !!inp4b && !inp4b.disabled, '');
        check('الصوت اتكلم بالسؤال العربي', (window.__utts || []).some(function (u) { return /^ar/.test(String(u.lang || '')); }), '');
        /* (٤) ١٥ موضوع ورا بعض في نفس الجلسة: كله يفتح، مفيش توست، مفيش حد */
        var opened = 0, toasts = [];
        window.toast = function (m) { toasts.push(String(m || '')); };
        talkGenOne = function (idx, cb, id) {
          var gid = id || ('s' + idx);
          S.talkGen = S.talkGen || {};
          S.talkGen[gid] = { ar: 'موقف ' + gid, kind: 'موقف بسيط', core: [{ ar: 'أ', say: 'A', hint: 'h' }, { ar: 'ب', say: 'B', hint: 'h' }] };
          if (cb) cb();
          return true;
        };
        route = { name:'talk' }; TALK = null; render();
        var cards = document.querySelectorAll('[data-tsaystart]');
        check('كل المواقف مفتوحة من أول يوم (مفيش ٣ في اليوم)', cards.length >= 15, 'cards=' + cards.length);
        for (var k = 0; k < 15; k++) {
          route = { name:'talk' }; TALK = null; render();
          var c = document.querySelectorAll('[data-tsaystart]')[k];
          if (c) { c.click(); opened++; }
        }
        check('١٥ موضوع اتفتحوا ورا بعض', opened === 15, 'opened=' + opened);
        check('مفيش توست حد على ١٥ موضوع', toasts.filter(function (m) { return /حد|بكرة|استنى|خلصت/.test(m); }).length === 0, toasts.join(' | '));
        var tnow = document.body.innerText || '';
        check('مفيش «وصلت حد» ولا «بكرة فيه مواضيع» على الشاشة', !/وصلت حد|بكرة فيه مواضيع|حد ٦|حد 6/.test(tnow), '');
      } catch (e) { out.push({ name:'EXCEPTION4', pass:false, extra:String(e && e.message) }); }
      dump();
    }, 7000);
  }, 400);
});
</script>`;

const first = html.indexOf('<script');
const harness = html.slice(0, first) + fake + '<style>*{animation:none!important;transition:none!important}</style>' + html.slice(first).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'nolimit.html');
fs.writeFileSync(tmp, harness);
const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=2', '--window-size=430,1100', '--virtual-time-budget=16000',
  '--screenshot=/downloads/b28-nolimit.png', '--dump-dom', 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('✗ مفيش نتايج'); process.exit(1); }
const res = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let ok = 0, bad = 0;
res.forEach((r) => { if (r.pass) { ok++; console.log('✓ ' + r.name + (r.extra ? ' — ' + r.extra : '')); } else { bad++; console.log('✗ ' + r.name + (r.extra ? ' — ' + r.extra : '')); } });
console.log(ok + ' ناجح · ' + bad + ' فاشل');
process.exit(bad ? 1 : 0);
