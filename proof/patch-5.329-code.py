#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تعديلات الكود لـ5.329: B3 (مسحة الأرقام)، B5/B6 (بيانات في باتش تاني)، B7 (التوصية)،
B10 (التلميح)، B16 (جلسة الموضوع)، عدّادات شاشة الجلسة، وزرار التعليم جوه الكارت.
كل استبدال بيتأكد إنه اتحصل مرة واحدة بالظبط."""
import re, sys, io

P = 'app.js'
s = io.open(P, encoding='utf-8').read()
edits = []

def rep(old, new, tag):
    global s
    n = s.count(old)
    if n != 1:
        print('!! %s: لقيت %d مرة' % (tag, n))
        sys.exit(1)
    s = s.replace(old, new)
    edits.append(tag)

# ---------- E1: B3 — دالة القاعدة ----------
old = """/* أي رقم لاتيني جاي من الداتا (زي «جزء 2/3») بيتحوّل عربي قبل ما يترسم */
"""
new = """/* ===== B3: أي رقم جوه نص إنجليزي LTR بيبقى لاتيني =====
   المستخدم شاف «It is the ____ of July. (٥)» وقروا الـ٥ صفر. القاعدة: الرقم في سياق
   إنجليزي لاتيني بيتكتب لاتيني، والرقم في سياق عربي بيفضل عربي-هندي. الدالة دي هي المرجع
   الوحيد للقاعدة، والمسحة تحت بتطبّقها على كل شاشة قبل ما تتعرض. */
const AR_DIGIT = /[\\u0660-\\u0669]/;
const AR_LETTER = /[\\u0600-\\u06FF]/;
const LAT_LETTER = /[A-Za-z]/;
const latDigits = (x) => String(x).replace(/[\\u0660-\\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660));
function ltrDigits(x, force) {
  const str = String(x == null ? '' : x);
  if (!AR_DIGIT.test(str)) return str;
  const latin = LAT_LETTER.test(str), arabic = AR_LETTER.test(str);
  if ((latin && !arabic) || (force && !arabic)) return latDigits(str);
  if (!latin) return str;
  /* نص مختلط: الرقم بيتحوّل بس لو هو جوه توكن فيه حروف لاتينية (زي «7:30» في جملة عربية) */
  return str.replace(/[^\\s\\u0600-\\u06FF]+/g, (tok) => (LAT_LETTER.test(tok) ? latDigits(tok) : tok));
}
/* المسحة الكاملة: كل عقدة نص فيها رقم هندي، والقاعدة تحكم إذا كانت جوه سياق إنجليزي */
function fixLtrDigits(root) {
  try {
    if (!root || typeof document === 'undefined') return 0;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let t, n = 0;
    while ((t = w.nextNode())) {
      const v = t.nodeValue;
      if (!v || !AR_DIGIT.test(v)) continue;
      const pe = t.parentElement;
      let ltr = false;
      try {
        ltr = !!(pe && pe.closest && pe.closest('[dir="ltr"],.en,.enw,.prw'));
      } catch (e) {}
      const out = ltrDigits(v, ltr);
      if (out !== v) { t.nodeValue = out; n++; }
    }
    return n;
  } catch (e) { return 0; }
}
"""
rep(old, new, 'E1 ltrDigits')

# ---------- E2: النداء بعد الرسم ----------
rep("""  app.innerHTML = html;
""", """  app.innerHTML = html;
  try { fixLtrDigits(app); } catch (e) {}
