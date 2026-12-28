import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
const PORT = 8126;
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: process.cwd(), stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(1200);
const s0 = { access_token: 'f', expires_at: Date.now() + 3500000, user: { id: 'x', email: 'q@e.com', user_metadata: { full_name: 'عبدالرحمن' } } };
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await p.evaluateOnNewDocument((s) => { try { localStorage.setItem('a1_session', JSON.stringify(s)); } catch (e) {} }, s0);
await p.goto('http://localhost:' + PORT + '/index.html', { waitUntil: 'networkidle2' });
await sleep(1800);

/* ٨ لفات: الموديل بيرجّع نفس السؤال كل مرة (أسوأ حالة) — العميل لازم يمنع التكرار */
const out = await p.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  talkStart({ id: 't1', ar: 'السفر', en: 'travel', words: 'travel' });
  await wait(200);
  window.__asks = [];
  window.__prompts = [];
  let n = 0;
  /* ستَب: كل رد فيه نفس السؤال بالحرف */
  window.aiCall = async (msgs) => {
    n++;
    window.__prompts.push(msgs.map((m) => m.role + ':' + String(m.content).slice(0, 40)));
    return JSON.stringify({ say: 'You go to school by bus.', note: 'جملتك سليمة', ask: 'What do you do in the morning?' });
  };
  window.aiQueue = (fn) => Promise.resolve().then(fn);
  const inputs = ['i go to school by bus', 'i eat bread', 'i like tea', 'my father is a doctor', 'i go to cairo', 'i have two brothers', 'i play football', 'i read a book'];
  for (const txt of inputs) {
    const el = document.getElementById('talkIn');
    if (el) el.value = txt;
    TALK.typed = txt;
    TALK.busy = false;
    talkSend();
    await wait(220);
  }
  await wait(300);
  const asks = TALK.msgs.filter((m) => m.role === 'assistant').map((m) => m.ask).filter(Boolean);
  const uniq = Array.from(new Set(asks.map((x) => x.toLowerCase().trim())));
  return { turns: n, asks, uniqueAsks: uniq.length, dupes: asks.length - uniq.length, lastPromptHasAsked: window.__prompts.slice(-1)[0].some((x) => /ASKED ALREADY|never repeat/i.test(x)), histHasAsk: window.__prompts.slice(-1)[0].some((x) => /What do you do in the morning/i.test(x)) };
});

/* السكوت: التنبيه مرة واحدة بس في الجلسة */
const sil = await p.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  window.srListen = (x, cb) => { setTimeout(() => cb({ state: 'listening' }), 10); };
  window.callSay = () => {};
  TALK.call = true; TALK.st = 'listen'; TALK.silDone = false; TALK.enc = '';
  callListen();
  await wait(16000);
  const first = TALK.enc;
  const afterFirst = TALK.silDone;
  callListen();                      /* لفة تانية: المفروض مايتسلحش تاني */
  await wait(16000);
  const second = TALK.enc;
  return { firstNudge: first, silDoneAfterFirst: afterFirst, secondNudgeSame: second === first, secondEmpty: !second };
});

/* الصدى: اللي اتسمع = كلامنا نفسه → مفيش رسالة مستخدم جديدة */
const echo = await p.evaluate(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, 20));
  window.srListen = (x, cb) => { setTimeout(() => cb({ state: 'done', heard: 'Let us continue from where we stopped' }), 10); };
  TALK.call = true; TALK.st = 'listen';
  TALK.msgs.push({ role: 'assistant', say: "Let's continue from where we stopped.", note: '', ask: '', content: "Let's continue from where we stopped." });
  const before = TALK.msgs.length;
  callListen();
  await wait(200);
  return { added: TALK.msgs.length - before, enc: TALK.enc };
});

const ok = out.dupes === 0 && out.asks.length >= 7 && !!sil.firstNudge && sil.silDoneAfterFirst && sil.secondEmpty && echo.added === 0;
console.log(JSON.stringify({ out, sil, echo, verdict: ok ? 'TALK OK' : 'TALK FAIL' }, null, 1));
await b.close();
srv.kill();
process.exit(ok ? 0 : 1);
