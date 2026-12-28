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
  function stepFor(idx){
    var item = LFBANK.speak[idx];
    return lfStepFromQ(item, 'speak');
  }
  function copyStep(){
    return lfStepFromQ({ type:'rephrase', ar:'اسأل عن الساعة.', model:'What time is it?', why:'What time + is' }, 'speak');
  }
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
      setTimeout(function(){ res(panel()); }, 260);
    });
  }
  var cases = [
    { name:'ساكن فين + I live in Giza', idx:8, heard:'I live in Giza', want:'تمام' },
    { name:'ساكن فين + I live in Cairo with my family', idx:8, heard:'I live in Cairo with my family', want:'تمام' },
    { name:'ساكن فين + Giza لوحدها', idx:8, heard:'Giza', want:'قربت' },
    { name:"ساكن فين + I don't live in Giza", idx:8, heard:"I don't live in Giza", want:'قربت' },
    { name:'اسمك وبلدك + I live in Giza (ناقص الاسم)', idx:0, heard:'I live in Giza', want:'قربت' },
    { name:'اسمك وبلدك + My name is Abdelrahman and I live in Giza', idx:0, heard:'My name is Abdelrahman and I live in Giza', want:'تمام' },
    { name:"اسمك وبلدك + I'm Abdelrahman and I'm from Giza (صيغة تانية)", idx:0, heard:"I'm Abdelrahman and I'm from Giza", want:'تمام' },
    { name:'السعر + How much is this?', idx:7, heard:'How much is this?', want:'تمام' },
    { name:'تقليد What time is it? + I would like a ticket', copy:true, heard:'I would like a ticket', want:'قربت' },
    { name:'تقليد What time is it? + نفس الجملة', copy:true, heard:'What time is it', want:'تمام' }
  ];
  (async function(){
    try {
      CloudAuth.isIn = function(){ return true; };
      CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
      for (var i = 0; i < cases.length; i++) {
        var c = cases[i];
        var st = c.copy ? copyStep() : stepFor(c.idx);
        mount(st);
        var r1 = await say(c.heard);
        var dom1 = { next: !!document.querySelector('[data-lfnext]'), say: !!document.querySelector('[data-lfsay]'), sayLabel: (document.querySelector('[data-lfsay]') || {}).textContent || '' };
        var row = { name:c.name, want:c.want, got:r1.verdict, lines:r1.lines, pass:(r1.verdict === c.want), dom: dom1 };
        /* فشل + محاولة تانية مفتوحة = ممنوع «التالي» */
        if (c.want === 'قربت' && dom1.next) row.pass = false;
        /* محاولة تانية: بعد الفشل، الإجابة الصح لازم تعدّي على نفس الخطوة */
        if (c.want === 'قربت' && c.idx === 8) {
          var r2 = await say('I live in Cairo');
          var dom2 = { next: !!document.querySelector('[data-lfnext]') };
          row.retry = { got: r2.verdict, pass: (r2.verdict === 'تمام' && dom2.next), lines: r2.lines };
          if (!row.retry.pass) row.pass = false;
        }
        if (c.want === 'قربت' && row.lines.join(' ').indexOf('جرّب تقول') < 0) row.pass = false;
        out.push(row);
      }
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
