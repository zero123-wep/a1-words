import pathlib, sys

p = pathlib.Path('app.js')
s = p.read_text(encoding='utf-8')
orig = s

def rep(old, new, label):
    global s
    n = s.count(old)
    if n != 1:
        print('FAIL', label, 'count=', n)
        sys.exit(1)
    s = s.replace(old, new)
    print('ok', label)

# ١) بناء الجلسة: نوع واضح (تعليم/مراجعة/مختلط)، وسقف لكلمات التعليم
rep(
"function startSession(deck) {\n"
"  let d = deck;\n"
"  if (!d) {\n"
"    const due = dueWords();\n"
"    const fresh = newWords(Math.max(6, S.goal - due.length));\n"
"    d = { mode: 'word', title: '', items: [...due, ...fresh].slice(0, Math.max(10, S.goal)) };\n"
"  }\n"
"  if (!d.items.length) { toast('مفيش كلمات جديدة، خلصت كل الكلمات'); return; }\n"
"  /* أول لقاء لأي كلمة ملهاش سجل = كارت تعليم، مش سؤال */\n"
"  const items = (d.mode === 'word' || d.mode === 'book') ? d.items.map((w) => ({ ...w, teach: !S.words[w.id] })) : d.items;\n"
"  sess = { mode: d.mode, title: d.title || '', q: items, i: 0, combo: 0, xp: 0, right: 0, wrong: 0, verify: null, start: Date.now() };",
"function startSession(deck) {\n"
"  let d = deck;\n"
"  if (!d) {\n"
"    const due = dueWords();\n"
"    const fresh = newWords(Math.max(6, S.goal - due.length));\n"
"    d = { mode: 'word', title: '', items: [...due.map((w) => ({ ...w, rev: true })), ...fresh.map((w) => ({ ...w, rev: false }))].slice(0, Math.max(10, S.goal)) };\n"
"  }\n"
"  if (!d.items.length) { toast('مفيش كلمات جديدة، خلصت كل الكلمات'); return; }\n"
"  /* rev = كلمة مستحقة للمراجعة. teach = أول لقاء. الجلسة بتعرف نوعها من الاتنين. */\n"
"  const items = (d.mode === 'word' || d.mode === 'book') ? d.items.map((w) => ({ ...w, teach: !S.words[w.id], rev: !!w.rev })) : d.items;\n"
"  const revN = items.filter((x) => x.rev).length;\n"
"  const newN = items.filter((x) => x.teach).length;\n"
"  const kind = revN && newN ? 'mixed' : (revN ? 'review' : 'learn');\n"
"  sess = { mode: d.mode, title: d.title || '', q: items, i: 0, combo: 0, xp: 0, right: 0, wrong: 0, verify: null, start: Date.now(), kind: kind, newN: newN, revN: revN, total: d.total || 0 };",
'session build')

# ٢) زرار الموضوع: المستحق من الموضوع + جديد بسقف هدف النهاردة
rep(
"    const items = WORDS.filter((w) => w.t === name).map((w) => ({ ...w, say: w.en }));\n"
"    startSession({ mode: 'word', title: (WORDS.find((w) => w.t === name) || {}).ta || name, items });",
"    const all = WORDS.filter((w) => w.t === name);\n"
"    const t0 = todayKey();\n"
"    const due = all.filter((w) => { const st = S.words[w.id]; return st && (st.reps || 0) > 0 && st.due <= t0; });\n"
"    const fresh = all.filter((w) => !S.words[w.id]).slice(0, Math.max(1, S.goal));\n"
"    const items = [...due.map((w) => ({ ...w, say: w.en, rev: true })), ...fresh.map((w) => ({ ...w, say: w.en, rev: false }))];\n"
"    startSession({ mode: 'word', title: (WORDS.find((w) => w.t === name) || {}).ta || name, items, total: all.length });",
'topic session items')

# ٣) لافتة نوع الجلسة + العدّاد من مصدر واحد
rep(
"  const label = it.teach ? 'كلمة جديدة' : sess.mode === 'book' ? 'دفتر الأخطاء' : sess.title || (sess.mode === 'word' ? (st.box < 0 ? 'كلمة جديدة' : 'مراجعة · صندوق ' + fmt(st.box + 1)) : 'مراجعة');",
"  const label = sess.mode === 'book' ? 'دفتر الأخطاء' : sess.kind === 'review' ? 'مراجعة تذكر' : sess.kind === 'mixed' ? 'تعليم + مراجعة' : 'تعليم جديد';",
'session kind label')

