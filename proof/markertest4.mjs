/* السيناريو اللي بيكسر العلامة: علّم الدرس → امنع save → رجّع نسخة أقدم → لازم العلامة تفضل مقفولة */
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p = await b.newPage();
await p.setBypassServiceWorker(true); await p.setCacheEnabled(false);
await p.setViewport({width:390,height:844,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'networkidle2'});
await new Promise(r=>setTimeout(r,800));
const out = await p.evaluate(() => {
  const before = { seen: lessonSeen('read','read-1'), isNew: lessonIsNew('read','read-1') };
  const snapshot = localStorage.getItem(KEY);            /* نسخة أقدم من غير العلامة */
  window.save = () => false;                             /* الحفظ مقفول زي ما بيحصل قبل الإقلاع */
  markSeen('read','read-1');
  const afterMark = lessonSeen('read','read-1');
  localStorage.setItem(KEY, snapshot);                    /* استرجاع النسخة القديمة فوق دماغنا */
  S = mergeSeenLs(load()); render();
  return { before, afterMark, afterRestore: { seen: lessonSeen('read','read-1'), isNew: lessonIsNew('read','read-1') } };
});
const ok = out.afterMark === true && out.afterRestore.seen === true && out.afterRestore.isNew === false;
console.log(JSON.stringify({ok, ...out}, null, 1));
await b.close();
process.exitCode = ok ? 0 : 1;
