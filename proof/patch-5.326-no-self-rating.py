# -*- coding: utf-8 -*-
"""5.326 — إلغاء التقييم الذاتي بالكامل: الجدول بيتحرك من نتيجة السؤال الحقيقي بس."""
import io, sys

P = 'app.js'
s = io.open(P, encoding='utf-8').read()
orig = s
log = []


def sub(old, new, name):
    global s
    n = s.count(old)
    assert n == 1, 'FAIL %s: %d matches' % (name, n)
    s = s.replace(old, new)
    log.append('ok ' + name)


def cut(start, end, new, name):
    """replace from start marker through (not including) end marker"""
    global s
    i = s.find(start)
    assert i >= 0, 'FAIL %s: start not found' % name
    assert s.find(start, i + 1) < 0, 'FAIL %s: start not unique' % name
    j = s.find(end, i)
    assert j > i, 'FAIL %s: end not found' % name
    s = s[:i] + new + s[j:]
    log.append('ok ' + name)


# ── ١) التعليم مش بيقدّم الجدول: «شوهد» بس، والتاريخ من نتيجة السؤال
sub("""  if (kind === 'seen') {
    const nb = m.box < 0 ? 0 : Math.min(SEEN_BOX_CAP, m.box + 1);
    return { ...m, seen: m.seen + 1, conf: m.conf + 1, box: nb, reps: m.reps + 1, due: addDays(t, INTERVALS[nb]), last: t, rev: Date.now(), dirty: 1 };
  }""",
    """  /* التعليم = «شوهد» بس: مفيش تقدّم في الصندوق، ومفيش تاريخ مراجعة من قراءة البطاقة.
     الجدول بيتحرك من نتيجة السؤال الحقيقي بس — مفيش تقييم ذاتي. */
  if (kind === 'seen') {
    const nb = m.box < 0 ? 0 : m.box;
    return { ...m, seen: m.seen + 1, box: nb, due: m.box < 0 ? addDays(t, 1) : m.due, rev: Date.now(), dirty: 1 };
  }""", 'seen no advance')

sub("""/* عتبة الإتقان الموثّقة: ٣ استدعاءات صح + ٢ إنتاج صح + صندوق ٣ على الأقل.
   الضغط على «فاكرها» لوحده بيسجّل «شوهد» بس، وعمره ما بيوصّل للإتقان. */
const MASTERY = { recall: 3, produce: 2, box: 3 };
const SEEN_BOX_CAP = 2; // «فاكرها» تقدر توصل للصندوق ٢ بالكتير""",
    """/* عتبة الإتقان الموثّقة: ٣ استدعاءات صح + ٢ إنتاج صح + صندوق ٣ على الأقل.
   مفيش تقييم ذاتي في المنصة: «شوهد» بيتسجل من بطاقة التعليم بس، والتقدّم من نتيجة السؤال. */
const MASTERY = { recall: 3, produce: 2, box: 3 };""", 'mastery comment')

sub('  /* كل كتابة على تقدّم كلمة بتتحفظ فورًا — قبل كده «فاكرها» كانت بتضيع على الريلود */',
    '  /* كل كتابة على تقدّم كلمة بتتحفظ فورًا — قبل كده التقدّم كان بيضيع على الريلود */', 'applyWord comment')

sub("/* g>=2 = «فاكرها» · req = بطاقة راجعة في نفس الجلسة · kind: recall | produce */",
    "/* g>=2 = إجابة صح · req = بطاقة راجعة في نفس الجلسة · kind: recall | produce */", 'grade comment')

sub("/* تحقّق سريع: «فاكرها» لوحدها مش كفاية — بنسأل سؤال معنى حقيقي والنتيجة هي اللي بتحسب استدعاء */",
    """/* سؤال المعنى الحقيقي — نتيجته هي اللي بتحرك الجدول. مفيش تقييم ذاتي في المنصة. */""", 'makeVerify comment')

