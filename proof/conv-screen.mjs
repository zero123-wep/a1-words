#!/usr/bin/env node
/* محادثة الوحدة على مسار الشاشة: تتفتح مع الوحدة، تشتغل من غير نت، ووضع التمرين بيرجّع الأسطر.
   التشغيل: node proof/conv-screen.mjs */
import fs from 'fs'; import os from 'os'; import path from 'path'; import cp from 'child_process';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(n, c, e) { out.push({ name:n, pass:!!c, extra:e||'' }); }
  function lines() { return document.querySelectorAll('[data-convline]').length; }
  function hid() { return document.querySelectorAll('[data-convline].hid').length; }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      window.fetch = function(){ return Promise.reject(new Error('offline')); };
      Object.defineProperty(navigator, 'onLine', { get: function(){ return false; }, configurable: true });
      S.sound = false;
      route = { name:'unit', n: 1 }; render();
      var box = document.getElementById('convBox');
      check('محادثة الوحدة ظاهرة جوه شاشة الوحدة', !!box, box ? '' : 'مفيش صندوق');
      check('فيها أسطر', lines() > 2, 'lines=' + lines());
      var txt = box ? box.textContent : '';
      check('كل سطر إنجليزي وعربي', /[A-Za-z]{3}/.test(txt) && /[\u0600-\u06FF]/.test(txt), txt.slice(0, 60));
      check('مفيش «دورك» على الشاشة', !/دورك/.test(txt), '');
      check('أسطر المتعلّم على ناحية لوحدها بلون مختلف', document.querySelectorAll('.crow.me .cbub.me').length > 0, 'me=' + document.querySelectorAll('.crow.me .cbub.me').length);
      check('اسم المتكلم فوق أول فقاعة لكل واحد', document.querySelectorAll('.cw').length >= 2, 'cw=' + document.querySelectorAll('.cw').length);
      check('فيها زرار سماع لكل سطر', document.querySelectorAll('[data-say]').length >= lines(), 'spk=' + document.querySelectorAll('[data-say]').length);
      var before = lines();
      var hb = document.querySelector('[data-convhide]');
      check('زرار الإخفاء موجود', !!hb, '');
      if (hb) hb.click();
      check('الأسطر اتخفت ولسه مكانها', hid() > 0 && lines() === before, 'hid=' + hid() + ' lines=' + lines());
      var hb2 = document.querySelector('[data-convhide]');
      if (hb2) hb2.click();
      check('الأسطر رجعت', hid() === 0 && lines() === before, 'hid=' + hid());
      route = { name:'talk' }; render();
      var row = document.querySelector('[data-convgo]');
      check('سطر «محادثة الوحدة» جوه تاب المحادثة', !!row, '');
      if (row) row.click();
      check('فتح شاشة المحادثة', route.name === 'conv' && !!document.getElementById('convBox'), route.name);
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) }); }
    var pre = document.createElement('pre'); pre.id = 'results';
    pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out))));
    document.body.appendChild(pre);
  }, 800);
});
</script>`;
const first = html.indexOf('<script');
const harness = html.slice(0, first) + '<style>*{animation:none!important;transition:none!important}</style>' + html.slice(first).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'conv-screen.html');
fs.writeFileSync(tmp, harness);
const dom = cp.execFileSync('google-chrome', ['--headless=new','--no-sandbox','--disable-gpu','--virtual-time-budget=15000','--dump-dom','file://'+tmp], { maxBuffer: 64*1024*1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass?'✓':'✗')+' '+r.name+(r.pass?'':' — '+r.extra)); });
console.log('\n' + (rows.length-fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail?1:0);
