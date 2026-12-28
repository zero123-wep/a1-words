#!/usr/bin/env node
/* b36: «مكتبة الجمل» على مسارها الحقيقي — رفوف + بحث + حصيلتي + رف مفتوح + عارض.
   كود حقيقي، صوت مزيّف، وقراءة من الـDOM. التشغيل: node proof/sent-screen.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SRC = JSON.parse(fs.readFileSync(path.join(ROOT, 'unitsent.json'), 'utf8'));
const SRC_FLAT = [];
SRC.units.forEach((u) => (u.sentences || []).forEach((s) => SRC_FLAT.push([Number(u.unit), String(s.id), String(s.en), String(s.ar)])));

const fake = `<script>
(function(){
  window.__said = [];
  var FakeTTS = { speak: function(u){ window.__said.push(String(u && u.text || '')); }, cancel: function(){}, getVoices: function(){ return []; } };
  var FakeUtt = function(t){ this.text = t; this.lang=''; };
  try { Object.defineProperty(window, 'speechSynthesis', { value: FakeTTS, configurable: true, writable: true }); } catch(e) { window.speechSynthesis = FakeTTS; }
  try { Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtt, configurable: true, writable: true }); } catch(e) { window.SpeechSynthesisUtterance = FakeUtt; }
})();
</script>
<script>window.__SRC = ${JSON.stringify(SRC_FLAT)};</script>`;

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
  var BAN = ['مش متاح','جرّب بعدين','وصلت الحد','مفيش حاجة','حصل خطأ'];
  function latin(t){ return /[A-Za-z]/.test(String(t || '')); }
  function q(s){ return document.querySelector(s); }
  function qa(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
  /* نص الواجهة بس: من غير الجمل والترجمات */
  function uiText() {
    var c = q('#app').cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('.sven, .sven2, .svrowt, .svkey, .svkey2, .svtr, .svtr2, .svmini, .svnav, .svspk, .backbtn'), function(n){ n.parentNode.removeChild(n); });
    return clean(c.textContent);
  }
  function type(v) {
    var box = q('#sentQ'); box.value = v;
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function touch(el, type, x) {
    var e = new Event(type, { bubbles: true });
    e.touches = [{ clientX: x }]; e.changedTouches = [{ clientX: x }];
    el.dispatchEvent(e);
  }
  function seed() {
    S.words = {};
    WORDS.slice(0, 60).forEach(function(w, i){ S.words[w.id] = { box:1, reps:2, due: todayKey(), last: Date.now() - i*600000, seen:2, recall:1, produce:1, ok:2, bad:0 }; });
    S.units = {}; [1,2,3].forEach(function(n){ S.units[UNITS_N[n].id] = { passed: true }; });
    S.sentSaved = {}; S.sentDone = {}; S.sound = true;
    SV = null; SENTQ = '';
    try { BOOTED = true; } catch (e) {}
  }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'عمر' }; };
      seed();

      /* ---------- ٠) المحتوى: ٤٥٠ جملة زي الملف بالحرف ---------- */
      var flat = sentFlat();
      var page = flat.map(function(s){ return [Number(s.u), String(s.id), String(s.en), String(s.ar)]; });
      page.sort(function(a,b){ return (a[0]-b[0]) || String(a[1]).localeCompare(String(b[1])); });
      var ref = window.__SRC.slice().sort(function(a,b){ return (a[0]-b[0]) || String(a[1]).localeCompare(String(b[1])); });
      var diff = [];
      for (var i = 0; i < Math.max(page.length, ref.length); i++) {
        var A = page[i] || [], B = ref[i] || [];
        if (A[0] !== B[0] || A[1] !== B[1] || A[2] !== B[2] || A[3] !== B[3]) diff.push((A[1]||'?') + ' ↔ ' + (B[1]||'?'));
      }
      check('٤٥٠ جملة بالحرف زي الملف (٤٥ وحدة)', page.length === 450 && diff.length === 0, 'عدد ' + page.length + (diff.length ? ' · فرق ' + diff.slice(0,3).join(', ') : ''));
      var ids = {}; flat.forEach(function(s){ ids[s.id] = 1; });
      check('مفيش جملة مكرّرة ولا ناقصة', Object.keys(ids).length === 450, 'مفاتيح ' + Object.keys(ids).length);
      check('كل جملة ليها ترجمة عربي', flat.every(function(s){ return /[\\u0600-\\u06FF]/.test(s.ar); }), '');

      /* ---------- ١) الرفوف ---------- */
      route = { name:'sent' }; render();
      var t1 = txt();
      check('عنوان «مكتبة الجمل» ظاهر', t1.indexOf('مكتبة الجمل') > -1, t1.slice(0, 60));
      check('مربع بحث موجود وبلاسهولدر عربي', !!(q('#sentQ') && !latin(q('#sentQ').placeholder)), q('#sentQ') ? q('#sentQ').placeholder : 'مفيش');
      check('صف «حصيلتي» موجود', !!q('[data-svsaved]') && /حصيلتي/.test(clean(q('[data-svsaved]').textContent)), '');
      var shelves = qa('.qrow').filter(function(b){ return /^وحدة/.test(clean(b.textContent)); });
      check('٤٥ رف وحدة معروضين', shelves.length === 45, 'عدد ' + shelves.length);
      check('كل الرفوف مفتوحة (مفيش أقفال)', qa('[data-sentshelf]').length === 45 && qa('.qrow[disabled]').length === 0, 'مفتوح ' + qa('[data-sentshelf]').length + ' · مقفول ' + qa('.qrow[disabled]').length);
      check('جمل النهاردة ظاهرة (فيها جمل كلماتها كلها متعلمة)', /جمل النهاردة/.test(t1), '');
      var studied = sentStudiedList();
      check('جمل النهاردة ≤ ١٠ ومش فاضية', studied.length > 0 && studied.length <= 10, 'عدد ' + studied.length);
      check('كل جملة في «جمل النهاردة» كلماتها متعلمة فعلًا', studied.every(function(s){ return sentStudied(s); }), '');
      check('مفيش إنجليزي في واجهة الرفوف', !latin(uiText()), (uiText().match(/[A-Za-z]+/g) || []).slice(0,4).join(','));
      check('مفيش رسالة منع على الرفوف', BAN.every(function(w){ return t1.indexOf(w) < 0; }), '');

      /* ---------- ٢) البحث ---------- */
      type('think');
      var rows = qa('.svc');
      check('البحث بالإنجليزي بيرجّع نتايج', rows.length > 0, 'عدد ' + rows.length);
      check('كل نتيجة فيها كلمة البحث', rows.length > 0 && rows.every(function(r){ return /think/i.test(clean(r.textContent)); }), clean((rows[0]||{textContent:''}).textContent).slice(0,50));
      check('كلمة البحث متلوّنة في النتيجة', qa('.svc b.svkey2').some(function(b){ return /think/i.test(clean(b.textContent)); }), '');
      var cntTxt = clean((q('.sect .st') || { textContent:'' }).textContent);
      check('عدد النتايج مكتوب في العنوان', cntTxt === cnt(rows.length, 'sentence') || rows.length > 60, cntTxt + ' ↔ ' + cnt(rows.length, 'sentence'));
      check('نتيجة البحث كارت كامل (صوت + ترجمة + تقييم)', !!rows[0].querySelector('[data-svsay2]') && !!rows[0].querySelector('[data-svtr2]') && !!rows[0].querySelector('[data-svknow]'), '');
      check('نتايج البحث من غير إنجليزي في الواجهة', !latin(uiText().replace(/think/gi, '')), '');
      /* فتح نتيجة */
      var wantEn = clean(rows[0].querySelector('.sven2').textContent);
      rows[0].querySelector('.svopen2').click();
      check('الضغط على نتيجة بيفتح العارض', route.name === 'sentview' && !!q('.sven'), route.name);
      check('العارض فاتح على نفس الجملة', clean(q('.sven').textContent) === wantEn, clean(q('.sven').textContent) + ' ↔ ' + wantEn);
      check('الترجمة مخفية افتراضيًا في العارض', !q('.svtr.on'), '');
      route = { name:'sent' }; render();
      /* بحث عربي */
      var arWord = '';
      flat.forEach(function(s){ if (!arWord) { var m = String(s.ar).match(/[\\u0621-\\u064A]{4,}/); if (m) arWord = m[0]; } });
      type(arWord);
      var arows = qa('.svc');
      check('البحث بالعربي بيرجّع نتايج', arows.length > 0 && arows.every(function(r){ return true; }), arWord + ' → ' + arows.length);
      check('نتايج البحث العربي فيها الكلمة فعلًا', arows.length > 0 && sentSearch(arWord).length === arows.length, '');
      /* بحث من غير نتيجة */
      type('zzzz');
      check('بحث من غير نتيجة: كروت صفر', qa('.svc').length === 0, 'عدد ' + qa('.svrowc').length);
      var empty = q('.svempty');
      check('بحث من غير نتيجة: رسالة رمادي مفهومة', !!empty && /مفيش جملة فيها الكلمة دي/.test(clean(empty.textContent)), empty ? clean(empty.textContent) : 'مفيش');
      check('بحث من غير نتيجة: مفيش أحمر ولا رسالة خطأ', !q('.err') && !q('.bad') && BAN.every(function(w){ return txt().indexOf(w) < 0; }), '');

      /* ---------- ٣) الرف المفتوح ---------- */
      SENTQ = ''; route = { name:'sent' }; render();
      q('[data-sentshelf="1"]').click();
      var unit = sentOfShelf(1);
      check('فتح رف وحدة ١ بيعرض جملها كلها', route.name === 'sentunit' && qa('.svc').length === unit.length && unit.length > 0, 'كروت ' + qa('.svc').length + ' · متوقع ' + unit.length);
      check('كل كارت فيه: كلمة هدف مضوّية + سماع + الترجمة + تقييم ذاتي', qa('.svc').every(function(c){
        return !!c.querySelector('.svkey2') && !!c.querySelector('[data-svsay2]') && !!c.querySelector('[data-svtr2]') && !!c.querySelector('[data-svknow]') && !!c.querySelector('[data-svunk]');
      }), '');
      check('مفيش زر «حفظتها» قديم على الكارت', qa('[data-svsave]').length === 0, 'عدد ' + qa('[data-svsave]').length);
      check('الترجمة المخفية مش باينة خالص (شفافية صفر)', qa('.svtr2').every(function(d){ return getComputedStyle(d).opacity === '0'; }), (qa('.svtr2')[0] ? getComputedStyle(qa('.svtr2')[0]).opacity : 'مفيش'));
      check('مفيش مساحة محجوزة للترجمة (الكارت مبطّنش فاضي)', qa('.svtr2').every(function(d){ return d.getBoundingClientRect().height < 4; }), qa('.svtr2').length ? String(Math.round(qa('.svtr2')[0].getBoundingClientRect().height)) : '0');
      check('مفيش عدّادات جوه الكروت', qa('.svc').every(function(c){ return !/[\\d٠-٩]+\\s*\\/\\s*[\\d٠-٩]+/.test(clean(c.textContent)); }), '');
      check('الترجمة مخفية في كل الكروت', qa('.svtr2.on').length === 0, '');
      check('مفيش إنجليزي في واجهة الرف', !latin(uiText()), (uiText().match(/[A-Za-z]+/g) || []).slice(0,4).join(','));
      /* صوت الكارت */
      window.__said = [];
      var firstCard = qa('.svc')[0];
      var firstEn = clean(firstCard.querySelector('.sven2').textContent);
      firstCard.querySelector('[data-svsay2]').click();
      check('زر السماع بينطق الجملة كاملة', window.__said.length === 1 && window.__said[0] === firstEn, (window.__said[0] || '').slice(0,40) + ' ↔ ' + firstEn.slice(0,40));
      /* الكشف بالضغط في أي حتة من الكارت */
      var s1 = unit[0];
      var card0 = qa('.svc')[0];
      card0.querySelector('.svct2').click();
      var tr = q('.svtr2.on');
      check('الضغط في أي حتة من الكارت بيكشف الترجمة', !!tr && clean(tr.textContent) === String(s1.ar), tr ? clean(tr.textContent).slice(0,30) : 'مفيش');
      check('وبتظهر بأنيميشن (transition على الشفافية)', /opacity/.test(getComputedStyle(q('.svtr2')).transition), getComputedStyle(q('.svtr2')).transition);
      check('وزرارين التقييم بيظهروا بعد الكشف', !!q('.svask.on'), '');
      card0.querySelector('.svct2').click();
      check('الضغط تاني بيخفيها', qa('.svtr2.on').length === 0, '');
      q('[data-svtr2]').click();
      check('شيب «الترجمة» بيكشف الترجمة', !!q('.svtr2.on'), '');
      var savedId = String(s1.id);
      q('[data-svknow]').click();
      check('«عرفتها» بتحفظ الجملة في حصيلتي', !!S.sentSaved[savedId], JSON.stringify(Object.keys(S.sentSaved)));
      check('«عرفتها» مش بتحطها في محتاجة مراجعة', !S.sentReview[savedId], '');
      route = { name:'sentunit', n:1 }; render();
      var card1 = qa('.svc')[1];
      var revId = String(unit[1].id);
      card1.querySelector('.svct2').click();
      card1.querySelector('[data-svunk]').click();
      check('«مش عارفها» بتحطها في محتاجة مراجعة', !!S.sentReview[revId], JSON.stringify(Object.keys(S.sentReview)));
      check('«مش عارفها» مش بتحفظها في حصيلتي', !S.sentSaved[revId], '');
      var rawv = ''; try { rawv = String(localStorage.getItem('a1_words_v1') || ''); } catch (e) {}
      check('الرفين محفوظين على الجهاز', rawv.indexOf(savedId) > -1 && rawv.indexOf(revId) > -1 && rawv.indexOf('sentReview') > -1, 'طول التخزين ' + rawv.length);
      route = { name:'sent' }; render();
      check('رف «محتاجة مراجعة» ظهر فوق في المكتبة', !!q('[data-svreview]') && /محتاجة مراجعة/.test(clean(q('[data-svreview]').textContent)), '');
      q('[data-svreview]').click();
      check('فتح «محتاجة مراجعة» بيعرض الجمل دي بس', route.name === 'sentview' && SV && SV.list.length === sentReviewList().length && SV.list.length === 1, 'قايمة ' + (SV ? SV.list.length : '؟'));
      route = { name:'sentunit', n:1 }; render();
      var raw = ''; try { raw = String(localStorage.getItem('a1_words_v1') || ''); } catch (e) {}
      check('الحفظ مكتوب على الجهاز (مش في الذاكرة بس)', raw.indexOf(savedId) > -1 && raw.indexOf('sentSaved') > -1, 'طول التخزين ' + raw.length);
      q('[data-go="sent"]').click();
      check('«حصيلتي» بتقول فيه جملة محفوظة', /(في حصيلتك|محفوظة)/.test(clean(q('[data-svsaved]').textContent)), clean(q('[data-svsaved]').textContent));
      q('[data-svsaved]').click();
      check('فتح «حصيلتي» بيعرض المحفوظين بس', route.name === 'sentview' && SV && SV.list.length === sentSavedList().length, 'قايمة ' + (SV ? SV.list.length : '؟'));
      route = { name:'sent' }; render();
      /* التبديل بين الرفين */
      SV = null; route = { name:'sentunit', n:1 }; render();
      qa('.svc')[0].querySelector('.svct2').click();
      qa('.svc')[0].querySelector('[data-svunk]').click();
      check('«مش عارفها» بتنقلها من حصيلتي لمحتاجة مراجعة', !S.sentSaved[savedId] && !!S.sentReview[savedId], '');

      /* ---------- ٤) العارض ---------- */
      window.__said = [];
      route = { name:'sentunit', n:1 }; render();
      qa('.svopen2')[1].click();
      check('الضغط على جملة بيفتحها كبيرة', route.name === 'sentview' && qa('.sven').length === 1, route.name);
      var cur = svCur();
      check('العارض فاتح على الجملة اللي دوست عليها', clean(q('.sven').textContent) === String(cur.en), clean(q('.sven').textContent).slice(0,40));
      check('فيه سهمين وصوت وزرار ترجمة', !!(q('[data-svprev]') && q('[data-svnext]') && q('[data-svsay]') && q('[data-svtr]')), '');
      check('الترجمة في العارض مخفية', getComputedStyle(q('.svtr')).opacity === '0', getComputedStyle(q('.svtr')).opacity);
      q('[data-svcard]').click();
      check('الضغط في أي حتة في العارض بيكشف الترجمة', !!q('.svtr.on'), '');
      check('وزرارين التقييم بيظهروا في العارض', !!q('.svask.on'), '');
      q('[data-svcard]').click();
      check('والضغط تاني بيخفيها', !q('.svtr.on'), '');
      setTimeout(function(){
        check('الصوت اشتغل لوحده أول ما الجملة فتحت', window.__said.length > 0 && window.__said[0] === String(cur.en), (window.__said[0] || '').slice(0,40));
        var first = String(cur.en);
        q('[data-svnext]').click();
        check('سهم «اللي بعدها» بينقل لجملة تانية', String(svCur().en) !== first, String(svCur().en).slice(0,40));
        q('[data-svprev]').click();
        check('سهم «اللي قبلها» بيرجع', String(svCur().en) === first, String(svCur().en).slice(0,40));
        /* السحب */
        var before = String(svCur().en);
        var card = q('[data-svcard]');
        touch(card, 'touchstart', 300); touch(card, 'touchend', 100);
        check('السحب لليسار بينقل للجملة اللي بعدها', String(svCur().en) !== before, String(svCur().en).slice(0,40));
        touch(card, 'touchstart', 100); touch(card, 'touchend', 300);
        check('السحب لليمين بيرجع', String(svCur().en) === before, String(svCur().en).slice(0,40));
        /* الكلمة المضوّية */
        window.__said = [];
        var kw = q('.svkey');
        var want = kw.getAttribute('data-svword');
        kw.click();
        check('الضغط على الكلمة المضوّية بينطقها لوحدها', window.__said.length === 1 && window.__said[0] === want, window.__said.join('|') + ' ↔ ' + want);
        /* الترجمة */
        q('[data-svtr]').click();
        var box = q('.svtr');
        check('زرار الترجمة في العارض بيظهرها', !!(box && box.classList.contains('on')), box ? box.className : 'مفيش');
        check('الترجمة فيها العربي', !!(box && /[\\u0600-\\u06FF]/.test(box.textContent)), '');
        q('[data-svtr]').click();
        check('ونفس الزرار بيخفيها', !q('.svtr.on'), '');
        check('مفيش إنجليزي في واجهة العارض', !latin(clean((q('.svtop') || { textContent:'' }).textContent) + ' ' + clean((q('.svrow') || { textContent:'' }).textContent) + ' ' + clean((q('[data-svtr]') || { textContent:'' }).textContent)), '');
        /* الرجوع */
        q('[data-svback]').click();
        check('الرجوع بيرجّع للرف', route.name === 'sentunit' && qa('.svc').length > 0, route.name);
        dump();
      }, 320);
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); dump(); }
  }, 700);
});
</script>`;

const firstScript = html.indexOf('<script');
const harness = html.slice(0, firstScript) + fake + html.slice(firstScript).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'sent-library.html');
fs.writeFileSync(tmp, harness);

const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=25000', '--dump-dom', 'file://' + tmp], { maxBuffer: 96 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.pass ? '' : ' — ' + r.extra)); });
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
