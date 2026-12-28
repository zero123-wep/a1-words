/* اختبار مسار حقيقي: يفتح التطبيق في متصفح، يظبط TALK، ينادي talkSend، ويتأكد إن aiCall اتنادى.
   أي ReferenceError في المسار = فشل. */
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const PORT = 8123;
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: process.cwd(), stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(1200);
let code = 0;
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const p = await b.newPage();
  await p.setBypassServiceWorker(true);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
  await p.goto('http://localhost:' + PORT + '/index.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => {
    localStorage.setItem('a1_words_v1', JSON.stringify({ words: {}, mistakes: {}, lessons: {}, lp: {}, sk: {}, units: {}, xp: 1, streak: 1, lastDay: '2026-12-28', days: {}, resetAt: 0, plan: { days: 30, min: 10 }, goal: 20 }));
    localStorage.setItem('a1_session', JSON.stringify({ access_token: 'f', expires_at: Date.now() + 86400000, user: { id: 'u1', email: 't@e.com' } }));
    localStorage.setItem('a1_welc_u1', '1');
  });
  await p.goto('http://localhost:' + PORT + '/index.html?cb=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await sleep(800);
  const r = await p.evaluate(async () => {
    let called = 0, sys = '';
    window.aiCall = (m) => { called++; sys = (m && m[0] && m[0].content) || ''; return Promise.resolve('Hi! Where are you going?'); };
    TALK = { t: { ar: 'المواصلات', en: 'Transport', words: 'transport' }, msgs: [], busy: false, typed: 'Hi', from: 'home' };
    const before = typeof talkSys === 'function';
    talkSend();
    await new Promise((r) => setTimeout(r, 300));
    return { before, called, sysLen: sys.length, sysHasTopic: sys.indexOf('Transport') > -1, msgs: TALK.msgs.length, err: TALK.err || null };
  });
  const bad = [];
  if (!r.before) bad.push('talkSys مش موجودة');
  if (r.called !== 1) bad.push('aiCall اتنادى ' + r.called + ' مرة بدل ١');
  if (!r.sysHasTopic) bad.push('الموضوع مش في الـprompt');
  if (r.msgs < 2) bad.push('مفيش رد اتضاف (' + r.msgs + ')');
  if (errs.length) bad.push('pageerror: ' + errs.join(' | '));
  if (bad.length) { console.log('SMOKE FAIL: ' + bad.join(' · ')); code = 1; }
  else console.log('SMOKE OK — talkSend نادى aiCall مرة واحدة، prompt ' + r.sysLen + ' حرف، فيه الموضوع');
} catch (e) {
  console.log('SMOKE FAIL: ' + e.message.slice(0, 160)); code = 1;
} finally {
  await b.close(); srv.kill();
}
process.exit(code);
