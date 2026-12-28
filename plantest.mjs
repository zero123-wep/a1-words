import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
/* اختبار خطة الدروس: كل درس لازم يكون موضوع واحد، عنوانه بيسمّي الموضوع، وفيديوه (لو موجود) بنفس الموضوع. */
const PORT = 8124;
let srv = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!process.argv[2]) { srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: process.cwd(), stdio: 'ignore' }); await sleep(1200); }
const BASE = process.argv[2] || ('http://localhost:' + PORT + '/');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await p.goto(BASE + '#/home', { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 2000));
const out = await p.evaluate(() => {
  const bad = [];
  const titles = {};
  let total = 0;
  const U = {};
  UNITS.forEach((u) => { U[u.n] = u; });
  ['read', 'listen', 'write', 'speak'].forEach((k) => {
    titles[k] = [];
    (SKILL_PLAN[k] || []).forEach((l) => {
      total++;
      titles[k].push(l.id + ' | ' + l.title + ' | units ' + l.units.join(',') + ' | topics ' + (l.topics || []).join('+'));
      /* (أ) كل وحدات الدرس من نفس موضوع الدرس */
      const unitTopics = l.units.map((n) => unitTopic(U[n]));
      unitTopics.forEach((t, i) => { if ((l.topics || []).indexOf(t) < 0) bad.push(l.id + ': وحدة ' + l.units[i] + ' موضوعها ' + t + ' مش في ' + (l.topics || []).join('+')); });
      const distinct = Array.from(new Set(unitTopics));
      if (distinct.length > 1 && distinct.length > (l.topics || []).length) bad.push(l.id + ': مواضيع أكتر من اللي في العنوان');
      /* (ب) العنوان بيسمّي كل موضوع */
      (l.topics || []).forEach((t) => {
        const n = topicAr(t);
        const covered = l.title.indexOf(n) > -1 || (l.topics || []).some((o) => { const m = topicAr(o); return m.length > n.length && m.indexOf(n) > -1 && l.title.indexOf(m) > -1; });
        if (!covered) bad.push(l.id + ': العنوان «' + l.title + '» مش بيسمّي ' + n);
      });
      if (l.title.indexOf(l.topicAr) < 0) bad.push(l.id + ': العنوان مش فيه اسم الموضوع الكامل');
      /* (ج) فيديو الشرح بنفس موضوع الدرس */
      const v = videoForLesson(k, l.id);
      if (v && v.topic && (l.topics || []).indexOf(v.topic) < 0) bad.push(l.id + ': الفيديو موضوعه ' + v.topic);
      /* (د) شرح الكلمات: الوحدة اللي الفيديو جاي منها لازم تكون من نفس موضوع الدرس */
      const vv = vocabVideoForLesson(k, l.id);
      if (!vv) bad.push(l.id + ': مفيش شرح كلمات');
      else {
        const tu = unitTopic(U[vv.unit]);
        if ((l.topics || []).indexOf(tu) < 0) bad.push(l.id + ': شرح الكلمات من وحدة ' + vv.unit + ' موضوعها ' + tu);
        if (!vv.videoId || !/^[A-Za-z0-9_-]{6,}$/.test(vv.videoId)) bad.push(l.id + ': videoId مش صالح');
      }
      /* (هـ) شرح القاعدة لو موجود: نفس الموضوع */
      const gv = grammarVideoForLesson(k, l.id);
      if (gv) {
        const tu = unitTopic(U[gv.unit]);
        if ((l.topics || []).indexOf(tu) < 0) bad.push(l.id + ': شرح القاعدة من وحدة ' + gv.unit + ' موضوعها ' + tu);
      }
      /* (و) كليب الاستماع ما ينفعش يبقى شرح الدرس */
      const lc = listenClipForLesson(k, l.id);
      if (lc && vv && lc.videoId === vv.videoId) bad.push(l.id + ': الاستماع هو نفسه شرح الكلمات');
    });
  });
  /* صفر عنوان مكرر */
  ['read', 'listen', 'write', 'speak'].forEach((k) => {
    const seen = {};
    (SKILL_PLAN[k] || []).forEach((l) => { if (seen[l.title]) bad.push(k + ': عنوان مكرر «' + l.title + '»'); seen[l.title] = 1; });
  });
  let withVocab = 0, withGrammar = 0;
  ['read', 'listen', 'write', 'speak'].forEach((k) => (SKILL_PLAN[k] || []).forEach((l) => {
    if (vocabVideoForLesson(k, l.id)) withVocab++;
    if (grammarVideoForLesson(k, l.id)) withGrammar++;
  }));
  return { total, bad, titles, withVocab, withGrammar };
});
console.log(JSON.stringify(out));
if (out.bad.length) { console.error('BAD (' + out.bad.length + ') ' + out.bad.slice(0, 6).join(' | ')); await b.close(); if (srv) srv.kill(); process.exit(1); }
console.log('PLAN OK — ' + out.total + ' درس · شرح كلمات ' + out.withVocab + '/' + out.total + ' · شرح قاعدة ' + out.withGrammar + '/' + out.total + ' · ٠ مخالف');
await b.close();
if (srv) srv.kill();