# ── ٢) سؤال المعنى في الجلسة (كلمة أو مرجع)
sub("""function advanceSession(w, g, e) {""",
    """/* سؤال كارت الجلسة: كلمة → ٣ معاني من نفس الموضوع · مرجع → ٣ معاني من نفس القائمة.
   السؤال هو اللي بيحدد صح/غلط — مفيش زرار «فاكرها». */
function makeAsk(it, s, isWord) {
  if (isWord) { const v = makeVerify(it); return { key: String(it.id), w: it, opts: v.opts, a: v.a, picked: null }; }
  const pool = shuffleIn(((s && s.q) || []).filter((x) => x && x.ar && x.ar !== it.ar));
  const opts = shuffleIn([it.ar].concat(pool.slice(0, 2).map((x) => x.ar)));
  return { key: String(it.en), w: it, opts: opts, a: opts.indexOf(it.ar), picked: null };
}
function advanceSession(w, g, e) {""", 'makeAsk')

# ── ٣) نص شاشة بداية الجلسة
sub("""          <div class="step"><i>٢</i><span>بعد كام كارت بنسألك عليها والمعنى مخفي: فاكرها ولا لأ</span></div>
          <div class="step"><i>٣</i><span>لو مش فاكرها، بطاقة التعليم ترجع لك في نفس الجلسة، وبعدها تتسأل تاني</span></div>""",
    """          <div class="step"><i>٢</i><span>بعدها على طول بنسألك سؤال حقيقي على معناها — مش بنسألك «فاكرها ولا لأ»</span></div>
          <div class="step"><i>٣</i><span>لو غلطت، بطاقة التعليم ترجع لك في نفس الجلسة، وبعدها السؤال تاني</span></div>""", 'intro steps')

sub("""<div class="step"><i>١</i><span>أول مرة تشوف الكلمة، بنعرضها بالمعنى والنطق، والنطق بيشتغل لوحده — وتقول «فهمتها»</span></div>""",
    """<div class="step"><i>١</i><span>أول مرة تشوف الكلمة، بنعرضها بالمعنى والنطق، والنطق بيشتغل لوحده</span></div>""", 'intro step1')

# ── ٤) كارت الجلسة: تعليم ← سؤال حقيقي (مفيش أزرار تقييم)
sub("""  const label = sess.mode === 'book' ? 'دفتر الأخطاء' : sess.kind === 'review' ? 'مراجعة تذكر' : sess.kind === 'mixed' ? 'تعليم + مراجعة' : 'تعليم جديد';""",
    """  const label = sess.mode === 'book' ? 'دفتر الأخطاء' : sess.kind === 'review' ? 'مراجعة تذكر' : sess.kind === 'mixed' ? 'تعليم + مراجعة' : 'تعليم جديد';
  /* كل كارت غير التعليم بيسأل سؤال حقيقي — السؤال هو المقياس الوحيد */
  const askKey = isWord ? String(it.id) : String(it.en);
  if (!it.teach && !(isWord && sess.mode === 'book' && bookNeedsProduce(it)) && (!sess.ask || sess.ask.key !== askKey)) sess.ask = makeAsk(it, sess, isWord);""",
    'ask builder')

