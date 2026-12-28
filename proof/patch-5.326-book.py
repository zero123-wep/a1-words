# -*- coding: utf-8 -*-
"""5.326b — دفتر الأخطاء: تمرين في المكان، مفيش تصدير ولا مسح يدوي، والكلمة تتشال بعد ٣ صح ورا بعض."""
import io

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
    global s
    i = s.find(start)
    assert i >= 0, 'FAIL %s: start not found' % name
    assert s.find(start, i + 1) < 0, 'FAIL %s: start not unique' % name
    j = s.find(end, i)
    assert j > i, 'FAIL %s: end not found' % name
    s = s[:i] + new + s[j:]
    log.append('ok ' + name)


# ١) الغلط ما يمسحش عدّاد الصح، والغلط بيصفّر السلسلة
sub("""  S.mistakes[id] = { c: (cur ? (cur.c || 0) : 0) + 1, t: Date.now(), s: (sent ? String(sent).slice(0, 160) : (cur && cur.s) || '') };""",
    """  S.mistakes[id] = { ...(cur || {}), c: (cur ? (cur.c || 0) : 0) + 1, t: Date.now(), s: (sent ? String(sent).slice(0, 160) : (cur && cur.s) || ''), st: 0 };""",
    'bookAdd keeps ok')

# ٢) الخروج من الدفتر = ٣ صح على التوالي (مش شرط الإتقان الكامل)
sub("""  e.ok = (e.ok || 0) + 1;   /* الصح غير الغلط: c للغلطات و ok للإجابات الصح */
  /* الكلمة ما تخرجش من دفتر الأخطاء غير لما تعدّي عتبة الإتقان الموثّقة */
  const done = e.ok >= BOOK_GOAL && masteryOf(S.words[id]).mastered;""",
    """  e.ok = (e.ok || 0) + 1;   /* الصح غير الغلط: c للغلطات و ok للإجابات الصح */
  e.st = (e.st || 0) + 1;   /* سلسلة الصح المتتالية — الغلطة بتصفّرها من bookAdd */
  /* الكلمة تخرج من الدفتر لوحدها بعد ٣ إجابات صح ورا بعض */
  const done = e.st >= BOOK_GOAL;""", 'bookRight streak')

# ٣) شيل تدقيق/تصدير/مسح المشكوك بالكامل
cut("""function bookWords() { return WORDS.filter((w) => bookHas(w.id)); }""",
    """/* ---------- SRS""",
    """function bookWords() { return WORDS.filter((w) => bookHas(w.id)); }

""",
    'book audit/export/clean removed')

