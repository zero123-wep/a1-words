#!/usr/bin/env node
/* b34: الموقف بيفتح محليًا فورًا والموديل بيحسّن في الخلفية — على المسار الحقيقي.
   التشغيل: node proof/talk-local.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(n, c, e) { out.push({ name:n, pass:!!c, extra:e || '' }); }
  function clean(t) { return String(t || '').replace(/[\\u2066-\\u2069\\u200e\\u200f]/g, '').replace(/\\s+/g, ' ').trim(); }
  function txt() {
    var c = document.body.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('script, style, template, #results'), function(n){ n.parentNode.removeChild(n); });
    return clean(c.textContent);
  }
  function dump(){ var p = document.createElement('pre'); p.id='results'; p.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out)))); document.body.appendChild(p); }
  var BAN = ['جرّب تاني','جرّب تانى','الوقت طال','مقدرتش','محتاج نت','اتأخر','حاول تاني','دوس تحاول','بنجهز الموقف','مش متاح'];
  function noBan(where) {
    var t = txt();
    var hits = BAN.filter(function(w){ return t.indexOf(w) > -1; });
    check('مفيش رسالة منع في ' + where, hits.length === 0, hits.join(','));
  }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'عمر' }; };
      S.talkGen = {}; S.talkGenFail = 0;

      /* ١) الموديل معلّق للأبد */
      window.aiOnline = function(){ return true; };
      window.aiCall = function(){ return new Promise(function(){}); };

      route = { name:'talk' }; render();
      noBan('تبويب المحادثة');

      /* ٢) حفلة عيد ميلاد = s29 */
      var idx = TALK_SEEDS.indexOf('حفلة عيد ميلاد');
      check('موضوع «حفلة عيد ميلاد» موجود', idx > -1, 'index=' + idx);
      var t0 = performance.now();
      talkOpen('s' + idx);
      var dt = performance.now() - t0;
      check('الفتح بيرجع فورًا (مش مستني الموديل)', dt < 400, 'خد ' + Math.round(dt) + ' م.ث');
      check('الشات اتفتح على شاشة التدريب', !!(TSAY && TSAY.list && TSAY.list.length >= 4), TSAY ? 'list=' + TSAY.list.length : 'TSAY=null');
      var first = TSAY && TSAY.list ? TSAY.list[0] : null;
      check('فيه جملة إنجليزي + ترجمة عربي', !!(first && /[A-Za-z]/.test(first.say || '') && /[\\u0600-\\u06FF]/.test(first.ar || '')), JSON.stringify(first || {}).slice(0, 120));
      var en = TSAY.list.filter(function(x){ return /[A-Za-z]/.test(x.say || ''); }).length;
      check('الموقف فيه ٥ جمل إنجليزي', en === 5, 'عدد الجمل ' + en);
      check('الموضوع هو «حفلة عيد ميلاد»', !!(S.talkGen['s' + idx] && S.talkGen['s' + idx].ar === 'حفلة عيد ميلاد'), S.talkGen['s' + idx] ? S.talkGen['s' + idx].ar : '');
      check('الموقف متعلّم إنه محلي', !!(S.talkGen['s' + idx] && S.talkGen['s' + idx].local), '');
      noBan('شاشة الموقف المفتوح');

      /* ٣) حالة فشل قديمة متخزّنة تترجع طبيعية */
      TALK_GEN['s3'] = { st: 'fail', msg: 'الوقت طال — جرّب تاني', at: Date.now() };
      route = { name:'talk' }; render();
      check('كارت فشل قديم ما بيفضلش فاشل', !(TALK_GEN['s3'] && TALK_GEN['s3'].st === 'fail'), '');
      noBan('تبويب المحادثة بعد حالة فشل قديمة');

      /* ٤) الموديل بيرد بعدين بنسخة أحسن قبل ما المستخدم يبدأ = بيتبدّل بهدوء */
      var idx2 = TALK_SEEDS.indexOf('المقهى');
      window.aiCall = function(){ return Promise.resolve(JSON.stringify({
        ar: 'المقهى', en: 'cafe', kind: 'موقف بسيط',
        openers: [{ ar: 'اطلب قهوة', say: 'A coffee for me, please.', hint: 'ابدأ' }],
        core: [{ ar: 'a', say: 'Do you have cake?', hint: '' }, { ar: 'b', say: 'One sugar, please.', hint: '' }, { ar: 'c', say: 'The bill, please.', hint: '' }, { ar: 'd', say: 'Thank you very much.', hint: '' }]
      })); };
      TALK_GEN_BUSY = false; TALK_GEN_AT = 0;   /* الموقف الأول معلّق — بنحاكي موقف جديد */
      talkOpen('s' + idx2);
      setTimeout(function(){
        check('نداء الموديل اشتغل في الخلفية والموقف فاضل مفتوح', !!(TSAY && TSAY.list && TSAY.list.length >= 4), '');
        check('قرار التبديل: محلي + لسه ما بدأش = يتبدّل', talkSwapOk({ local: 1 }, false) === true, '');
        check('قرار التبديل: محلي + بدأ = يفضل المحلي', talkSwapOk({ local: 1 }, true) === false, '');
        check('قرار التبديل: نسخة موديل موجودة = مفيش تبديل', talkSwapOk({ openers: [] }, false) === false, '');
        noBan('شاشة الموقف بعد التبديل');
        dump();
      }, 200);
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); dump(); }
  }, 700);
});
</script>`;

const firstScript = html.indexOf('<script');
const harness = html.slice(0, firstScript) + html.slice(firstScript).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'talk-local.html');
fs.writeFileSync(tmp, harness);

const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=25000', '--dump-dom', 'file://' + tmp], { maxBuffer: 96 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.pass ? '' : ' — ' + r.extra)); });
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