rep(
'      <span class="chip">${fmt(sess.i + 1)} من ${fmt(sess.q.length)} كارت</span>\n'
'      <span class="chip ${(sess.mode === \'word\' && st.box < 0) || it.teach ? \'pill-grad\' : \'\'}">${label}</span>',
'      <span class="chip">كارت ${fmt(sess.i + 1)} من ${fmt(sess.q.length)}</span>\n'
'      <span class="chip ${it.teach ? \'pill-grad\' : \'\'}">${it.teach ? \'كلمة جديدة\' : label}</span>',
'session chips')

rep(
'      <p class="kbd" style="text-align:center;margin-top:10px">باقي ${fmt(sess.q.length - sess.i - 1)} كارت في الجلسة</p>',
'      <p class="kbd" style="text-align:center;margin-top:10px">باقي ${fmt(Math.max(0, sess.q.length - sess.i - 1))} كارت · ${label}</p>',
'session counter')

# ٤) سطر السقف: جلسة النهاردة N كلمة جديدة من M
rep(
'    <div style="height:6px;border-radius:999px;background:var(--track);overflow:hidden;margin-bottom:14px">',
'    ${sess.total && sess.newN && sess.total > sess.newN ? `<p class="kbd" style="text-align:center;margin:-6px 0 8px">جلسة النهاردة: ${fmt(sess.newN)} كلمة جديدة من ${fmt(sess.total)} في الموضوع — الباقي بكرة</p>` : \'\'}\n'
'    <div style="height:6px;border-radius:999px;background:var(--track);overflow:hidden;margin-bottom:14px">',
'session cap line')

# ٥) الكلمة الجديدة ما بتتسألش «فاكرها» في نفس الجلسة
rep(
"    sess.q.splice(Math.min(sess.i + 4, sess.q.length), 0, { ...w, teach: false, req: true, retried: !!w.retried });\n"
"    sess.i++;",
"    sess.i++;",
'no requeue after teach')

# ٦) المعنى المخفي والتأكيد في مراجعة التذكر بس
rep(
"        ${it.teach ? `<div class=\"arw\">${it.ar}</div>",
"        ${it.teach ? `<div class=\"kbd\" style=\"margin-bottom:6px;font-weight:800\">اتعلمها الأول</div><div class=\"arw\">${it.ar}</div>",
'teach card hint')

rep(
"` : (isWord && seenUntested(it.id) ? `<button class=\"spk big\" style=\"margin-top:14px\" aria-label=\"اسمع\" data-say=\"${sayOf(it)}\">${ico('vol', 22)}</button>",
"` : (isWord && it.rev && seenUntested(it.id) ? `<button class=\"spk big\" style=\"margin-top:14px\" aria-label=\"اسمع\" data-say=\"${sayOf(it)}\">${ico('vol', 22)}</button>",
'hidden only for review')

rep(
"    if (isWord && g >= 2 && !sess.verify && (seenUntested(w.id) || wstate(w.id).box >= 1 || (sess.mode === 'book' && bookHas(w.id)))) {",
"    if (isWord && g >= 2 && !sess.verify && ((w.rev && seenUntested(w.id)) || wstate(w.id).box >= 1 || (sess.mode === 'book' && bookHas(w.id)))) {",
'verify only for review')

rep(
"    if (isWord && g < 2 && !w.retried) {\n"
"      sess.q.splice(Math.min(sess.i + 3, sess.q.length), 0, { ...w, teach: true, req: true, retried: true });\n"
"    }",
"    if (isWord && g < 2 && w.rev && !w.retried) {\n"
"      sess.q.splice(Math.min(sess.i + 3, sess.q.length), 0, { ...w, teach: true, req: true, retried: true, rev: true });\n"
"    }",
'wrong requeue only review')

# ٧) محرك المراجعة: الكلمة الجديدة تتعلم وما تتسألش في نفس الجلسة
rep(
"      markSeen(w.id);\n"
"      RUN.steps.splice(Math.min(RUN.i + 4, RUN.steps.length), 0, { ...it, teach: false, req: true });\n"
"      RUN.i++; RUN.picked = null; RUN.built = []; RECURL = null;",
"      markSeen(w.id);\n"
"      RUN.i++; RUN.picked = null; RUN.built = []; RECURL = null;",
'run no requeue after teach')