# ٤) شاشة الدفتر الجديدة: تمرين في المكان
cut("""function screenBook() {""", """/* ---------- الإعدادات ----------""",
    """/* ---------- دفتر الأخطاء: تمرين في المكان ----------
   الغلطة عنصر واحد. التمرين بيفضل في نفس الشاشة (مفيش خروج ودخول)، والكلمة تتشال لوحدها
   بعد ٣ إجابات صح ورا بعض. مفيش تصدير، مفيش مسح يدوي، مفيش تقييم ذاتي. */
let BOOKP = null;
function bookPractice() {
  const items = bookWords().slice().sort((a, b) => wWeak(b) - wWeak(a));
  BOOKP = { q: items.map((w) => w.id), i: 0, ask: null, res: null, done: 0, right: 0, wrong: 0, start: items.length };
  return BOOKP;
}
function bookAskFor(id) {
  const w = BYID[id];
  if (!w) return null;
  const v = makeVerify(w);
  return { key: String(id), w: w, opts: v.opts, a: v.a, picked: null };
}
function bookStreak(id) { const e = S.mistakes && S.mistakes[id]; return e ? Math.min(BOOK_GOAL, e.st || 0) : 0; }

function screenBook() {
  const items = bookWords();
  const n = items.length;
  if (!n) {
    BOOKP = null;
    return `<div class="screen"><div class="md">
      <div class="head"><div><div class="h1">دفتر الأخطاء</div><div class="sub">الكلمات اللي بتنساها بتتسجل هنا لوحدها</div></div>
        <span class="chip green">${ico('check', 14)} فاضي</span></div>
      <div class="card" style="margin-top:6px;padding:28px 18px;text-align:center">
        <div style="display:inline-grid;place-items:center;width:64px;height:64px;border-radius:20px;background:var(--success-soft);color:var(--success)">${ico('check', 28)}</div>
        <p style="font-weight:700;margin-top:12px;font-size:16px">الدفتر فاضي</p>
        <p class="sub" style="margin-top:6px">كل مرة تغلط في كلمة — في الجلسة أو في أي درس أو اختبار — الكلمة تيجي هنا أوتوماتيك، وتخرج لوحدها بعد ${fmt(BOOK_GOAL)} إجابات صح ورا بعض.</p>
        <button class="btn" data-go="words" style="margin-top:14px;width:100%">روح للكلمات وابدأ ${ico('arrow', 18)}</button>
      </div>
    </div></div>`;
  }
  if (!BOOKP) bookPractice();
  const curId = BOOKP.q[BOOKP.i];
  const cur = curId != null ? BYID[curId] : null;
  if (cur && (!BOOKP.ask || BOOKP.ask.key !== String(cur.id))) BOOKP.ask = bookAskFor(cur.id);
  const totalStart = Math.max(1, Math.max(BOOKP.start, BOOKP.done + n));
  const pct = Math.min(100, Math.round((BOOKP.done / totalStart) * 100));
  const optCls = (i) => {
    const a = BOOKP.ask;
    if (!a || a.picked === null) return '';
    if (i === a.a) return 'border-color:var(--mint);background:var(--tint-mint)';
    if (a.picked === i) return 'border-color:var(--rose);background:var(--tint-rose)';
    return '';
  };
  return `<div class="screen"><div class="md">
    <div class="head">
      <div><div class="h1">دفتر الأخطاء</div><div class="sub">${cnt(n, 'word')} محتاجة تكرار</div></div>
      <span class="chip rose">${ico('book', 14)} <span>${fmt(n)}</span></span>
    </div>

    <div class="card" style="padding:15px 16px">
      <div class="between">
        <div>
          <div class="lbl">فاضل في الدفتر</div>
          <div class="num" style="font-size:34px;font-weight:700;line-height:1.15;margin-top:2px"><span>${fmt(n)}</span></div>
        </div>
        <div style="text-align:left">
          <div class="lbl">خلصت اللعبة دي</div>
          <div class="num" style="font-size:34px;font-weight:700;line-height:1.15;margin-top:2px;color:var(--success)"><span>${fmt(BOOKP.done)}</span></div>
        </div>
      </div>
      <div class="bar" style="margin-top:12px"><i style="width:${pct}%;background:var(--success)"></i></div>
      <div class="kbd" style="margin-top:8px">${fmt(BOOK_GOAL)} إجابات صح ورا بعض والكلمة تتشال من الدفتر لوحدها</div>
    </div>

    ${cur ? `<div class="card" style="margin-top:10px;padding:16px">
      <div class="between">
        <span class="chip">تكرار ${fmt(Math.min(BOOKP.i + 1, BOOKP.q.length))} من ${fmt(BOOKP.q.length)}</span>
        <span class="chip" style="background:var(--tint-mint);color:var(--on-mint);border-color:var(--tint-mint-line)">${fmt(bookStreak(cur.id))} من ${fmt(BOOK_GOAL)} صح ورا بعض</span>
      </div>
      <div class="enw en" style="font-family:Manrope;font-size:30px;font-weight:800;text-align:center;margin:14px 0 6px">${cur.en}</div>
      <button class="spk" style="margin:0 auto 12px" aria-label="اسمع" data-say="${sayOf(cur)}">${ico('vol', 18)}</button>
      <p class="kbd" style="text-align:center;margin-bottom:10px">إيه معناها؟</p>
      <div class="col" style="gap:9px">
        ${(BOOKP.ask ? BOOKP.ask.opts : []).map((o, i) => `<button class="qopt" data-bopt="${i}" ${BOOKP.ask && BOOKP.ask.picked !== null ? 'disabled' : ''} style="width:100%;${optCls(i)}"><span class="lt">${fmt(i + 1)}</span><span>${o}</span></button>`).join('')}
      </div>
      ${BOOKP.ask && BOOKP.ask.picked !== null ? `<button class="btn primary full" style="margin-top:12px" data-bnext="1">${BOOKP.ask.picked === BOOKP.ask.a ? 'صح ✓ كمّل' : 'شفت الصح — كمّل'}</button>` : ''}
    </div>` : `<div class="card" style="margin-top:10px;padding:24px 18px;text-align:center">
      <div style="display:inline-grid;place-items:center;width:60px;height:60px;border-radius:20px;background:var(--success-soft);color:var(--success)">${ico('check', 26)}</div>
      <p style="font-weight:700;margin-top:12px;font-size:16px">خلصت اللعبة دي ✓</p>
      <p class="sub" style="margin-top:6px">${fmt(BOOKP.done)} كلمة خرجت من الدفتر النهاردة. ${n ? cnt(n, 'word') + ' لسه محتاجة تكرار.' : 'الدفتر فضي تمامًا.'}</p>
      ${n ? `<button class="btn" id="bookAgain" style="margin-top:14px;width:100%">لعبة تانية على الباقي</button>` : ''}
    </div>`}

    <div class="sect"><span class="st">اللي لسه محتاج تكرار</span><span class="sl">${cnt(n, 'word')}</span></div>
    <div class="card" style="padding:2px 14px">
      ${items.map((w) => {
        const st = bookStreak(w.id);
        const e = S.mistakes[w.id] || {};
        const dots = Array.from({ length: BOOK_GOAL }).map((_, k) => `<i style="display:block;width:8px;height:8px;border-radius:99px;background:${k < st ? 'var(--success)' : 'var(--track)'}"></i>`).join('');
        return `<div class="row" style="justify-content:space-between;gap:10px;padding:11px 0;border-top:1px solid var(--line)">
          <div style="min-width:0">
            <div class="en" style="font-size:15.5px;font-weight:700">${w.en}</div>
            <div class="sub" style="font-size:12.5px">${w.ar}${(Number(e.c || 0) > 1) ? ' · غلطت ' + fmt(e.c) + ' مرات' : ''}</div>
          </div>
          <div class="row" style="gap:5px;flex:0 0 auto">${dots}</div>
        </div>`;
      }).join('')}
    </div>
  </div></div>`;
}

""", 'screenBook rebuilt')

