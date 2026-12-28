#!/usr/bin/env node
/* قسم «الجمل» على مساره الحقيقي: كود حقيقي + TTS مزيّف + قراءة من الـDOM.
   التشغيل: node proof/sent-screen.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'unitsent.json'), 'utf8'));

const fake = `<script>
(function(){
  window.__said = [];
  var FakeTTS = { speak: function(u){ window.__said.push(String(u && u.text || '')); }, cancel: function(){}, getVoices: function(){ return []; } };
  var FakeUtt = function(t){ this.text = t; this.lang=''; };
  try { Object.defineProperty(window, 'speechSynthesis', { value: FakeTTS, configurable: true, writable: true }); } catch(e) { window.speechSynthesis = FakeTTS; }
  try { Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtt, configurable: true, writable: true }); } catch(e) { window.SpeechSynthesisUtterance = FakeUtt; }
})();
</script>`;

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(n, c, e) { out.push({ name:n, pass:!!c, extra:e || '' }); }
  function txt() { return document.body.textContent.replace(/\\s+/g, ' ').trim(); }
  /* نص الواجهة بس — من غير نص الجمل نفسها */
  function uiTxt() {
    var c = document.body.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('.sbub, script, style, template'), function(n){ n.parentNode.removeChild(n); });
    return c.textContent.replace(/\\s+/g, ' ').trim();
  }
  function goSent() { route = { name:'sent' }; render(); }
  function goUnit(n) { route = { name:'sentunit', n:n }; render(); }
  function dump(){ var p = document.createElement('pre'); p.id='results'; p.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out)))); document.body.appendChild(p); }
  var BAN = ['مش متاح','جرّب بعدين','وصلت الحد','بكرة','اتغيّر النهاردة'];
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };

      /* 1) التبويب */
      render();
      var nav = document.getElementById('nav');
      var tabs = nav ? nav.textContent : '';
      check('التبويب «الجمل» ظاهر في الشريط السفلي', /الجمل/.test(tabs), tabs.slice(0, 90));

      /* 2) قايمة الوحدات */
      goSent();
      var rows = document.querySelectorAll('[data-sentunit], .qrow');
      var allRows = document.querySelectorAll('.qrow');
      check('قايمة الجمل بتعرض ٤٥ وحدة', allRows.length === 45, 'عدد الصفوف ' + allRows.length);
      var open = document.querySelectorAll('[data-sentunit]').length;
      var locked = document.querySelectorAll('.qrow[disabled]').length;
      check('فيه وحدات مقفولة مقفولة فعلًا', locked > 0 && open + locked === 45, 'مفتوح ' + open + ' · مقفول ' + locked);
      check('قايمة الوحدات بتقول عدد الجمل', /١٠ جملة|10 جملة/.test(txt()), txt().slice(0, 140));
      check('مفيش رسالة منع على قايمة الجمل', BAN.every(function(w){ return uiTxt().indexOf(w) < 0; }), uiTxt().slice(0, 140));

      /* 3) الوحدة الأولى */
      goUnit(1);
      var cards = document.querySelectorAll('.sbub');
      check('الوحدة فيها ١٠ كروت', cards.length === 10, 'عدد الكروت ' + cards.length);
      var lens = Array.prototype.map.call(cards, function(c){ return Number(c.getAttribute('data-len')); });
      var asc = lens.every(function(v, i){ return i === 0 || v >= lens[i-1]; });
      check('الكروت مرتبة من الأقصر للأطول', asc, lens.join(','));
      var hasEn = true, hasAr = true;
      Array.prototype.forEach.call(cards, function(c){
        var en = c.querySelector('.sen'), ar = c.querySelector('.sar');
        if (!en || !en.textContent.trim() || en.getAttribute('dir') !== 'ltr') hasEn = false;
        if (!ar || !ar.textContent.trim() || ar.getAttribute('dir') !== 'rtl') hasAr = false;
      });
      check('كل كارت: إنجليزي كبير فوق + عربي تحته', hasEn && hasAr, '');

      /* 4) زر السماع */
      var btns = document.querySelectorAll('.sbub .sspk');
      check('كل جملة ليها زر سماع', btns.length === 10, 'عدد الأزرار ' + btns.length);
      window.__said = [];
      if (btns[0]) btns[0].click();
      var said = window.__said.slice();
      var en0 = cards[0] ? cards[0].querySelector('.sen').textContent.trim() : '';
      check('السماع بينطق الجملة الإنجليزية نفسها', said.length > 0 && said[0].indexOf(en0) === 0, said.join('|') + ' ↔ ' + en0);

      /* 5) «خلصتها» من المحادثة، في حقل جديد */
      var before = JSON.stringify(S.sentDone || {});
      var other = JSON.stringify({ w: S.words, b: S.book, h: S.hist, u: S.units });
      /* المسار الحقيقي: نكتب في مربع المحادثة ونبعت */
      try {
        TALK = { msgs: [], typed: 'How are you?' };
        if (typeof aiCooling === 'function') aiCooling = function(){ return true; };
        talkSend();
      } catch (e) { out.push({ name:'EXCEPTION talkSend', pass:false, extra:String(e && e.message) }); }
      var marked = !!(S.sentDone && Object.keys(S.sentDone).length > before.replace(/[{}]/g,'').length - 1);
      check('جملة اتقالت صح في المحادثة اتعلّمت «خلصتها»', !!(S.sentDone && Object.keys(S.sentDone).length > 0), JSON.stringify(S.sentDone || {}));
      check('التقدم القديم متغيّرش', JSON.stringify({ w: S.words, b: S.book, h: S.hist, u: S.units }) === other, '');
      goUnit(1);
      var doneCards = document.querySelectorAll('.sbub.done');
      check('الكارت بقى متعلّم في الشاشة', doneCards.length > 0, 'عدد المتعلّم ' + doneCards.length);
      check('مكتوب «خلصتها» على الكارت', /خلصتها/.test(txt()), txt().slice(0, 120));

      /* 6) مفيش جملة اتشالت */
      var total = 0;
      for (var k = 1; k <= 45; k++) { goUnit(k); total += document.querySelectorAll('.sbub').length; }
      check('٤٥٠ جملة موجودة ومفيش جملة اتشالت', total === 450, 'الإجمالي ' + total);

      /* 7) مفيش رسالة منع في أي شاشة جمل */
      var bad = [];
      for (var j = 1; j <= 45; j++) { goUnit(j); var t = uiTxt(); BAN.forEach(function(w){ if (t.indexOf(w) > -1) bad.push(j + ':' + w); }); }
      check('مفيش رسالة منع في أي وحدة', bad.length === 0, bad.slice(0,3).join(','));

      dump();
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); dump(); }
  }, 700);
});
</script>`;

const firstScript = html.indexOf('<script');
const harness = html.slice(0, firstScript) + fake + html.slice(firstScript).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'sent-screen.html');
fs.writeFileSync(tmp, harness);

const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=30000', '--dump-dom', 'file://' + tmp], { maxBuffer: 96 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.pass ? '' : ' — ' + r.extra)); });
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
