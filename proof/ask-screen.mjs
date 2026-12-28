#!/usr/bin/env node
/* مسار الشاشة الحقيقي لسؤال المدرّب: رد الموديل فيه سؤال إنجليزي أو فاضي
   → الشاشة والصوت لازم يعرضوا/يقراوا سؤال عربي مبني على كلام المتعلّم.
   التشغيل: node proof/ask-screen.mjs */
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
  var FakeTTS = { speak: function(u){ window.__utts.push({ text: u.text, lang: u.lang }); setTimeout(function(){ try { u.onend && u.onend(); } catch(e) {} }, 20); }, cancel: function(){}, getVoices: function(){ return []; } };
  var FakeUtt = function(t){ this.text = t; this.lang = ''; };
  try { Object.defineProperty(window, 'speechSynthesis', { value: FakeTTS, configurable: true, writable: true }); } catch(e) { window.speechSynthesis = FakeTTS; }
  try { Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtt, configurable: true, writable: true }); } catch(e) { window.SpeechSynthesisUtterance = FakeUtt; }
  /* الردود اللي جاية من الموديل: سؤال إنجليزي، وبعده رد من غير سؤال */
  window.__replies = [
    { say: 'I will buy milk and eggs. Where do you go at the weekend?', note: '', ask: 'Where do you go at the weekend?' },
    { say: 'Nice work today.', note: '', ask: '' }
  ];
  window.__n = 0;
})();
</script>`;

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(name, cond, extra) { out.push({ name: name, pass: !!cond, extra: extra || '' }); }
  function dump() {
    var pre = document.createElement('pre'); pre.id = 'results';
    pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out))));
    document.body.appendChild(pre);
  }
  var AR = /[\\u0600-\\u06FF]/;
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      aiCall = function(){ var r = window.__replies[Math.min(window.__n, window.__replies.length - 1)]; window.__n++;
        return Promise.resolve(JSON.stringify({ say: r.say, note: r.note, ask: r.ask })); };
      aiQueue = function(fn){ return fn(); };
      aiCooling = function(){ return false; };
      TALK = { t: TSB[0], msgs: [{ role:'assistant', say:'Hi! Let\\'s talk.', ask:'قولّي حاجة عن يومك؟' }], asked: [], busy:false, st:'idle', call:true };
      route = { name:'talk' };
      render();
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); dump(); return; }

    /* ---- الرد الأول: الموديل رجّع سؤال إنجليزي ---- */
    setTimeout(function(){
      try {
        var inp = document.getElementById('talkIn'); TALK.typed = 'I will buy milk and eggs'; if (inp) inp.value = TALK.typed;
        talkSend();
      } catch (e) { out.push({ name:'EXCEPTION1', pass:false, extra:String(e && e.message) }); dump(); }
    }, 500);

    setTimeout(function(){
      try {
        var m = TALK.msgs[TALK.msgs.length - 1];
        check('الرد اتسجل', m && m.role === 'assistant', JSON.stringify(m && m.ask) + ' | msgs=' + TALK.msgs.length + ' | err=' + TALK.err + ' | n=' + window.__n);
        check('ask عربي مش إنجليزي', !!m && AR.test(String(m.ask || '')), String(m && m.ask));
        check('ask مش فاضي', !!m && String(m.ask || '').trim().length > 3, String(m && m.ask));
        check('ask مبني على كلام المتعلّم', !!m && !/المواصلات/.test(String(m.ask)) && /(تاكل|milk|eggs|بتحب)/.test(String(m.ask)), String(m && m.ask));
        var body = document.body.innerText || '';
        check('الشاشة فيها السؤال العربي', AR.test(String(m && m.ask)) && body.indexOf(String(m.ask).slice(0, 12)) >= 0, '');
        check('مفيش «Where do you go at the weekend?» على الشاشة', body.indexOf('Where do you go at the weekend?') < 0, '');
        var utts = window.__utts || [];
        var arU = utts.filter(function(u){ return String(u.lang||'').indexOf('ar') === 0 && AR.test(String(u.text||'')); });
        check('الصوت قرا السؤال بالعربي', arU.length > 0, JSON.stringify(utts.map(function(u){ return u.lang + ':' + String(u.text).slice(0, 24); })));
        var enU = utts.filter(function(u){ return String(u.lang||'').indexOf('en') === 0; });
        check('الإنجليزي ماتقراش بالعربي والعكس', enU.length > 0 && enU.every(function(u){ return !AR.test(String(u.text||'')); }) && arU.every(function(u){ return /^ar/.test(String(u.lang||'')); }), JSON.stringify(utts.map(function(u){ return u.lang + ':' + String(u.text).slice(0, 24); })));
        /* ---- الرد التاني: الموديل من غير سؤال خالص ---- */
        window.__n = 1;
        var inp2 = document.getElementById('talkIn'); TALK.typed = 'My sister will cook dinner'; if (inp2) inp2.value = TALK.typed;
        talkSend();
      } catch (e) { out.push({ name:'EXCEPTION2', pass:false, extra:String(e && e.message) }); dump(); }
    }, 2200);

    setTimeout(function(){
      try {
        var m2 = TALK.msgs[TALK.msgs.length - 1];
        check('رد من غير سؤال: ask برضه عربي ومش فاضي', !!m2 && AR.test(String(m2.ask || '')) && String(m2.ask || '').trim().length > 3, String(m2 && m2.ask));
        var body2 = document.body.innerText || '';
        check('مفيش سؤال إنجليزي في أي رد', !/[A-Z][a-z]+ [a-z]+ [a-z]+\\?/.test(body2.replace(/[\\u0600-\\u06FF]/g, '')), '');
        var pre = document.createElement('pre'); pre.id='done'; pre.textContent='1'; document.body.appendChild(pre);
      } catch (e) { out.push({ name:'EXCEPTION3', pass:false, extra:String(e && e.message) }); }
      dump();
    }, 4500);
  }, 400);
});
</script>`;

const first = html.indexOf('<script');
const harness = html.slice(0, first) + fake + '<style>*{animation:none!important;transition:none!important}</style>' + html.slice(first).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'ask-screen.html');
fs.writeFileSync(tmp, harness);
const png = '/downloads/b26-ask.png';
const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=2', '--window-size=430,1000', '--virtual-time-budget=12000',
  '--screenshot=' + png, '--dump-dom', 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('✗ مفيش نتايج'); process.exit(1); }
const res = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let ok = 0, bad = 0;
res.forEach((r) => { if (r.pass) { ok++; console.log('✓ ' + r.name + (r.extra ? ' — ' + r.extra : '')); } else { bad++; console.log('✗ ' + r.name + (r.extra ? ' — ' + r.extra : '')); } });
console.log(ok + ' ناجح · ' + bad + ' فاشل');
process.exit(bad ? 1 : 0);