""", 'E2 sweep call')

# ---------- E3: B10 — التلميح ----------
rep("""function sayOf(w) { return (w && (w.say || w.en)) || ''; }
""", """function sayOf(w) { return (w && (w.say || w.en)) || ''; }
/* B10: التلميح («2nd» / «21» / «1,000») بيتعرض لوحده جنب الكلمة، مش ملزوق فيها */
function wHint(w) { return (w && w.hint) ? ` <span class="whint" dir="ltr">${w.hint}</span>` : ''; }
""", 'E3 wHint')

# ---------- E4: B7 — محرّك التوصية + nextTarget ----------
old = """function nextTarget() {
  const order = ['word', 'grammar', 'listen', 'read', 'write', 'pron', 'speak'];
  for (let i = 0; i < order.length; i++) {
    const k = order[i];
    const list = skillLessonList(k);
    const next = list.filter((l) => !l.done)[0];
    if (next) return { k: k, id: next.id, title: next.title, skill: (SKMETA[k] || {}).name || k };
  }
  const first = skillLessonList('word')[0];
  return first ? { k: 'word', id: first.id, title: first.title, skill: 'المفردات' } : null;
}
"""
new = """/* ===== B7: التوصية من السبع مهارات على أضعف مهارة — وعمرها ما تقول «مفيش حاجة» =====
   شكوى المستخدم: الرئيسية بتقول «مفيش حاجة مستحقة» وهو لسه عنده مهارات. الحساب هنا من
   أرقامه الحقيقية: تغطية دروس المهارة + دقتها + بقالها قد إيه ما اتشغلتش. */
const SKILL_ORDER = ['word', 'grammar', 'listen', 'read', 'write', 'pron', 'speak'];
function skillAccPct(k) { const st = (S.sk && S.sk[k]) || {}; return st.n ? Math.round(((st.ok || 0) / st.n) * 100) : null; }
function skillNeed(k) {
  let cov = 0;
  try {
    const l = skillLessonList(k);
    const d = l.filter((x) => x.done).length;
    cov = l.length ? Math.round((d / l.length) * 100) : 0;
  } catch (e) {}
  const acc = skillAccPct(k);
  const st = (S.sk && S.sk[k]) || {};
  const last = st.last || 0;
  const days = last ? Math.max(0, Math.floor((Date.now() - last) / 86400000)) : 99;
  const neglect = Math.min(30, days * 3);
  const accGap = acc == null ? 50 : Math.max(0, 100 - acc);
  return { k: k, need: Math.round((100 - cov) * 0.5 + accGap * 0.35 + neglect * 0.15), cov: cov, acc: acc, days: days };
}
function skillWeakest() {
  const all = SKILL_ORDER.map(skillNeed).sort((a, b) => (b.need - a.need) || (SKILL_ORDER.indexOf(a.k) - SKILL_ORDER.indexOf(b.k)));
  const top = all[0];
  if (!top) return null;
  let list = [];
  try { list = skillLessonList(top.k) || []; } catch (e) {}
  const nx = list.filter((l) => !l.done)[0] || list[0] || null;
  const wordsLeft = WORDS.filter((w) => !S.words[w.id]).length;
  return { k: top.k, name: (SKMETA[top.k] || {}).name || top.k, id: nx ? nx.id : '', title: nx ? nx.title : '',
    need: top.need, cov: top.cov, acc: top.acc, days: top.days, wordsLeft: wordsLeft };
}
/* خلصت الكلمات = مفيش كلمة جديدة فاضلة أو دروس المفردات كلها خلصت */
function wordsFinished() {
  try { return WORDS.filter((w) => !S.words[w.id]).length === 0; } catch (e) { return false; }
}
function skillWhy(w) {
  if (!w) return '';
  if (w.k === 'word' && wordsFinished()) return 'خلصت الكلمات، الأفضل دلوقتي جلسة قراءة';
  const bits = [];
  bits.push(w.acc == null ? 'لسه ما اتمرنتش عليها' : 'دقتك فيها ' + fmt(w.acc) + '٪');
  bits.push('شغّلت ' + fmt(w.cov) + '٪ من دروسها');
  if (!w.days || w.days > 6) bits.push(w.days >= 99 ? 'أول مرة تفتحها' : 'بقالك ' + fmt(w.days) + ' يوم بعيد عنها');
  return bits.join(' · ');
}
function nextTarget() {
  const w = skillWeakest();
  if (!w) return null;
  return { k: w.k, id: w.id, title: w.title, skill: w.name, why: skillWhy(w) };
}
"""
rep(old, new, 'E4 skill engine')

# ---------- E5: سطر الجلسة ما يقفش على «مفيش حاجة مستحقة» ----------
old = """  if (todayN >= S.goal) return 'خلصت هدف النهاردة (' + fmt(S.goal) + ' كلمة) وعملت ' + fmt(todayN) + ' إجابة' + (dueN ? ' · فاضل ' + fmt(dueN) + ' مستحقة' : ' · مفيش حاجة مستحقة');
"""
new = """  if (todayN >= S.goal) {
    /* B7: ممنوع «مفيش حاجة» — لازم يقول الخطوة الجاية من السبع مهارات */
    const rec = (typeof skillWeakest === 'function') ? skillWeakest() : null;
    const tail = rec ? (rec.k === 'word' && wordsFinished()
      ? ' · خلصت الكلمات، الأفضل دلوقتي جلسة قراءة'
      : ' · أضعف مهارة عندك ' + rec.name + ' — درس واحد النهاردة') : '';
    return 'خلصت هدف النهاردة (' + fmt(S.goal) + ' كلمة) وعملت ' + fmt(todayN) + ' إجابة' + (dueN ? ' · فاضل ' + fmt(dueN) + ' مستحقة' : '') + tail;
  }