cut("""      ${sess.verify && sess.verify.w.id === it.id ? `<div class="card" style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:18px">""",
    """      <p class="kbd" style="text-align:center;margin-top:10px">باقي""",
    """      ${it.teach ? `<div class="wcard" id="card" style="flex:1;display:grid;place-content:center">
        <div class="kbd" style="margin-bottom:6px;font-weight:800">اتعلمها الأول</div>
        <div class="enw en">${it.en}</div>
        <div class="arw">${it.ar}</div>
        ${it.pr ? `<div class="prw">${it.pr}</div>` : ''}
        ${it.note ? `<div class="hint">${it.note}</div>` : ''}
      </div>` : (isWord && sess.mode === 'book' && bookNeedsProduce(it) ? `<div class="card" style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:16px">
        <div class="enw en" style="text-align:center;margin-bottom:12px">${it.en}</div>
        <div class="lbl" style="margin-bottom:8px">تعرفها كويس — اكتبها بالإنجليزي من غير ما تبص</div>
        <input id="sprodIn" class="dictin en" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the word…" style="width:100%">
        <button class="btn primary full" style="margin-top:10px;padding:13px" data-sprodcheck="1">تحقق</button>
      </div>` : `<div class="card" style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:18px">
        <p class="kbd" style="text-align:center">${isWord ? 'إيه معنى الكلمة دي؟' : 'اختار الإجابة الصح'}</p>
        <div class="enw en" style="font-family:Manrope;font-size:30px;font-weight:800;text-align:center;margin:8px 0 10px">${it.en}</div>
        <button class="spk" style="margin:0 auto 12px" aria-label="اسمع" data-say="${sayOf(it)}">${ico('vol', 18)}</button>
        <div class="col" style="gap:9px">
          ${(sess.ask ? sess.ask.opts : []).map((o, i) => `<button class="qopt" data-qopt="${i}" ${sess.ask && sess.ask.picked !== null ? 'disabled' : ''} style="width:100%;${sess.ask && sess.ask.picked !== null && i === sess.ask.a ? 'border-color:var(--mint);background:var(--tint-mint)' : (sess.ask && sess.ask.picked === i ? 'border-color:var(--rose);background:var(--tint-rose)' : '')}"><span class="lt">${fmt(i + 1)}</span><span>${o}</span></button>`).join('')}
        </div>
        ${sess.ask && sess.ask.picked !== null ? `<button class="btn primary full" style="margin-top:14px" data-qnext="1">${sess.ask.picked === sess.ask.a ? 'صح ✓ كمّل' : 'شفت الصح — كمّل'}</button>` : ''}
      </div>`)}
      ${it.teach ? `<div class="grades" style="grid-template-columns:1fr;margin-top:auto">
        <button class="btn primary full" data-teachdone="1" style="padding:15px">فهمتها — اسألني</button>
      </div>` : ''}
""", 'session card')

# ── ٥) ملخص الجلسة: صح/غلط بدل فاكرها/مش فاكرها
sub("""<div class="stat"><b style="color:var(--mint)">${fmt(sess.right)}</b><span>فاكرها</span></div><div class="stat"><b style="color:var(--rose)">${fmt(sess.wrong)}</b><span>مش فاكرها</span></div>""",
    """<div class="stat"><b style="color:var(--mint)">${fmt(sess.right)}</b><span>صح</span></div><div class="stat"><b style="color:var(--rose)">${fmt(sess.wrong)}</b><span>غلط</span></div>""", 'summary stats')

# ── ٦) هاندلرز الجلسة
cut("""  app.querySelectorAll('[data-teachdone]').forEach((b) => b.addEventListener('click', () => {
    if (!sess || sess.i >= sess.q.length) return;
    const w = sess.q[sess.i];
    /* التعليم بيسجل «شوهد» بس، والكلمة ترجع في نفس الجلسة كسؤال مخفي المعنى */""",
    """  const sp = app.querySelector('[data-sprodcheck]');""",
    """  app.querySelectorAll('[data-teachdone]').forEach((b) => b.addEventListener('click', () => {
    if (!sess || sess.i >= sess.q.length) return;
    const it = sess.q[sess.i];
    const isW = sess.mode === 'word' || sess.mode === 'book';
    if (isW) markSeen(it.id);
    /* التعليم بيسجل «شوهد» بس، والكلمة تتسأل عليها سؤال حقيقي بعدها على طول */
    if (isW && !it.asked) sess.q.splice(sess.i + 1, 0, { ...it, teach: false, asked: true, rev: true });
    sess.ask = null;
    sess.i++;
    render();
    if (sess.i < sess.q.length) setTimeout(() => { if (sess && sess.q[sess.i]) speak(sayOf(sess.q[sess.i])); }, 260);
  }));
""", 'sess teachdone')

