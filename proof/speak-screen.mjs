#!/usr/bin/env node
/* اختبار على مسار الشاشة نفسه: بنفتح index.html الحقيقي، بنزرع مايك مزيّف،
   بندوس زرار التسجيل، والكود الحقيقي هو اللي بيحكم. بنقرا الحكم من الـDOM.
   التشغيل: node proof/speak-screen.mjs   (محتاج google-chrome) */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

/* المايك المزيّف لازم يتعرّف قبل سطر const SR في السكربت */
const fake = `<script>
(function(){
  window.__heard = '';
  function FakeSR(){ this.lang=''; this.interimResults=false; this.continuous=false; this.maxAlternatives=1; }
  FakeSR.prototype.start = function(){ var self = this; setTimeout(function(){ try { self.onresult({ results: [[{ transcript: window.__heard }]] }); } catch(e) {} }, 30); };
  FakeSR.prototype.abort = function(){};
  FakeSR.prototype.stop = function(){};
  window.SpeechRecognition = FakeSR;
  window.webkitSpeechRecognition = FakeSR;
})();
</script>`;

const driver = `<script>
window.addEventListener('load', function(){
  var out = [];
  function panel(){
    var b = document.querySelector('.fb b');
    var lines = Array.prototype.slice.call(document.querySelectorAll('.fb .fbline')).map(function(x){ return x.textContent; });
    return { verdict: b ? b.textContent.trim() : '', lines: lines };
  }
  function stepFor(idx){ return lfStepFromQ(LFBANK.speak[idx], 'speak'); }
  function copyStep(){ return lfStepFromQ({ type:'rephrase', ar:'اسأل عن الساعة.', model:'What time is it?', why:'What time + is' }, 'speak'); }
  function mount(st){
    LF = { k:'speak', id:'write-1', u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[st], i:0, ok:0, wrong:0, picked:null, typed:'', res:null, spkBest:0 };
    LF.spk = null;
    route = { name:'lflow', k:'speak', id:'write-1' };
    render();
  }
  function say(heard){
    return new Promise(function(res){
      window.__heard = heard;
      var b = document.querySelector('[data-lfsay]');
      if (!b) return res({ verdict: 'NO-BUTTON', lines: [] });
      b.click();
      setTimeout(function(){ res(panel()); }, 300);
    });
  }
  window.aiOnline = function(){ return true; };
  window.tsayJudge = function(){ return Promise.resolve(window.__judge); };

  var cases = [
    { name:'إجابة: الموديل قال جاوب', idx:8, heard:'I live in Giza', judge:{ answers:true }, want:'تمام' },
    { name:'إجابة: الموديل قال لأ والفحص المحلي وافق → صمام اتجاه واحد', idx:0, heard:"I'm Abdelrahman and I'm from Giza", judge:{ answers:false }, want:'تمام' },
    { name:'إجابة: الموديل قال لأ والفحص المحلي كمان لأ', idx:0, heard:'I live in Giza', judge:{ answers:false, hint:'ناقص اسمك' }, want:'قربت' },
    { name:'إجابة: الموديل مش متاح → مفيش حكم', idx:8, heard:'I live in Giza', judge:null, want:'مش قادر أراجع دلوقتي — جرّب تاني بعد شوية' },
    { name:'إجابة: الجملة الإنجليزي مش معروضة', idx:8, heard:'I live in Giza', judge:{ answers:true }, want:'تمام', noModel:true },
    { name:'تقليد: نفس الجملة', copy:true, heard:'What time is it', judge:{ answers:true }, want:'تمام' },
    { name:'تقليد: جملة تانية', copy:true, heard:'I would like a ticket', judge:{ answers:true }, want:'قربت' }
  ];
  (async function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      if (document.querySelector('[data-speakshow],[data-lfshow]')) out.push({ name:'زر الإجابة موجود في الصفحة', pass:false, got:'' });
      for (var i = 0; i < cases.length; i++) {
        var c = cases[i];
        window.__judge = c.judge;
        mount(c.copy ? copyStep() : stepFor(c.idx));
        var r1 = await say(c.heard);
        var next = !!document.querySelector('[data-lfnext]');
        var row = { name:c.name, want:c.want, got:r1.verdict, lines:r1.lines, pass:(r1.verdict === c.want) };
        if (c.noModel) {
          var leaked = !!document.querySelector('.model');
          row.pass = row.pass && !leaked;
          if (leaked) row.got += ' (ظهرت جملة إنجليزي)';
        }
        if (r1.lines.join(' ').indexOf('جرّب تقول') > -1) { row.pass = false; row.got += ' (جرّب تقول)'; }
        if (r1.verdict === 'قربت' && next) { row.pass = false; row.got += ' (التالي مفتوح)'; }
        out.push(row);
      }
      window.__judge = { answers:true };
      mount(stepFor(0));
      await say('I live in Giza');
      var r2 = await say('My name is Abdelrahman and I live in Giza');
      out.push({ name:'محاولة تانية على نفس الخطوة', want:'تمام', got:r2.verdict, pass:(r2.verdict === 'تمام' && !!document.querySelector('[data-lfnext]')) });
    } catch (e) {
      out.push({ name:'EXCEPTION', error: String(e && e.message), pass:false });
    }
    var pre = document.createElement('pre');
    pre.id = 'results';
    pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out))));
    document.body.appendChild(pre);
  })();
});
</script>`;

const firstScript = html.indexOf('<script');
const harness = html.slice(0, firstScript) + fake + html.slice(firstScript).replace('</body>', driver + '</body>');
const tmp = path.join(os.tmpdir(), 'speak-screen.html');
fs.writeFileSync(tmp, harness);

const dom = cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=20000', '--dump-dom', 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 }).toString();
const m = dom.match(/<pre id="results">([^<]*)<\/pre>/);
if (!m) { console.log('NO RESULTS — الصفحة ما وصلتش لآخر السيناريو'); process.exit(2); }
const rows = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
let fail = 0;
rows.forEach((r) => {
  if (r.error) { console.log('✗ EXCEPTION:', r.error); fail++; return; }
  const mark = r.pass ? '✓' : '✗';
  if (!r.pass) fail++;
  console.log(mark + ' ' + r.name + ' → ' + r.got + (r.pass ? '' : ' (المتوقع ' + r.want + ')') + (r.retry ? ' · محاولة تانية: ' + r.retry.got : ''));
});
console.log('\n' + (rows.length - fail) + ' ناجح · ' + fail + ' فاشل');
process.exit(fail ? 1 : 0);
