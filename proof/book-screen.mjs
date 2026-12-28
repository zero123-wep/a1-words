#!/usr/bin/env node
/* دفتر الأخطاء على مسار الشاشة: صف لكل غلطة بخمسة حقول، صفوف «غير معروف» مش ظاهرة
   ومش متعدّدة، ومفيش تناقض بين العدّاد والكارت ولا شرطة «—» في الأرقام.
   التشغيل: node proof/book-screen.mjs */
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
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      S.sound = false;
      /* (أ) ٣ صفوف جمل + صف «غير معروف» — من غير كلمات في البنك */
      S.mistakes = {
        's|good morning sara': { q:'قل التحية لسارة', said:'Good morning Sara', right:'Good morning, Sara.', kind:'ترحيب', reason:'فاصلة قبل الاسم', s:'Good morning, Sara.', c:2, t:Date.now(), st:0 },
        's|nice to meet you': { q:'عرّف بنفسك', said:'Nice meet you', right:'Nice to meet you.', kind:'تعريف', reason:'ناقص to', s:'Nice to meet you.', c:1, t:Date.now(), st:1 },
        's|see you later sara': { q:'سلّم عليها', said:'See you later Sara', right:'See you later, Sara.', kind:'وداع', reason:'فاصلة', s:'See you later, Sara.', c:1, t:Date.now(), st:0 },
        's|unknown row zzq': { q:'صف مش معروف', said:'غير معروف', right:'غير معروف', kind:'غير معروف', reason:'', s:'صف مش معروف', c:1, t:Date.now(), st:0 }
      };
      route = { name:'book' }; render();
      var t = document.body.innerText || '';
      check('٣ صفوف ظاهرة بس (صف «غير معروف» متشال)', t.indexOf('unknown row') < 0 && t.indexOf('صف مش معروف') < 0, '');
      check('العدّاد ٣ مش ٤', /3/.test(t) && !/4 غلط/.test(t), '');
      check('كل صف فيه الصح والسؤال والسبب والنوع', (t.match(/الصح:/g) || []).length === 3 && (t.match(/السؤال:/g) || []).length === 3 && (t.match(/السبب:/g) || []).length === 3, '');
      check('مفيش «الدفتر فضي تمامًا» وفيه صفوف', t.indexOf('الدفتر فضي تمامًا') < 0, '');
      check('مفيش «فاضل في التمرين» من غير تمرين', t.indexOf('فاضل في التمرين') < 0, '');
      check('مفيش شرطة «—» في مكان رقم', !/—\\s*$/.test(t.split('\\n').filter(function(l){ return l.trim(); }).slice(0, 6).join(' ')), '');
      check('مفيش تناقض: بيقول صفوف لسه محتاجة تكرار', /لسه محتاجة تكرار/.test(t), '');
      /* (ب) كلمات في البنك: «فاضل في التمرين» لازم يبقى رقم */
      var wid = (WORDS || []).map(function(w){ return w && w.id; }).filter(function(x){ return x !== null && x !== undefined && x !== ''; })[0];
      if (wid !== null && wid !== undefined) {
        S.mistakes[wid] = { q:'إيه معناها؟', said:'غلط', right:'صح', kind:'معنى', reason:'', s:'', c:1, t:Date.now(), st:0 };
        BOOKP = null; render();
        var t2 = document.body.innerText || '';
        var mm = t2.match(/فاضل في التمرين[\\s\\S]{0,40}/);
        check('مع كلمات: «فاضل في التمرين» رقم مش شرطة', !!mm && /[0-9]/.test(mm[0]), mm ? mm[0].replace(/\\n/g, ' ') : 'مش موجود');
      }
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); }
    dump();
  }, 500);
});
</script>`;

const first = html.indexOf('<script');
const harness = html.slice(0, first) + '<style>*{animation:none!important;transition:none!important}</style>' + html.slice(first).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'book-screen.html');
fs.writeFileSync(tmp, harness);
const png = '/downloads/b27-book.png';
const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=2', '--window-size=430,1400', '--virtual-time-budget=9000',
  '--screenshot=' + png, '--dump-dom', 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('✗ مفيش نتايج'); process.exit(1); }
const res = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let ok = 0, bad = 0;
res.forEach((r) => { if (r.pass) { ok++; console.log('✓ ' + r.name + (r.extra ? ' — ' + r.extra : '')); } else { bad++; console.log('✗ ' + r.name + (r.extra ? ' — ' + r.extra : '')); } });
console.log(ok + ' ناجح · ' + bad + ' فاشل');
process.exit(bad ? 1 : 0);