rep(
"        if (!it.retried) { const copy = { ...it, teach: true, req: true, retried: true }; RUN.steps.splice(Math.min(RUN.i + 3, RUN.steps.length), 0, copy); }",
"        if (!it.retried && it.req) { const copy = { ...it, teach: true, req: true, retried: true }; RUN.steps.splice(Math.min(RUN.i + 3, RUN.steps.length), 0, copy); }",
'run wrong requeue only review')

# ٨) ملخص جلسة التعليم: عدد الكلمات اللي اتعلمها، مش «دقة ٠٪»
rep(
"function screenSummary() {\n"
"  const mins = Math.max(1, Math.round((Date.now() - sess.start) / 60000));\n"
"  const total = sess.q.length || 1;\n"
"  const acc = Math.round((sess.right / total) * 100);\n",
"function screenSummary() {\n"
"  const mins = Math.max(1, Math.round((Date.now() - sess.start) / 60000));\n"
"  const total = sess.q.length || 1;\n"
"  const answered = (sess.right || 0) + (sess.wrong || 0);\n"
"  /* جلسة تعليم صافية: مفيش أسئلة، فمفيش دقة — الرقم اللي يهم هو اللي اتعلمه */\n"
"  const taught = (sess.q || []).filter((x) => x.teach).length;\n"
"  const pureLearn = answered === 0 && taught > 0;\n"
"  const acc = answered ? Math.round((sess.right / answered) * 100) : 0;\n",
'summary acc')

rep(
'      <div class="val"><b>${fmt(acc)}٪</b><span>دقة الجلسة</span></div>',
'      <div class="val"><b>${pureLearn ? fmt(taught) : fmt(acc) + \'٪\'}</b><span>${pureLearn ? \'كلمة جديدة\' : \'دقة الجلسة\'}</span></div>',
'summary ring')

rep(
'    <p class="h1" style="margin-top:14px">${acc >= 80 ? \'جلسة نار\' : acc >= 50 ? \'شغل حلو\' : \'بداية كويسة\'}</p>\n'
'    <p class="sub">${fmt(sess.q.length)} كارت في ${fmt(mins)} دقيقة</p>\n'
'    <div class="stats" style="margin-top:16px">\n'
'      <div class="stat"><b style="color:var(--mint)">${fmt(sess.right)}</b><span>فاكرها</span></div>\n'
'      <div class="stat"><b style="color:var(--rose)">${fmt(sess.wrong)}</b><span>مش فاكرها</span></div>\n'
'      <div class="stat"><b style="color:var(--amber)">${fmt(S.streak)}</b><span>ستريك</span></div>\n'
'    </div>',
'    <p class="h1" style="margin-top:14px">${pureLearn ? \'جلسة تعليم خلصت ✓\' : (acc >= 80 ? \'جلسة نار\' : acc >= 50 ? \'شغل حلو\' : \'بداية كويسة\')}</p>\n'
'    <p class="sub">${pureLearn ? fmt(taught) + \' كلمة جديدة اتعلمتها في \' + fmt(mins) + \' دقيقة\' : fmt(answered) + \' سؤال في \' + fmt(mins) + \' دقيقة\'}</p>\n'
'    <div class="stats" style="margin-top:16px">\n'
'      ${pureLearn ? `<div class="stat"><b style="color:var(--violet)">${fmt(taught)}</b><span>كلمة جديدة</span></div><div class="stat"><b style="color:var(--amber)">${fmt(S.streak)}</b><span>ستريك</span></div><div class="stat"><b style="color:var(--mint)">${fmt(dueWords().length)}</b><span>مستحقة بكرة</span></div>` : `<div class="stat"><b style="color:var(--mint)">${fmt(sess.right)}</b><span>فاكرها</span></div><div class="stat"><b style="color:var(--rose)">${fmt(sess.wrong)}</b><span>مش فاكرها</span></div><div class="stat"><b style="color:var(--amber)">${fmt(S.streak)}</b><span>ستريك</span></div>`}\n'
'    </div>',
'summary texts')

p.write_text(s, encoding='utf-8')
print('lines', orig.count('\n'), '->', s.count('\n'))
