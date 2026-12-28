#!/usr/bin/env node
/* لقطات من المسار الحقيقي: بنشغّل نفس الهارنس بتاع التستات وبنصوّر الشاشة.
   التشغيل: node proof/shots.mjs */
import fs from 'fs';
import os from 'os';
import path from 'path';
import cp from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const OUT = '/downloads/b17';
fs.mkdirSync(OUT, { recursive: true });

const fakeMic = `<script>
(function(){
  window.__heard = '';
  window.__order = [];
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

function shoot(name, driver, waitMs) {
  const first = html.indexOf('<script');
  const harness = html.slice(0, first) + fakeMic + html.slice(first).replace('</body>', `<script>${driver}</script></body>`);
  const tmp = path.join(os.tmpdir(), 'shot-' + name + '.html');
  fs.writeFileSync(tmp, harness);
  const png = path.join(OUT, name + '.png');
  cp.execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--force-device-scale-factor=2', '--window-size=420,900',
    '--virtual-time-budget=' + waitMs, '--screenshot=' + png, 'file://' + tmp], { maxBuffer: 64 * 1024 * 1024 });
  console.log(png, fs.statSync(png).size + ' bytes');
}

/* ١) شاشة النطق بعد تسجيل ناجح */
shoot('pron-ok', `
window.addEventListener('load', function(){
  setTimeout(function(){
    CloudAuth.isIn = function(){ return true; };
    CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
    S.sound = true;
    window.__heard = 'I have two brothers and one sister';
    SRES = null;
    RUN = { kind:'drill', sk:'speak', lvl:1, u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[{ kind:'speak', sec:'speak', model:'I have two brothers and one sister', q:'سجّل الجملة دي وقارنها بالأصل', tip:'' }], i:0, ok:0, wrong:0, done:false };
    route = { name:'drill', k:'speak', lvl:1 };
    render();
    var b = document.querySelector('[data-scheck]');
    if (b) b.click();
  }, 400);
});`, 9000);

/* ٢) شاشة النطق لما الإذن مرفوض */
shoot('pron-denied', `
window.addEventListener('load', function(){
  setTimeout(function(){
    CloudAuth.isIn = function(){ return true; };
    CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
    window.__heard = '';
    SRES = null;
    var FakeSR = window.SpeechRecognition;
    FakeSR.prototype.start = function(){ var self=this; setTimeout(function(){ try { self.onerror({ error:'not-allowed' }); } catch(e) {} }, 40); };
    window.micPermState = function(){ return Promise.resolve('denied'); };
    RUN = { kind:'drill', sk:'speak', lvl:1, u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[{ kind:'speak', sec:'speak', model:'I have two brothers and one sister', q:'سجّل الجملة دي وقارنها بالأصل', tip:'' }], i:0, ok:0, wrong:0, done:false };
    route = { name:'drill', k:'speak', lvl:1 };
    render();
    var b = document.querySelector('[data-scheck]');
    if (b) b.click();
  }, 400);
});`, 9000);

/* ٣) شاشة الكلام: نوع «إجابة» + حكم الموديل «تمام» + مفيش جملة إنجليزي */
shoot('say-answer', `
window.addEventListener('load', function(){
  setTimeout(function(){
    CloudAuth.isIn = function(){ return true; };
    CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
    window.aiOnline = function(){ return true; };
    window.tsayJudge = function(){ return Promise.resolve({ answers: true }); };
    window.__heard = 'I live in Giza with my family';
    var st = lfStepFromQ(LFBANK.speak[8], 'speak');
    LF = { k:'speak', id:'write-1', u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[st], i:0, ok:0, wrong:0, picked:null, typed:'', res:null, spkBest:0 };
    LF.spk = null;
    route = { name:'lflow', k:'speak', id:'write-1' };
    render();
    var b = document.querySelector('[data-lfsay]');
    if (b) b.click();
  }, 400);
});`, 9000);

/* ٤) شاشة الكلام: الموديل قال لأ → «قربت» + اللي ناقص، من غير «جرّب تقول» */
shoot('say-wrong', `
window.addEventListener('load', function(){
  setTimeout(function(){
    CloudAuth.isIn = function(){ return true; };
    CloudAuth.user = function(){ return { mail:'s@e.com', name:'طالب' }; };
    window.aiOnline = function(){ return true; };
    window.tsayJudge = function(){ return Promise.resolve({ answers: false, hint: 'ناقص إنك تقول اسمك قبل البلد.' }); };
    window.__heard = 'I live in Giza';
    var st = lfStepFromQ(LFBANK.speak[0], 'speak');
    LF = { k:'speak', id:'write-1', u:{ n:1, ar:'الوحدة ١', en:'Unit 1' }, steps:[st], i:0, ok:0, wrong:0, picked:null, typed:'', res:null, spkBest:0 };
    LF.spk = null;
    route = { name:'lflow', k:'speak', id:'write-1' };
    render();
    var b = document.querySelector('[data-lfsay]');
    if (b) b.click();
  }, 400);
});`, 9000);
