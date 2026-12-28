#!/usr/bin/env node
/* الكلام اللي مالوش نهاية: onend مش بيتنادى (زي أندرويد) — لازم الـwatchdog يرجّع المايك.
   التشغيل: node proof/tts-watchdog.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const fake = `<script>
(function(){
  window.__srStarts = 0; window.__order = [];
  function FakeSR(){}
  FakeSR.prototype.start = function(){ window.__srStarts++; window.__order.push('sr:start'); };
  FakeSR.prototype.abort = function(){}; FakeSR.prototype.stop = function(){};
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  /* TTS بيقبل الكلام وعمره ما بينادي onend */
  var T = { speak: function(){ window.__order.push('tts:speak'); }, cancel: function(){}, getVoices: function(){ return []; } };
  var U = function(t){ this.text = t; this.lang=''; };
  try { Object.defineProperty(window,'speechSynthesis',{value:T,configurable:true,writable:true}); } catch(e){ window.speechSynthesis=T; }
  try { Object.defineProperty(window,'SpeechSynthesisUtterance',{value:U,configurable:true,writable:true}); } catch(e){ window.SpeechSynthesisUtterance=U; }
})();
</script>`;

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(n, c, e) { out.push({ name:n, pass:!!c, extra:e||'' }); }
  setTimeout(function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      S.sound = true;
      TALK = { t: TSB[0], msgs: [{ role:'assistant', say:'Hi!', ask:'Where are you going today?' }], asked: [], busy:false, st:'speak', call:true };
      route = { name:'talk' };
      render();
      var s0 = window.__srStarts;
      callSay('Hi! Where are you going today?');
      check('الحالة بقت «بيتكلم»', TALK.st === 'speak', 'st=' + TALK.st);
      setTimeout(function(){
        check('onend ماجاش → المايك رجع لوحده', window.__srStarts > s0 && TALK.st === 'listen', 'starts ' + s0 + '→' + window.__srStarts + ' st=' + TALK.st);
        var pre = document.createElement('pre'); pre.id = 'results';
        pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out))));
        document.body.appendChild(pre);
      }, 8000);
    } catch (e) { out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) });
      var pre = document.createElement('pre'); pre.id='results'; pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out)))); document.body.appendChild(pre); }
  }, 700);
});
</script>`;

const first = html.indexOf('<script');
const harness = html.slice(0, first) + fake + html.slice(first).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'tts-wd.html');
fs.writeFileSync(tmp, harness);
const dom = cp.execFileSync('google-chrome', ['--headless=new','--no-sandbox','--disable-gpu','--virtual-time-budget=30000','--dump-dom','file://'+tmp], { maxBuffer: 64*1024*1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass?'✓':'✗')+' '+r.name+(r.pass?'':' — '+r.extra)); });
console.log('\n' + (rows.length-fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail?1:0);