cut("""  app.querySelectorAll('[data-vopt]').forEach((b) => b.addEventListener('click', (e) => {
    if (!sess || !sess.verify || sess.verify.picked !== null) return;""",
    """
  const q = $('#q');""",
    """  app.querySelectorAll('[data-qopt]').forEach((b) => b.addEventListener('click', (e) => {
    if (!sess || !sess.ask || sess.ask.picked !== null) return;
    const i = +b.dataset.qopt, v = sess.ask, ok = i === v.a;
    const isW = sess.mode === 'word' || sess.mode === 'book';
    v.picked = i;
    if (isW) grade(v.w.id, ok ? 2 : 0, false, 'recall');
    render();
    if (ok) { sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }
  }));
  app.querySelectorAll('[data-qnext]').forEach((b) => b.addEventListener('click', (e) => {
    if (!sess || !sess.ask || sess.ask.picked === null) return;
    const v = sess.ask, ok = v.picked === v.a, w = v.w;
    const isW = sess.mode === 'word' || sess.mode === 'book';
    sess.ask = null;
    /* الغلط: بطاقة التعليم ترجع في نفس الجلسة، وبعدها السؤال تاني — مرة واحدة بس */
    if (isW && !ok && !v.retried) sess.q.splice(sess.i + 1, 0, { ...w, teach: true, req: true, retried: true, rev: true });
    advanceSession(w, ok ? 2 : 0, e);
  }));
""", 'sess qopt/qnext')

# ── ٧) محرك الدرس: كارت الكلمة بقى سؤال حقيقي
cut("""function wordBody(it) {""", """function mcqBody(it) {""",
    """function wordBody(it) {
  const w = it.w;
  const needProd = !!(RUN && RUN.src === 'book' && !RUN.prod && bookNeedsProduce(w));
  const isQ = it.kind === 'word' && !it.teach;
  /* كل كارت غير التعليم بيسأل سؤال حقيقي — مفيش «فاكرها/مش فاكرها» ولا معنى مخفي بزرار تقييم */
  if (isQ && !needProd && !(RUN && RUN.prod && RUN.prod.w.id === w.id) && (!RUN.verify || RUN.verify.w.id !== w.id)) RUN.verify = makeVerify(w);
  const hideAr = isQ;
  return `<div class="run wordrun">
    <div class="kbd">${w.ta || w.t}</div>
    <div class="enw" dir="ltr">${w.en}</div>
    ${hideAr ? '' : `<div class="arw">${w.ar}</div>`}
    ${(!hideAr && PRON_VISIBLE && w.pr) ? `<div class="pr">${w.pr}</div>` : ''}
    <button class="spk big" aria-label="اسمع" data-say="${sayOf(w)}">${ico('vol', 22)}</button>
    ${needProd ? `<div class="card" style="margin-top:16px;width:100%;padding:14px">
      <div class="lbl" style="margin-bottom:8px">تعرفها كويس — اكتبها بالإنجليزي من غير ما تبص</div>
      <input id="prodIn" class="dictin en" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the word…" style="width:100%">
      <button class="btn primary full" style="margin-top:10px;padding:13px" data-prodcheck="1">تحقق</button>
    </div>` : (RUN && RUN.prod && RUN.prod.w.id === w.id) ? `<div class="card" style="margin-top:16px;width:100%;padding:14px">
      <div class="fb ${RUN.prod.ok ? 'ok' : 'bad'}"><b>${RUN.prod.ok ? 'كتبتها صح ✓' : 'مش هي'}</b><span class="fbline">${RUN.prod.ok ? '' : 'الصح: '}</span>${RUN.prod.ok ? '' : `<b class="en" dir="ltr">${w.en}</b>`}</div>
      <button class="btn primary full" style="margin-top:10px;padding:13px" data-prodnext="1">كمّل</button>
    </div>` : (RUN && RUN.verify && RUN.verify.w.id === w.id) ? `<div class="card" style="margin-top:16px;width:100%;padding:14px">
      <div class="lbl" style="margin-bottom:10px">إيه معنى الكلمة دي؟</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${RUN.verify.opts.map((o, i) => `<button class="qopt" data-vopt="${i}" style="width:100%"><span class="lt">${fmt(i + 1)}</span><span>${o}</span></button>`).join('')}
      </div>
    </div>` : it.teach ? `<div class="row" style="gap:8px;margin-top:18px;width:100%">
      <button class="btn primary full" data-teachdone="1">فهمتها — اسألني</button>
    </div>` : ''}
  </div>`;
}
""", 'wordBody')

