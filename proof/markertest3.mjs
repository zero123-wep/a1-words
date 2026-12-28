/* السباق الحقيقي: localStorage فاضي وIDB فيه نسخة → hydrate بيرجّع S من جديد بعد ما المستخدم علّم الدرس */
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});
let pass=0, fail=0; const fails=[];
for (let i=1;i<=6;i++){
  const p = await b.newPage();
  await p.setBypassServiceWorker(true);
  const cdp = await p.target().createCDPSession();
  await cdp.send('Network.enable'); await cdp.send('Network.clearBrowserCache');
  await cdp.send('Storage.clearDataForOrigin',{origin:'http://127.0.0.1:8099',storageTypes:'all'});
  await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,700));            /* نخلي الحفظ + مرآة IDB تكتب */
  await cdp.send('Storage.clearDataForOrigin',{origin:'http://127.0.0.1:8099',storageTypes:'local_storage'});
  await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{ try { markSeen('read','read-1'); } catch(e){} });
  await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'networkidle2'});
  await new Promise(r=>setTimeout(r,700));
  const a = await p.evaluate(()=>{ try { return {seen:lessonSeen('read','read-1'), isNew:lessonIsNew('read','read-1')}; } catch(e){ return {err:String(e)}; } });
  if (a.seen===true && a.isNew===false) pass++; else { fail++; fails.push({i,a}); }
  await p.close();
}
console.log(JSON.stringify({pass,fail,fails},null,1));
await b.close();
