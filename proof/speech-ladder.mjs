#!/usr/bin/env node
/* حكم النطق من غير موديل: مطابقة واضحة → «تمام» · كلمة ناقصة → اسمها ·
   بعيد → «سمعتك» + إعادة. ممنوع «مش متاح» أو «جرّب تاني بعد شوية».
   التشغيل: node proof/speech-ladder.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(n, c, e) { out.push({ name:n, pass:!!c, extra:e||'' }); }
  function dump() { var pre = document.createElement('pre'); pre.id='results';
    pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out)))); document.body.appendChild(pre); }
  var BAD = ['مش متاح', 'جرّب تاني بعد شوية', 'مش قادر أراجع', 'مش قادر أجاوب'];
  function bad() { var t = document.body.innerText || ''; return BAD.filter(function (b) { return t.indexOf(b) >= 0; }); }
  function seed(say) {
    TSAY = { tid:'s0', op:'x', i:0, list:[{ ar:'قول التحية لسارة', say: say, sayAr:'صباح الخير يا سارة' }], busy:false, modal:false, tries:0 };
    route = { name:'tsay' };
  }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      /* مفيش موديل خالص */
      aiOnline = function(){ return false; };
      /* ١) مطابقة واضحة */
      seed('Good morning, Sara.');
      tsayGrade('good morning sara');
      var m = document.querySelector('[data-tsaymodal]');
      var t1 = m ? m.innerText : '';
      check('مطابقة واضحة → «تمام»', /تمام/.test(t1), t1.replace(/\\n/g,' ').slice(0,60));
      check('مطابقة واضحة: مفيش «مش متاح»', bad().length === 0, bad().join(','));
      /* ٢) كلمة واحدة ناقصة */
      seed('Good morning, Sara.');
      tsayGrade('good morning');
      var m2 = document.querySelector('[data-tsaymodal]');
      var t2 = m2 ? m2.innerText : '';
      check('كلمة ناقصة → اسم الكلمة', /sara/i.test(t2) && /ما وصلتش/.test(t2), t2.replace(/\\n/g,' ').slice(0,80));
      check('كلمة ناقصة: فيها زرار إعادة والمايك شغال', !!document.querySelector('[data-tsaymodalretry]'), '');
      /* ٣) بعيد خالص */
      seed('Good morning, Sara.');
      tsayGrade('I want a ticket to cairo');
      var m3 = document.querySelector('[data-tsaymodal]');
      var t3 = m3 ? m3.innerText : '';
      check('بعيد → «سمعتك» + اللي اتسمع', /سمعتك/.test(t3) && /ticket/i.test(t3), t3.replace(/\\n/g,' ').slice(0,90));
      check('بعيد: مفيش أي رسالة منع', bad().length === 0, bad().join(','));
      check('بعيد: زرار «دوس المايك وقولها تاني»', !!document.querySelector('[data-tsaymodalretry]'), '');
      /* ٤) إجابة مفتوحة (مفيش جملة مطلوبة) */
      seed('');
      tsayGrade('I am fine thank you');
      var t4 = (document.querySelector('[data-tsaymodal]') || {}).innerText || '';
      check('سؤال مفتوح: «سمعتك» واللي اتسمع', /سمعتك/.test(t4) && /fine/i.test(t4), t4.replace(/\\n/g,' ').slice(0,70));
      check('مفيش أي «مش متاح» في الأربع حالات', bad().length === 0, bad().join(','));
      /* ٥) الشاشة نفسها: المايك مفتوح */
      seed('Good morning, Sara.');
      tsayGrade('good morning sara');
      var mic = document.querySelector('[data-tsaymic]');
      check('زرار المايك مش مقفول', !mic || !mic.disabled, '');
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); }
    dump();
  }, 500);
});
</script>`;

const first = html.indexOf('<script');
const harness = html.slice(0, first) + '<style>*{animation:none!important;transition:none!important}</style>' + html.slice(first).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'speech-ladder.html');
fs.writeFileSync(tmp, harness);
const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=2', '--window-size=430,1000', '--virtual-time-budget=9000',
  '--screenshot=/downloads/b29-speech.png', '--dump-dom', 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('✗ مفيش نتايج'); process.exit(1); }
const res = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let ok = 0, bad = 0;
res.forEach((r) => { if (r.pass) { ok++; console.log('✓ ' + r.name + (r.extra ? ' — ' + r.extra : '')); } else { bad++; console.log('✗ ' + r.name + (r.extra ? ' — ' + r.extra : '')); } });
console.log(ok + ' ناجح · ' + bad + ' فاشل');
process.exit(bad ? 1 : 0);