"""
rep(old, new, 'E5 homeSessionLine')

# ---------- E6: كارت التوصية في الرئيسية ----------
old = """/* ---------- home ---------- */
"""
new = """/* كارت التوصية: بيبان دايمًا — حتى لو هدف النهاردة خلص ومفيش كلمات مستحقة (B7) */
function homeRecoCard() {
  let t = null;
  try { t = nextTarget(); } catch (e) { return ''; }
  if (!t) return '';
  const w = skillWeakest();
  const done = (t.k === 'word' && wordsFinished());
  const name = done ? 'جلسة قراءة' : t.title;
  const action = done ? 'data-go="skill/read"' : (t.id !== '' ? `data-sklesson="${t.k}:${t.id}"` : `data-skgo="${t.k}"`);
  return `<div class="card" style="margin-top:12px;padding:14px 15px">
    <div class="between"><b style="font-size:13px">التوصية</b><span class="kbd">أضعف مهارة من السبعة</span></div>
    <div class="row" style="gap:9px;align-items:center;margin-top:8px">
      <span class="lead" style="width:34px;height:34px;border-radius:11px;background:${mdSkillBg(t.k)};color:${mdSkillColor(t.k)};flex:none">${ico((SKMETA[t.k] || {}).ic || 'bolt', 17)}</span>
      <span class="grow" style="min-width:0"><b style="font-size:14px;display:block">${bdi(name)}</b><span class="kbd" style="display:block;line-height:1.7">${bdi(skillWhy(w))}</span></span>
    </div>
    <button class="btn primary full" style="margin-top:11px;padding:13px" ${action}>${ico('play', 16)} ${done ? 'ابدأ جلسة قراءة' : 'افتح الدرس'}</button>
  </div>`;
}
/* ---------- home ---------- */
"""
rep(old, new, 'E6 homeRecoCard')

# ---------- E7: حط الكارت في الرئيسية ----------
old = """    <div class="grid2" style="margin-top:12px">
      <button class="card" data-go="skills" style="padding:14px 16px;text-align:right;font-family:inherit;color:inherit;cursor:pointer;grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%">"""
new = """    ${homeRecoCard()}

    <div class="grid2" style="margin-top:12px">
      <button class="card" data-go="skills" style="padding:14px 16px;text-align:right;font-family:inherit;color:inherit;cursor:pointer;grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%">"""
rep(old, new, 'E7 reco in home')

# ---------- E8: B16 — دالة بناء جلسة الموضوع (محبوسة في الموضوع) ----------
old = """let quiz = null;
let qTimer = null;
"""
new = """/* ===== B16: جلسة الموضوع محبوسة في الموضوع =====
   شكوى المستخدم (صوت): «ببدأ جلسة في موضوع، ولما بخلص كلماته بيخش على موضوع تاني في نفس
   الجلسة». الدالة دي هي المصدر الوحيد لِdeck جلسة الموضوع: بتاخد كلمات الموضوع بس، وبسقف
   الهدف، وما بتملاش من موضوع تاني أبدًا. */