# ── ٨) هاندلرز الدرس
sub("""      markSeen(w.id);
      RUN.i++; RUN.picked = null; RUN.built = []; RECURL = null;""",
    """      markSeen(w.id);
      /* الكلمة الجديدة تتسأل عليها سؤال حقيقي بعدها على طول */
      RUN.steps.splice(RUN.i + 1, 0, { kind: 'word', sec: it.sec || 'word', w: w, req: false, teach: false });
      RUN.verify = null;
      RUN.i++; RUN.picked = null; RUN.built = []; RECURL = null;""", 'RUN teachdone ask')

cut("""    app.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
      if (!RUN || !RUN.steps[RUN.i]) return;""",
    """    app.querySelectorAll('[data-vopt]').forEach((b) => b.addEventListener('click', () => {
      if (!RUN || !RUN.verify) return;""", '', 'RUN data-g removed')

sub("""      else { skHit('word', false); bookAdd(w.id); sfx('no'); haptic([18, 40, 18]); }
      RUN.i++; RUN.picked = null; RUN.built = []; RECURL = null;
      if (RUN.i >= RUN.steps.length) finishRun(); else render();
    }));""",
    """      else {
        skHit('word', false); bookAdd(w.id); sfx('no'); haptic([18, 40, 18]);
        /* الغلط: بطاقة التعليم ترجع في نفس الجلسة، وبعدها السؤال تاني — مرة واحدة بس */
        if (!it.retried) RUN.steps.splice(Math.min(RUN.i + 2, RUN.steps.length), 0, { ...it, teach: true, retried: true, req: true });
      }
      RUN.i++; RUN.picked = null; RUN.built = []; RECURL = null; RUN.verify = null;
      if (RUN.i >= RUN.steps.length) finishRun(); else render();
    }));""", 'RUN vopt retry')

# ── ٩) نصوص شاشات تانية كانت بتوعد بتقييم ذاتي
sub("""    <p class="sub">نفس نظام اللعبة: الفعل أو حرف الجر يظهر، وانت تقول فاكر ولا لأ</p>""",
    """    <p class="sub">الفعل أو حرف الجر يظهر، وانت تختار التصريف أو المعنى الصح — النتيجة هي اللي بتحسب</p>""", 'refs copy')

# words tile copy: اتشال —: النص ده مكانه في شاشة الموضوع القديمة اللي اتلغت


sub("""<p class="sub" style="margin-top:6px">كل مرة تقول «مش فاكرها» في الجلسة، أو تغلط في أي درس أو اختبار، الكلمة تيجي هنا أوتوماتيك. والدفتر بيتزامن مع حسابك.</p>""",
    """<p class="sub" style="margin-top:6px">كل مرة تغلط في كلمة — في الجلسة أو في أي درس أو اختبار — الكلمة تيجي هنا أوتوماتيك. والدفتر بيتزامن مع حسابك.</p>""", 'mistakes copy')

sub("""      <div class="lbl" style="margin-bottom:8px">الكلمة تخرج بعد <span class="en">${fmt(BOOK_GOAL)}</span> إجابات صح ورا بعض</div>
      <div class="row" style="gap:8px">
        <div class="btn sm" style="flex:1;background:var(--danger-soft);color:var(--danger);height:40px;font-size:12.5px">مش فاكر</div>
        <div class="btn sm" style="flex:1;background:var(--accent-soft);color:var(--accent-ink);height:40px;font-size:12.5px">صعب</div>
        <div class="btn sm" style="flex:1;background:var(--info-soft);color:var(--info);height:40px;font-size:12.5px">كويس</div>
        <div class="btn sm" style="flex:1;background:var(--success-soft);color:var(--success);height:40px;font-size:12.5px">سهل</div>
      </div>""",
    """      <div class="lbl">الكلمة تخرج بعد <span class="en">${fmt(BOOK_GOAL)}</span> إجابات صح ورا بعض</div>""", 'rating legend removed')

io.open(P, 'w', encoding='utf-8').write(s)
print('\n'.join(log))
print('lines %d -> %d' % (orig.count('\n'), s.count('\n')))
