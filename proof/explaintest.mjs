/* أربع مسارات لشرح الخطأ: عادي · disagree · right مخالف · فشل شبكة */
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p = await b.newPage();
await p.setBypassServiceWorker(true); await p.setCacheEnabled(false);
await p.setViewport({width:390,height:844,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'networkidle2'});
await new Promise(r=>setTimeout(r,800));
const res = await p.evaluate(async () => {
  const key = 'Omar', opts = ['Ali','Omar','Sara'], q = 'إيه اسم صاحب النص؟', why = 'النص بيقول «My name is Omar».';
  const out = {};
  const run = async (name, stub) => { window.aiCall = stub; S.aiDis = []; const r = await aiExplainWrong(q, opts, 'Ali', key, why); out[name] = {r, logged: (S.aiDis||[]).length}; };
  await run('normal', () => Promise.resolve('{"disagree":false,"why":"الاسم في أول سطر","right":"Omar","rule":"اقرا أول سطر"}'));
  await run('disagree', () => Promise.resolve('{"disagree":true,"why":"","right":"","rule":""}'));
  await run('right-mismatch', () => Promise.resolve('{"disagree":false,"why":"مش الاسم","right":"Omar X","rule":"شوف أول سطر"}'));
  await run('failure', () => Promise.reject(new Error('503')));
  await run('garbage', () => Promise.resolve('مش JSON خالص'));
  /* حارس الشاشة: الرد بيوصل بعد ما انتقل لخطوة تانية → ممنوع render */
  let renders = 0; const realRender = window.render;
  window.render = () => { renders++; };
  RUN = { i: 0, steps: [{}, {}], picked: 1, built: [], done: false };
  let release; window.aiCall = () => new Promise((res) => { release = () => res('{"disagree":false,"why":"سبب","right":"Omar","rule":"قاعدة"}'); });
  aiExplainLines({ q: 'س' + Math.random(), opts, a: 1, why: 'x' }, key);
  RUN.i = 1;                       /* المستخدم كمّل لخطوة تانية */
  release();
  await new Promise((r) => setTimeout(r, 60));
  const guard = { rendersAfterStepChange: renders };
  /* صندوق الكتابة لازم يفتح فاضي في السؤال اللي بعده */
  RUN = { i: 0, steps: [{}, {}], picked: 1, typed: 'I am from Egypt', built: [], done: false };
  nextStep();
  guard.typedAfterNextStep = RUN.typed;
  window.render = realRender;
  return {out, key, why, guard};
});
const o = res.out, okAll =
  o.normal.r.why === 'الاسم في أول سطر' && o.normal.r.rule === 'اقرا أول سطر' &&
  o.disagree.r.why === res.why && o.disagree.r.rule === '' && o.disagree.logged === 1 &&
  o['right-mismatch'].r.why === res.why && o['right-mismatch'].r.rule === '' && o['right-mismatch'].logged === 1 &&
  o.failure.r.why === res.why && o.failure.r.rule === '' &&
  o.garbage.r.why === res.why && res.guard.rendersAfterStepChange === 0 && res.guard.typedAfterNextStep === '';
console.log(JSON.stringify({okAll, ...o}, null, 1));
await b.close();
process.exitCode = okAll ? 0 : 1;