# ٥) هاندلرز الدفتر: شيل المسح/التصدير/الجلسة القديمة، ضيف تمرين المكان
cut("""  app.querySelectorAll('[data-book-del]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation(); bookDrop(b.dataset.bookDel); toast('اتشالت من الدفتر'); render();
  }));""", """  /* معمل الاستماع */""",
    """  app.querySelectorAll('[data-bopt]').forEach((b) => b.addEventListener('click', (e) => {
    if (!BOOKP || !BOOKP.ask || BOOKP.ask.picked !== null) return;
    const k = +b.dataset.bopt, v = BOOKP.ask, id = v.w.id, ok = k === v.a;
    v.picked = k;
    if (ok) {
      grade(id, 2, false, 'recall');
      const removed = bookRight(id);
      BOOKP.right++; BOOKP.res = { id: id, ok: true, removed: removed };
      if (removed) { BOOKP.done++; toast('خرجت من الدفتر: ' + v.w.en); }
    } else {
      grade(id, 0, false, 'recall');
      BOOKP.wrong++; BOOKP.res = { id: id, ok: false, removed: false };
    }
    render();
    if (ok) { sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }
  }));
  app.querySelectorAll('[data-bnext]').forEach((b) => b.addEventListener('click', () => {
    if (!BOOKP) return;
    const r = BOOKP.res; BOOKP.res = null; BOOKP.ask = null;
    if (r) {
      if (r.removed) { const k2 = BOOKP.q.indexOf(r.id); if (k2 >= 0) BOOKP.q.splice(k2, 1); }
      else if (!r.ok) { BOOKP.q.splice(Math.min(BOOKP.i + 2, BOOKP.q.length), 0, r.id); BOOKP.i++; }
      else BOOKP.i++;
    }
    render();
  }));
  const bAg = $('#bookAgain');
  if (bAg) bAg.addEventListener('click', () => { BOOKP = null; bookPractice(); render(); });
""", 'book handlers')

# ٦) تيلي الرئيسية توجّه لشاشة الدفتر الجديدة
sub("""  if (mis >= 3) return { go: 'bookrun', ic: 'check', t: 'نضّف دفتر الأخطاء', why: homeJoin(['فيه ' + cnt(mis, 'word') + ' بتغلط فيها', 'كل كلمة تطلع منها بعد ٣ إجابات صح بتتشال من الدفتر']) };""",
    """  if (mis >= 3) return { go: 'book', ic: 'check', t: 'كرّر غلطاتك', why: homeJoin(['فيه ' + cnt(mis, 'word') + ' بتغلط فيها', 'كل كلمة تطلع منها بعد ٣ إجابات صح ورا بعض']) };""", 'home tile 1')

sub("""  if (s.mis > 0) need.push({ t: 'نضّف دفتر الأخطاء (' + cnt(s.mis, 'word') + ')', go: 'bookrun', why: 'كل كلمة تطلع بعد ٣ إجابات صح' });""",
    """  if (s.mis > 0) need.push({ t: 'كرّر غلطاتك (' + cnt(s.mis, 'word') + ')', go: 'book', why: 'كل كلمة تطلع بعد ٣ إجابات صح ورا بعض' });""", 'home tile 2')

io.open(P, 'w', encoding='utf-8').write(s)
print('\n'.join(log))
print('lines %d -> %d' % (orig.count('\n'), s.count('\n')))
