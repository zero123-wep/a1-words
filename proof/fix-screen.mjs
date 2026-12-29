#!/usr/bin/env node
/* إصلاحات b31b على مسارها الحقيقي: الإعدادات (مفيش نص إنجليزي) · درس ٥ (مفيش تكرار) · الفيديو (nocookie)
   التشغيل: node proof/fix-screen.mjs */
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
  function txt() {
    var c = document.body.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('script, style, template, #results'), function(n){ n.parentNode.removeChild(n); });
    return c.textContent.replace(/\\s+/g, ' ').trim();
  }
  function dump(){ var p = document.createElement('pre'); p.id='results'; p.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out)))); document.body.appendChild(p); }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };

      /* ١) الإعدادات: خطأ إنجليزي خام في السجل */
      S.errs = [{ t: Date.now(), v: '5.350', k: 'promise', m: 'Failed to update a ServiceWorker for scope with script sw.js: Not found', w: 'sw.js:1' }];
      S.talkGenFail = 3;
      S.talkGenFailWhy = 'provider said: model not available';
      route = { name: 'settings' }; render();
      var t = txt();
      check('الإعدادات: مفيش «ServiceWorker» على الشاشة', t.indexOf('ServiceWorker') < 0, t.slice(0, 120));
      check('الإعدادات: مفيش «Failed» ولا «Not found»', t.indexOf('Failed') < 0 && t.indexOf('Not found') < 0, '');
      check('الإعدادات: مفيش سبب فشل خام من المزوّد', t.indexOf('provider said') < 0 && t.indexOf('model not available') < 0, '');
      check('الإعدادات: فيه سطر عربي هادي مكان السجل', /النظام عدّى/.test(t), t.slice(0, 160));
      check('الإعدادات: مواقف الكلام بصيغة عربية مطمّنة', /جهّزنا مواقف الكلام محليًا/.test(t), '');
      var TECH = ['ServiceWorker','Failed','Not found','Error','error','TypeError','undefined','null','Cannot','timeout','fetch'];
      var leaks = TECH.filter(function(w){ return t.indexOf(w) > -1; });
      check('الإعدادات: مفيش نص تقني إنجليزي ظاهر', leaks.length === 0, leaks.join(','));

      /* ٢) الأصوات: درس «i الطويلة» */
      route = { name: 'sounds' }; render();
      var card = document.querySelector('[data-sndgroup="ii"]');
      check('درس ٥ موجود في قايمة الأصوات', !!card, '');
      if (card) {
        var ct = card.textContent.replace(/\\s+/g, ' ').trim();
        check('اسم الدرس «i الطويلة»', ct.indexOf('i الطويلة') > -1, ct.slice(0, 80));
        check('«sheep» مكتوبة مرة واحدة بس في كارت الدرس', (ct.match(/sheep/g) || []).length === 1, ct);
        check('الشارة «ship / sheep» ظاهرة', ct.indexOf('ship / sheep') > -1, ct);
      }

      /* ٣) الفيديو: مصدر nocookie */
      route = { name: 'unit', n: 1 }; render();
      var v = document.querySelector('[data-vplay="yt"]');
      var src = v ? (v.getAttribute('data-vsrc') || '') : '';
      check('كارت فيديو الوحدة موجود', !!v, '');
      check('الفيديو من youtube-nocookie', src.indexOf('https://www.youtube-nocookie.com/embed/') === 0, src);
      check('الفيديو فيه rel=0 وiv_load_policy=3', /rel=0/.test(src) && /iv_load_policy=3/.test(src), src);

      dump();
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); dump(); }
  }, 700);
});
</script>`;

const firstScript = html.indexOf('<script');
const harness = html.slice(0, firstScript) + html.slice(firstScript).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'fix-screen.html');
fs.writeFileSync(tmp, harness);

const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=20000', '--dump-dom', 'file://' + tmp], { maxBuffer: 96 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.pass ? '' : ' — ' + r.extra)); });
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
