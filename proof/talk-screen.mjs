#!/usr/bin/env node
/* اختبار شاشة المحادثة على مسارها الحقيقي: مايك مزيّف + TTS مزيّف + كود حقيقي.
   التشغيل: node proof/talk-screen.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const fake = `<script>
(function(){
  window.__heard = '';
  window.__srStarts = 0; window.__srAborts = 0; window.__tts = 0; window.__order = [];
  function FakeSR(){}
  FakeSR.prototype.start = function(){ window.__srStarts++; window.__order.push('sr:start'); var self = this;
    setTimeout(function(){ try { self.onresult({ results: [[{ transcript: window.__heard }]] }); } catch(e) {} }, 40); };
  FakeSR.prototype.abort = function(){ window.__srAborts++; window.__order.push('sr:abort'); };
  FakeSR.prototype.stop = function(){};
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  window.speechSynthesis = { speak: function(u){ window.__tts++; window.__order.push('tts'); setTimeout(function(){ try { u.onend && u.onend(); } catch(e) {} }, 30); }, cancel: function(){}, getVoices: function(){ return []; } };
  window.SpeechSynthesisUtterance = function(t){ this.text = t; this.lang=''; };
})();
</script>`;

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(name, cond, extra) { out.push({ name: name, pass: !!cond, extra: extra || '' }); }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      var topic = TSB[0];
      TALK = { t: topic, msgs: [{ role:'assistant', say:'Hi! Let\\'s talk.', ask:'Where are you going today?' }], asked: ['Where are you going today?'], busy:false, st:'listen', call:true, typed:'', err:null };
      route = { name:'talk' };
      render();
      TALK.call = true; TALK.st = 'listen';

      /* ١) المايك يتقفل قبل البوت ما يتكلم */
      var before = window.__srAborts;
      callSay('Hello there.');
      check('srStop قبل الـTTS', window.__srAborts > before && window.__order.indexOf('tts') > window.__order.lastIndexOf('sr:abort'), window.__order.join(','));

      /* ٢) بعد الكلام، المايك يرجع لوحده */
      setTimeout(function(){
        var starts0 = window.__srStarts;
        setTimeout(function(){
          check('المايك رجع لوحده بعد الكلام', window.__srStarts > starts0, 'starts ' + starts0 + '→' + window.__srStarts);

          /* ٣) الصدى: الكلام المسمع = نفس آخر سطر قاله البوت */
          window.__heard = 'Hi! Let\\'s talk. Where are you going today?';
          var st0 = window.__srStarts;
          var b = document.querySelector('[data-talkmic]') || document.querySelector('[data-talksend]');
          callListen();
          setTimeout(function(){
            check('الصدى ما وقفش المايك', window.__srStarts > st0, 'starts ' + st0 + '→' + window.__srStarts);
            check('الصدى اتقال للمستخدم', /سمعت صوتي/.test(String(TALK.enc || '')), String(TALK.enc || ''));

            /* ٤) «مش فاهم»: نفس السؤال يرجع، مش سؤال جديد */
            var askedBefore = (TALK.asked || []).slice(-1)[0];
            TALK.msgs.push({ role:'user', content:"I don't understand this question" });
            var t = talkTurn('', "I don't understand this question");
            check('«مش فاهم» اتعرف عليه', t.understood === false, JSON.stringify(t.understood));
            check('talkNoUnderstand بالعربي', talkNoUnderstand('مش فاهم السؤال') === true);

            /* ٥) الكارت بيقرا من نفس تصحيح الشات */
            TALK.msgs = [
              { role:'user', content:'I have one sister and two Brother' },
              { role:'assistant', say:'I have one sister and two brothers.', note:'الجمع بتاع brother هو brothers مش brother.', ask:"What is your sister's name?" },
              { role:'user', content:"I don't understand this question" },
              { role:'assistant', say:'No problem.', note:'معلش — هقوله تاني بالراحة.', ask:"What is your sister's name?" }
            ];
            TALK.busy = false;
            talkReview();
            var rep = TALK.rep || { items: [] };
            check('الكارت فيه الغلطة اللي الشات صححها', rep.items.length === 1 && /brother/i.test(rep.items[0].wrong), JSON.stringify(rep.items));
            var h = document.querySelector('.card');
            var cards = Array.prototype.slice.call(document.querySelectorAll('.card')).map(function(x){return x.textContent;}).join(' | ');
            check('الكارت مش بيقول «مفيش غلط»', cards.indexOf('مفيش غلط') < 0, cards.slice(0, 120));

            /* ٦) قاعدة رقم + جمع في المحرك المحلي */
            var r = aiRulesFix('I have one sister and two Brother');
            check('رقم + جمع اتصلحت محليًا', r.ok === false && /two brothers/i.test(r.fixed), r.fixed + ' | ok=' + r.ok);

            /* ٧) مفيش «أخطاء» على شارة الكلمات */
            var navTxt = (document.getElementById('nav') || {}).textContent || '';
            check('الشارة اتسمّت مراجعة', navTxt.indexOf('مراجعة') > -1 && navTxt.indexOf('أخطاء') < 0, navTxt.slice(0, 60));
          }, 400);
        }, 200);
      }, 200);
    } catch (e) {
      out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) });
    }
    setTimeout(function(){
      var pre = document.createElement('pre'); pre.id = 'results';
      pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out))));
      document.body.appendChild(pre);
    }, 1600);
  }, 700);
});
</script>`;

const firstScript = html.indexOf('<script');
const harness = html.slice(0, firstScript) + fake + html.slice(firstScript).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'talk-screen.html');
fs.writeFileSync(tmp, harness);

const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=30000', '--dump-dom', 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => {
  if (!r.pass) fail++;
  console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.pass ? '' : ' — ' + r.extra));
});
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
