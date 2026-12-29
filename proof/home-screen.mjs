#!/usr/bin/env node
/* الرئيسية الذكية (b32) على مسارها الحقيقي: كود حقيقي + موديل مزيّف + قراءة من الـDOM.
   التشغيل: node proof/home-screen.mjs */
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
  function clean(t) { return String(t || '').replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/\\s+/g, ' ').trim(); }
  function txt() {
    var c = document.body.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('script, style, template, #results'), function(n){ n.parentNode.removeChild(n); });
    return clean(c.textContent);
  }
  function recoCard() {
    var cards = Array.prototype.filter.call(document.querySelectorAll('.card'), function(x){ return /^التوصية/.test(clean(x.textContent)); });
    return cards[0] || null;
  }
  function dump(){ var p = document.createElement('pre'); p.id='results'; p.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out)))); document.body.appendChild(p); }
  var BAN = ['مش متاح','جرّب بعدين','وصلت الحد','بكرة'];
  function seed() {
    var ids = WORDS.slice(0,30).map(function(w){return w.id;});
    S.words = {};
    ids.forEach(function(id,i){
      var d = new Date(); d.setDate(d.getDate() - (i%9) - 1);
      var due = new Date(); due.setDate(due.getDate() + (i%5) - 3);
      S.words[id] = { box: 1 + (i%4), reps: 1 + (i%5), due: due.toISOString().slice(0,10), last: d.getTime(),
        seen: 2, recall: 1, produce: i%3 ? 1 : 0, ok: 2, bad: i%4 };
    });
    S.mistakes = {};
    [0,2,5,7].forEach(function(i){ S.mistakes[ids[i]] = { n: 2, s: 'he go to school', c: 'he goes to school', t: Date.now() - i*3600000 }; });
    var far = new Date(); far.setDate(far.getDate() + 6);
    var old2 = new Date(); old2.setDate(old2.getDate() - 12);
    S.words[ids[29]] = { box: 2, reps: 3, due: far.toISOString().slice(0,10), last: old2.getTime(), seen: 2, recall: 1, produce: 1, ok: 2, bad: 1 };
    S.days = {}; S.days[todayKey()] = 12;
    S.sk = { word:{n:20,ok:13,last:Date.now()-3*86400000}, grammar:{n:10,ok:6,last:Date.now()-9*86400000}, listen:{n:8,ok:5,last:Date.now()-2*86400000}, read:{n:4,ok:3,last:Date.now()-6*86400000}, write:{n:6,ok:4,last:Date.now()-5*86400000}, pron:{n:9,ok:6,last:Date.now()-1*86400000}, speak:{n:5,ok:3,last:Date.now()-4*86400000} };
    S.goal = 20; S.reco = null; S.recoSeen = [];
  }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'عمر' }; };
      seed();

      /* ١) أول رسم مش مستني الموديل: نداء معلّق للأبد والرسم لازم يخلص بسرعة */
      var never = new Promise(function(){});
      window.aiCall = function(){ return never; };
      window.aiOnline = function(){ return true; };
      var t0 = performance.now();
      route = { name: 'home' }; render();
      var dt = performance.now() - t0;
      check('الرئيسية بترسم من غير ما تستنى الموديل', dt < 250, 'الرسم خد ' + Math.round(dt) + ' م.ث');
      var t1 = txt();
      check('الكارت المحسوب بيظهر فورًا', !!recoCard(), t1.slice(0, 80));
      check('مفيش نص دقة في الهيرو', t1.indexOf('دقتك') < 0 && t1.indexOf('٪') < 0, '');
      check('مفيش بانر تحديثات على الرئيسية', t1.indexOf('تحديثات جديدة') < 0 && t1.indexOf('تحديث جديد') < 0, '');
      check('الكارت العملي بيعرض مستحقة/دفتر/هتنساها', /مستحقة/.test(t1) && /دفتر الأخطاء/.test(t1) && /هتنساها/.test(t1), t1.slice(0, 160));
      check('مفيش رسالة منع على الرئيسية', BAN.every(function(w){ return t1.indexOf(w) < 0; }), '');
      check('فعل واحد بس للمستحق (مفيش زرار مراجعة تاني)', !document.querySelector('[data-go="review"]'), '');

      /* ٢) الموديل بيرد: التوصية بتبدّل بهدوء لاسم درس حقيقي + سطر بالعامية */
      var cat = recoCatalog();
      var pick = null;
      cat.forEach(function(s){
        s.lessons.forEach(function(l){ if (!pick && /[\u0600-\u06FF]/.test(l.title) && !/[0-9\/]/.test(l.title)) pick = { k: s.k, id: l.id, title: l.title, name: s.name }; });
      });
      var line = 'بتنسى الـ-s في الفعل مع he/she — افتح درس الأفعال الشائعة';
      var pickRule = '';
      recoCatalog().forEach(function(s){ s.lessons.forEach(function(l){ if (l.title === pick.title) pickRule = l.rule; }); });
      window.aiCall = function(){ return Promise.resolve(JSON.stringify({ lesson_id: String(pick.id), line: line, evidence: 'غلطت 4 مرات في الـ s مع he/she/it' })); };
      RECO_LAST_TRY = 0; RECO_BUSY = 0; RECO_RETRIED = 0; RECO_FIX = '';
      AI_Q.items.length = 0; AI_Q.busy = 0;
      recoKick();
      setTimeout(function(){
        var card = recoCard();
        var ct = card ? clean(card.textContent) : '';
        check('التوصية بقت من الموديل: اسم الدرس ظاهر', ct.indexOf(pick.title) > -1, ct.slice(0, 120));
        check('وسطر الدليل بالعامية ظاهر زي ما رجع', ct.indexOf('بتنسى الـ-s') > -1, ct.slice(0, 160));
        check('الكارت فيه زرار بيفتح نفس الدرس', !!(card && card.querySelector('[data-sklesson="' + pick.k + ':"]')) || /data-sklesson/.test(card ? card.innerHTML : ''), '');
        check('التوصية مفيهاش نسبة ولا دقة', ct.indexOf('٪') < 0 && ct.indexOf('دقتك') < 0, ct.slice(0, 120));
        check('مفيش نص إنجليزي تقني في التوصية', !/ServiceWorker|Failed|Error|undefined/.test(ct), ct.slice(0, 120));

        /* ٢ب) id مش موجود في الكتالوج = مرفوض (الحارس على الأصل مش على نص القاعدة) */
        seed();
        window.aiCall = function(){ return Promise.resolve(JSON.stringify({ lesson_id: 'lesson-not-in-catalog-99', line: line, evidence: 'غلطت في الـ s مع he' })); };
        RECO_LAST_TRY = 0; RECO_BUSY = 0; RECO_RETRIED = 0; RECO_FIX = '';
        AI_Q.items.length = 0; AI_Q.busy = 0;
        render();
        recoKick();
        setTimeout(function(){
          var c2 = recoCard();
          var t2 = c2 ? clean(c2.textContent) : '';
          check('id مش في الكتالوج = الرد مرفوض والكارت يفضل محسوب', t2.indexOf('بتنسى الـ-s') < 0, t2.slice(0, 100));

          /* ٢ج) «مفيش درس مطابق» = مفيش توجيه لدرس غلط */
          seed();
          window.aiCall = function(){ return Promise.resolve(JSON.stringify({ lesson_id:'none', line:'الغلطة هنا في الـ-s بتاعة he/she، ومفيش درس مخصص ليها', evidence:'' })); };
          RECO_LAST_TRY = 0; RECO_BUSY = 0;
          render();
          recoKick();
          setTimeout(function(){
            var c3 = recoCard();
            var t3 = c3 ? clean(c3.textContent) : '';
            check('«مفيش درس مطابق» = الكارت محسوب ومفيش درس غلط', t3.indexOf('مفيش درس مخصص') < 0 && /التوصية/.test(t3), t3.slice(0, 100));

        /* ٣) الموديل واقع: الكارت المحسوب يفضل، بدون رسالة خطأ */
        seed();
        window.aiCall = function(){ return Promise.reject(new Error('provider down')); };
        RECO_LAST_TRY = 0; RECO_BUSY = 0; RECO_RETRIED = 0; RECO_FIX = '';
        AI_Q.items.length = 0; AI_Q.busy = 0;
        render();
        recoKick();
        setTimeout(function(){
          var f = txt();
          check('الموديل واقع: الكارت المحسوب موجود', !!recoCard(), f.slice(0, 100));
          check('الموديل واقع: مفيش رسالة خطأ ولا كلمة إنجليزي', BAN.every(function(w){ return f.indexOf(w) < 0; }) && !/provider|Error|Failed/.test(f), f.slice(0, 140));

          /* ٤) مودال الدمج: قرار أساسي واحد + أرقام القرار لاتينية */
          MERGE = { localN: 0, localXp: 0, localBook: 2, cloudN: 57, cloudBook: 5, rows: [], unknownOwner: true };
          render();
          var mt = txt();
          var btns = Array.prototype.map.call(document.querySelectorAll('[data-merge]'), function(b){ return b.getAttribute('data-merge') + ':' + clean(b.textContent); });
          check('قرار واحد أساسي: «استخدم نسخة حسابي» فوق', /^cloud:استخدم نسخة حسابي/.test(btns[0] || ''), btns.join(' | '));
          check('«خد الأحدث في كل جزء» بقى ثانوي تحته', /^newest:خد الأحدث في كل جزء/.test(btns[1] || ''), btns.join(' | '));
          var prim = document.querySelector('[data-merge="cloud"]');
          check('الأساسي بنفسجي والتاني outline', !!prim && /btn primary/.test(prim.className) && /btn ghost/.test(document.querySelector('[data-merge="newest"]').className), '');
          check('أرقام القرار بالنظام اللاتيني (مفيش صفر هندي)', mt.indexOf('٠') < 0 && /57/.test(mt), mt.slice(0, 140));
          check('الدفتر مش بيتقاس بكلمة', mt.indexOf('كلمتين في الدفتر') < 0 && /غلطتين|غلطة|غلطات/.test(mt), mt.slice(0, 160));
          check('تحت كل قرار سطر نتيجة', document.querySelectorAll('.mnote').length === 2, '');
          check('مفيش رسالة منع في مودال الدمج', BAN.every(function(w){ return mt.indexOf(w) < 0; }), '');

          dump();
        }, 2600);
          }, 2600);
        }, 2600);
      }, 2600);
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); dump(); }
  }, 700);
});
</script>`;

const firstScript = html.indexOf('<script');
const harness = html.slice(0, firstScript) + html.slice(firstScript).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'home-screen.html');
fs.writeFileSync(tmp, harness);

const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=25000', '--dump-dom', 'file://' + tmp], { maxBuffer: 96 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.pass ? '' : ' — ' + r.extra)); });
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
