#!/usr/bin/env node
/* سلسلة المزوّدين + مفيش استسلام: بنزوّد fetch مزيّف في المتصفح ونشوف مين اتنادى وبأي ترتيب،
   وبعدين نخلي كلهم يرفضوا ونتأكد إن الشاشة بتحكم محلي ومبتوقفش.
   التشغيل: node proof/chain.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function check(name, cond, extra) { out.push({ name: name, pass: !!cond, extra: extra || '' }); }
  function dump(){
    var pre = document.createElement('pre'); pre.id = 'results';
    pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out))));
    document.body.appendChild(pre);
  }
  function resp(status, obj){
    return Promise.resolve({ ok: status >= 200 && status < 300, status: status,
      text: function(){ return Promise.resolve(JSON.stringify(obj || {})); },
      json: function(){ return Promise.resolve(obj || {}); } });
  }
  setTimeout(async function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.session = function(){ return { access_token: 'tok' }; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      S.aiLog = [];

      /* ١) ترتيب السلسلة */
      var eps = aiEps().map(function(e){ return e.name; });
      check('السلسلة فيها المنسّق وكل المزوّدين', eps[0] === 'coach' && eps.length >= 5, eps.join('>'));

      /* ٢) كلهم بيرفضوا بالدور والآخر بيرد → الرد يرجع، والرفض يتسجل */
      var hits = [];
      window.fetch = function(url){
        var u = String(url);
        hits.push(u.split('/functions/v1/')[1] || u);
        if (u.indexOf('provider-groq') > -1) return resp(200, { content: 'GROQ-OK' });
        if (u.indexOf('rest/v1') > -1) return resp(200, []);
        return resp(401, { error: 'unauthorized' });
      };
      var got = null, err = null;
      try { got = await aiCall([{ role:'user', content:'hi' }], { timeout: 3000 }); } catch (e) { err = e; }
      check('سلسلة: آخر مزوّد رد والرد وصل', got === 'GROQ-OK', String(got || err && err.message));
      check('سلسلة: اتنادى أكتر من مزوّد', hits.length > 2, hits.join('>'));
      check('سلسلة: الرفض اتسجل باسم المزوّد', (S.aiLog || []).length > 0 && /provider-/.test(S.aiLog[0].n), JSON.stringify((S.aiLog || []).slice(0, 2)));

      /* ٣) كلهم بيرفضوا → شاشة الكتابة بتحكم محلي ومبتقولش «مش قادر» */
      S.aiLog = [];
      window.fetch = function(){ return resp(401, { error: 'unauthorized' }); };
      var st = { t:'write', open:true, judge:'open', ar:'اكتب جملة عن نفسك', model:'', minWords:0, keys:[], why:'' };
      LF = { k:'write', id:'write-1', u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[st], i:0, ok:0, wrong:0, picked:null, typed:'', res:null, spkBest:0 };
      route = { name:'lflow', k:'write', id:'write-1' };
      render();
      var inp = document.getElementById('lfIn');
      LF.typed = 'I live in Giza with my family';
      if (inp) { inp.value = LF.typed; inp.dispatchEvent(new Event('input', { bubbles: true })); }
      var btn = document.querySelector('[data-lfcheck]');
      if (btn) btn.click();
      await new Promise(function(r){ setTimeout(r, 9000); });
      var scr = document.querySelector('.screen') || document.body;
      var body = scr.textContent;
      check('كتابة: الشاشة حكمت محلي', /تمام|قربت/.test(body), body.replace(/\s+/g,' ').slice(0, 90));
      check('كتابة: مفيش «مش قادر أراجع» على الشاشة', body.indexOf('مش قادر أراجع') < 0, body.replace(/\s+/g,' ').slice(0, 90));
      var nx = document.querySelectorAll('[data-lfnext]').length;
      check('كتابة: حكم صدر وزرار التالي مش مكرر', LF.res !== null && nx <= 1, 'res=' + JSON.stringify(LF.res) + ' next=' + nx);

      var n = 0;
      window.fetch = function(url){
        n++;
        if (n === 4) return resp(200, { content: 'OK' });
        if (String(url).indexOf('rest/v1') > -1) return resp(200, []);
        return resp(401, { error: 'unauthorized' });
      };
      LF = { k:'write', id:'write-1', u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[{ t:'write', open:true, judge:'open', ar:'اكتب جملة عن نفسك', model:'', minWords:0, keys:[], why:'' }], i:0, ok:0, wrong:0, picked:null, typed:'', res:null, spkBest:0 };
      LF.typed = 'I has two brothers';
      route = { name:'lflow', k:'write', id:'write-1' };
      render();
      var in2 = document.getElementById('lfIn'); if (in2) { in2.value = LF.typed; }
      var b2 = document.querySelector('[data-lfcheck]'); if (b2) b2.click();
      await new Promise(function(r){ setTimeout(r, 9000); });
      check('سلسلة: الرابع رد → الحكم من الموديل', LF.res === true, 'res=' + JSON.stringify(LF.res));
      check('سلسلة: اتنادى أكتر من مزوّد قبل ما يرد', n >= 4, 'n=' + n);

      var n2 = 0;
      window.fetch = function(url){
        if (String(url).indexOf('rest/v1') > -1) return resp(200, []);
        n2++;
        if (n2 === 1) return resp(401, { error: 'unauthorized' });
        return resp(200, { content: 'OK' });
      };
      LF = { k:'write', id:'write-1', u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[{ t:'write', open:true, judge:'open', ar:'اكتب جملة', model:'', minWords:0, keys:[], why:'' }], i:0, ok:0, wrong:0, picked:null, typed:'', res:null, spkBest:0 };
      LF.typed = 'I live in Giza';
      route = { name:'lflow', k:'write', id:'write-1' };
      render();
      var in3 = document.getElementById('lfIn'); if (in3) in3.value = LF.typed;
      var b3 = document.querySelector('[data-lfcheck]'); if (b3) b3.click();
      await new Promise(function(r){ setTimeout(r, 9000); });
      check('٤٠١ داخلي مرة → إعادة محاولة ونجاح', LF.res === true && n2 >= 2, 'res=' + JSON.stringify(LF.res) + ' n=' + n2);
      check('السبب اتسجل باسمه', (S.aiLog || []).some(function(x){ return x.k === 'inner-unauthorized'; }), JSON.stringify((S.aiLog||[]).slice(0,2)));

      S.aiLog = [];
      var n3 = 0;
      window.fetch = function(url){
        if (String(url).indexOf('rest/v1') > -1) return resp(200, []);
        n3++;
        if (n3 === 1) return resp(401, { code: 'UNAUTHORIZED_LEGACY_JWT', message: 'Invalid JWT' });
        return resp(200, { content: 'OK' });
      };
      var g2 = null; try { g2 = await aiCall([{ role:'user', content:'hi' }], { timeout: 3000 }); } catch (e) { g2 = 'ERR'; }
      check('JWT قديم → تجديد وإعادة محاولة', g2 === 'OK', String(g2));
      check('سبب legacy-jwt اتسجل', (S.aiLog || []).some(function(x){ return x.k === 'legacy-jwt'; }), JSON.stringify((S.aiLog||[]).slice(0,2)));

      /* ٤) شاشة الكلام: كل المزوّدين رفضوا → الحكم محلي، مش «مش قادر» */
      window.aiOnline = function(){ return true; };
      window.tsayJudge = function(){ return Promise.resolve(null); };
      var st2 = lfStepFromQ(LFBANK.speak[8], 'speak');
      LF = { k:'speak', id:'write-1', u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[st2], i:0, ok:0, wrong:0, picked:null, typed:'', res:null, spkBest:0 };
      LF.spk = null;
      route = { name:'lflow', k:'speak', id:'write-1' };
      render();
      window.__heard = 'I live in Giza';
      var sb = document.querySelector('[data-lfsay]');
      if (sb) sb.click();
      await new Promise(function(r){ setTimeout(r, 2500); });
      var pan = document.querySelector('.fb');
      var txt = pan ? pan.textContent.replace(/\\s+/g, ' ') : '';
      check('كلام: مفيش موديل → حكم محلي', /تمام|قربت/.test(txt), txt.slice(0, 90));
      check('كلام: مفيش «مش قادر أراجع»', txt.indexOf('مش قادر أراجع') < 0, '');
    } catch (e) {
      out.push({ name:'EXCEPTION', pass:false, extra:String(e && e.message) });
    }
    dump();
  }, 700);
});
</script>`;

const fakeMic = `<script>
(function(){
  window.__heard = '';
  function FakeSR(){}
  FakeSR.prototype.start = function(){ var self=this; setTimeout(function(){ try { self.onresult({ results: [[{ transcript: window.__heard }]] }); } catch(e) {} }, 40); };
  FakeSR.prototype.abort = function(){}; FakeSR.prototype.stop = function(){};
  window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  var T = { speak: function(){}, cancel: function(){}, getVoices: function(){ return []; } };
  var U = function(t){ this.text=t; this.lang=''; };
  try { Object.defineProperty(window,'speechSynthesis',{value:T,configurable:true,writable:true}); } catch(e){ window.speechSynthesis=T; }
  try { Object.defineProperty(window,'SpeechSynthesisUtterance',{value:U,configurable:true,writable:true}); } catch(e){ window.SpeechSynthesisUtterance=U; }
})();
</script>`;

const first = html.indexOf('<script');
const harness = html.slice(0, first) + fakeMic + html.slice(first).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'chain.html');
fs.writeFileSync(tmp, harness);
const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=90000', '--dump-dom', 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => { if (!r.pass) fail++; console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.pass ? '' : ' — ' + r.extra)); });
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
