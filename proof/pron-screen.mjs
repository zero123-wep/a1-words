#!/usr/bin/env node
/* شاشة النطق على مسارها الحقيقي: مايك مزيّف + TTS مزيّف + كود حقيقي + قراءة من الـDOM.
   التشغيل: node proof/pron-screen.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const fake = `<script>
(function(){
  window.__heard = '';
  window.__mode = 'ok';            /* ok | not-allowed | end */
  window.__order = [];
  function FakeSR(){ this.lang=''; this.interimResults=false; this.continuous=false; this.maxAlternatives=1; }
  FakeSR.prototype.start = function(){
    window.__order.push('sr:start');
    var self = this;
    setTimeout(function(){
      try {
        if (window.__mode === 'ok') self.onresult({ results: [[{ transcript: window.__heard }]] });
        else if (window.__mode === 'not-allowed') self.onerror({ error: 'not-allowed' });
        else self.onend();
      } catch (e) {}
    }, 40);
  };
  FakeSR.prototype.abort = function(){};
  FakeSR.prototype.stop = function(){};
  window.SpeechRecognition = FakeSR;
  window.webkitSpeechRecognition = FakeSR;
  var FakeTTS = {
    speak: function(){ window.__order.push('tts:speak'); },
    cancel: function(){ window.__order.push('tts:cancel'); },
    getVoices: function(){ return []; }
  };
  var FakeUtt = function(t){ this.text = t; this.lang=''; };
  try { Object.defineProperty(window, 'speechSynthesis', { value: FakeTTS, configurable: true, writable: true }); } catch(e) { window.speechSynthesis = FakeTTS; }
  try { Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtt, configurable: true, writable: true }); } catch(e) { window.SpeechSynthesisUtterance = FakeUtt; }
})();
</script>`;

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(name, cond, extra) { out.push({ name: name, pass: !!cond, extra: extra || '' }); }
  function panelText(){
    var fb = document.querySelector('.fb');
    return fb ? fb.textContent.replace(/\\s+/g, ' ').trim() : '';
  }
  function mount(){
    SRES = null;
    RUN = { kind:'drill', sk:'speak', lvl:1, u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[{ kind:'speak', sec:'speak', model:'I have two brothers and one sister', q:'سجّل الجملة دي وقارنها بالأصل', tip:'' }], i:0, ok:0, wrong:0, done:false };
    route = { name:'drill', k:'speak', lvl:1 };
    render();
  }
  function record(){
    var b = document.querySelector('[data-scheck]');
    if (!b) return false;
    b.click();
    return true;
  }
  function dump(){
    var pre = document.createElement('pre'); pre.id = 'results';
    pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out))));
    document.body.appendChild(pre);
  }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      S.sound = true;

      window.__mode = 'ok';
      window.__heard = 'I have two brothers and one sister';
      mount();
      var clicked = record();
      check('زرار التسجيل موجود ومربوط', clicked, '');
      setTimeout(function(){
        var t1 = panelText();
        check('النطق: سمع فعلًا وحكم «تمام»', /تمام/.test(t1), t1.slice(0, 90));
        check('النطق: مفيش «ماحصلش تسجيل» وهو سامع', t1.indexOf('ماحصلش') < 0, t1.slice(0, 90));

        window.__mode = 'not-allowed';
        mount();
        record();
        setTimeout(function(){
          var t2 = panelText();
          check('النطق: رفض الإذن بيقول السبب الحقيقي', /مقفول|إذن المايك|اسمح/.test(t2), t2.slice(0, 120));
          check('النطق: «مسمعتش صوت» مش بتتقال على رفض الإذن', t2.indexOf('مسمعتش صوت') < 0, t2.slice(0, 120));

          window.__mode = 'end';
          window.micPermState = function(){ return Promise.resolve('denied'); };
          mount();
          record();
          setTimeout(function(){
            var t3 = panelText();
            check('النطق: وقف مفاجئ + إذن مرفوض = رسالة الإذن', /مقفول|إذن المايك|اسمح/.test(t3), t3.slice(0, 120));

            window.__mode = 'ok';
            window.__heard = 'I have two brothers and one sister';
            window.__order = [];
            mount();
            record();
            var ord = window.__order.slice();
            var ic = ord.lastIndexOf('tts:cancel'), is = ord.indexOf('sr:start');
            check('النطق: ttsCancel قبل srStart', ic > -1 && is > -1 && ic < is, ord.join('>'));
            check('النطق: الشاشة بتعرض حالة «بسمعك»', /بسمعك/.test(document.body.textContent), '');
            dump();
          }, 260);
        }, 260);
      }, 260);
    } catch (e) {
      out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); dump();
    }
  }, 700);
});
</script>`;

const firstScript = html.indexOf('<script');
const harness = html.slice(0, firstScript) + fake + html.slice(firstScript).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'pron-screen.html');
fs.writeFileSync(tmp, harness);

const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=20000', '--dump-dom', 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.pass ? '' : ' — ' + r.extra)); });
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
