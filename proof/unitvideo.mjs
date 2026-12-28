/* اختبار: كل كارت فيديو في أي درس لازم يخص وحدة من وحدات الدرس، وكارت الوحدة العربي لازم يكون نفس الفيديو اللي في جدول الوحدات بالحرف */
import fs from 'fs';
import puppeteer from 'puppeteer-core';
const csv = fs.readFileSync('/downloads/a1-units-video-cards-1ad8f711.csv','utf8').trim().split(/\r?\n/).slice(1)
  .map(l => { const c = l.split('","').map(x => x.replace(/^"|"$/g,'')); return {u:c[0], id:c[2]}; });
const expect = {}; csv.forEach(r => { expect[r.u] = r.id; });
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
const p = await b.newPage();
await p.setBypassServiceWorker(true); await p.setCacheEnabled(false);
await p.setViewport({width:390,height:844,deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'networkidle2'});
await new Promise(r=>setTimeout(r,900));
const res = await p.evaluate((expect) => {
  const bad = []; let cards = 0, table = 0;
  for (const u of Object.keys(expect)) {
    table++;
    if (!UAR[u] || UAR[u].videoId !== expect[u]) bad.push({where:'UAR['+u+']', got: UAR[u] && UAR[u].videoId, want: expect[u]});
    if (UAR[u] && String(UAR[u].title||'').indexOf('شرح عربي:') !== 0) bad.push({where:'title['+u+']', got: UAR[u].title});
  }
  for (const k of ['read','listen','write','speak']) {
    for (const L of SKILL_PLAN[k]) {
      const own = (L.units || []).map(Number); const low = Math.min.apply(null, own);
      const check = (label, x) => { if (!x) return; cards++;
        if (x.unit != null && own.indexOf(Number(x.unit)) < 0) bad.push({k, id:L.id, label, unit:x.unit, own});
        if (label === 'vocab' && x.unit != null && Number(x.unit) !== low) bad.push({k, id:L.id, label:'vocab-not-lowest', unit:x.unit, low});
        if (label === 'vocab' && expect[String(x.unit)] && x.videoId !== expect[String(x.unit)]) bad.push({k, id:L.id, label:'vocab-id', got:x.videoId, want:expect[String(x.unit)]});
      };
      check('skill', (function(){try{return videoForLesson(k,L.id)}catch(e){return null}})());
      check('vocab', (function(){try{return vocabVideoForLesson(k,L.id)}catch(e){return null}})());
      check('grammar', (function(){try{return grammarVideoForLesson(k,L.id)}catch(e){return null}})());
      check('listen', (function(){try{return listenClipForLesson(k,L.id)}catch(e){return null}})());
    }
  }
  return {tableRows: table, cardsChecked: cards, failures: bad.length, sample: bad.slice(0,6)};
}, expect);
console.log(JSON.stringify(res,null,1));
await b.close();
process.exitCode = res.failures ? 1 : 0;