/* B16 topicSessionItems */
function topicSessionItems(name) {
  const all = WORDS.filter((w) => w.t === name);
  const t0 = todayKey();
  const goal = Math.max(1, S.goal || 20);
  const due = all.filter((w) => { const st = S.words[w.id]; return st && (st.reps || 0) > 0 && st.due <= t0; });
  const fresh = all.filter((w) => !S.words[w.id]).slice(0, goal);
  const items = [...due.map((w) => ({ ...w, say: w.en, rev: true })), ...fresh.map((w) => ({ ...w, say: w.en, rev: false }))];
  return { all: all, items: items };
}
/* نهاية topicSessionItems */

let quiz = null;
let qTimer = null;
"""
rep(old, new, 'E8 topicSessionItems')

# ---------- E9: الهاندلر يستخدمها ويسجّل الموضوع ----------
old = """  app.querySelectorAll('[data-session-topic]').forEach((t) => t.addEventListener('click', () => {
    const name = t.dataset.sessionTopic;
    const all = WORDS.filter((w) => w.t === name);
    const t0 = todayKey();
    const due = all.filter((w) => { const st = S.words[w.id]; return st && (st.reps || 0) > 0 && st.due <= t0; });
    const fresh = all.filter((w) => !S.words[w.id]).slice(0, Math.max(1, S.goal));
    const items = [...due.map((w) => ({ ...w, say: w.en, rev: true })), ...fresh.map((w) => ({ ...w, say: w.en, rev: false }))];
    startSession({ mode: 'word', title: (WORDS.find((w) => w.t === name) || {}).ta || name, items, total: all.length });
  }));"""
new = """  app.querySelectorAll('[data-session-topic]').forEach((t) => t.addEventListener('click', () => {
    startTopicSession(t.dataset.sessionTopic);
  }));"""
rep(old, new, 'E9 topic handler')

# ---------- E10: startTopicSession + topic في sess ----------
old = """function startSession(deck) {
  let d = deck;
"""
new = """/* جلسة موضوع: محبوسة في الموضوع من أول كلمة لآخر كلمة (B16) */
function startTopicSession(name) {
  const d = topicSessionItems(name);
  if (!d.items.length) { toast('خلصت كلمات الموضوع ده'); return; }
  startSession({ mode: 'word', title: (WORDS.find((w) => w.t === name) || {}).ta || name, items: d.items, total: d.all.length, topic: name });
}
function startSession(deck) {
  let d = deck;
"""
rep(old, new, 'E10 startTopicSession')

old = """  sess = { mode: d.mode, title: d.title || '', q: items, i: 0, combo: 0, xp: 0, right: 0, wrong: 0, verify: null, start: Date.now(), kind: kind, newN: newN, revN: revN, total: d.total || 0 };"""
new = """  sess = { mode: d.mode, title: d.title || '', topic: d.topic || '', q: items, i: 0, combo: 0, xp: 0, right: 0, wrong: 0, verify: null, start: Date.now(), kind: kind, newN: newN, revN: revN, total: d.total || 0 };"""
rep(old, new, 'E10b sess.topic')

# ---------- E11: «جلسة تانية» تفضل في نفس الموضوع ----------
old = """  const again = $('#againBtn'); if (again) again.addEventListener('click', () => {
    const wasBook = sess && sess.mode === 'book';
    sess = null;
    if (wasBook && bookCount()) startBookSession(); else startSession();
  });"""
new = """  const again = $('#againBtn'); if (again) again.addEventListener('click', () => {
    const wasBook = sess && sess.mode === 'book';
    const topic = sess && sess.topic;
    sess = null;
    if (wasBook && bookCount()) startBookSession();
    else if (topic) startTopicSession(topic);   /* B16: ما يخرجش من الموضوع */
    else startSession();
  });"""
rep(old, new, 'E11 againBtn')

# ---------- E12: شاشة النهاية: «خلصت كلمات الموضوع» + عدّاد الموضوع ----------
old = """    <button class="btn primary full" id="againBtn" style="margin-top:16px">جلسة تانية</button>"""
new = """    ${sess.topic ? (() => {
      const left = WORDS.filter((w) => w.t === sess.topic && !S.words[w.id]).length;
      return `<div class="card" style="margin-top:12px;padding:13px 14px;text-align:right">
        <b style="font-size:13px">${left ? 'فاضل ' + fmt(left) + ' كلمة في الموضوع ده' : 'خلصت كلمات الموضوع'}</b>
        <p class="kbd" style="margin-top:5px;line-height:1.8">${left ? 'نكملهم بكرة — الجلسة محبوسة في موضوع «' + bdi(sess.title || '') + '» ومش بتنقل لموضوع تاني.' : 'مفيش كلمة جديدة فاضلة في «' + bdi(sess.title || '') + '».'}</p>
      </div>`;
    })() : ''}
    <button class="btn primary full" id="againBtn" style="margin-top:16px">${sess.topic ? 'جلسة تانية في نفس الموضوع' : 'جلسة تانية'}</button>"""
rep(old, new, 'E12 summary topic')

# ---------- E13: شاشة الجلسة: عدّاد واحد (شيل السطرين الزيادة) ----------
old = """    ${sess.total && sess.newN && sess.total > sess.newN ? `<p class="kbd" style="text-align:center;margin:-6px 0 8px">جلسة النهاردة: ${fmt(sess.newN)} كلمة جديدة من ${fmt(sess.total)} في الموضوع — الباقي بكرة</p>` : ''}
"""
rep(old, "", 'E13a drop middle counter')

old = """      <p class="kbd" style="text-align:center;margin-top:10px">باقي ${fmt(Math.max(0, sess.q.length - sess.i - 1))} ${sess.kind === 'learn' ? 'كلمة' : 'كارت'} · ${label}</p>
"""
rep(old, "", 'E13b drop bottom counter')

# ---------- E14: زرار التعليم جوه الكارت (مقطوع من الجنبين) ----------
old = """      ${it.teach ? `<div class="wcard" id="card" style="flex:1;display:grid;place-content:center">"""
new = """      ${it.teach ? `<div class="wcard" id="card" style="flex:1 1 auto;min-height:0;display:grid;place-content:center">"""
rep(old, new, 'E14a card shrink')

old = """      ${it.teach ? `<div class="grades" style="grid-template-columns:1fr;margin-top:auto">"""
new = """      ${it.teach ? `<div class="grades" style="grid-template-columns:1fr;margin-top:12px;flex:none">"""
rep(old, new, 'E14b button inside')

# ---------- E15: التلميح في كروت الكلمة ----------
rep("""        <div class="enw en">${it.en}</div>""",
    """        <div class="enw en">${it.en}${wHint(it)}</div>""", 'E15a teach card hint')
rep("""      <div class="enw en" style="font-family:Manrope;font-size:30px;font-weight:800;text-align:center;margin:14px 0 6px">${cur.en}</div>""",
    """      <div class="enw en" style="font-family:Manrope;font-size:30px;font-weight:800;text-align:center;margin:14px 0 6px">${cur.en}${wHint(cur)}</div>""",
    'E15b book card hint')
rep("""        <div class="enw en" style="font-family:Manrope;font-size:30px;font-weight:800;text-align:center;margin:8px 0 10px">${it.en}</div>""",
    """        <div class="enw en" style="font-family:Manrope;font-size:30px;font-weight:800;text-align:center;margin:8px 0 10px">${it.en}${wHint(it)}</div>""",
    'E15c session card hint')

# ---------- E16: الإصدار ----------
rep("const APP_VER = '5.328';", "const APP_VER = '5.329';", 'E16 APP_VER')

io.open(P, 'w', encoding='utf-8').write(s)
print('اتعمل:', len(edits))
for e in edits:
    print('  ', e)
