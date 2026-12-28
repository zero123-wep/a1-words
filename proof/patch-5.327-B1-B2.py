# -*- coding: utf-8 -*-
"""5.327 — B1: زرار «كمّل» في حالة الصح كمان · B2: الشرح بيوصل في الدفتر وكارت الكلمة · B4 اتعمل في patch329."""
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


# B1) زرار «كمّل» لازم يظهر في الصح كمان — كارت الكتابة مالوش autoAdvance فكان بيقف
sub("""    actions: ok ? [] : [{ label: (r.i + 1 >= r.steps.length ? 'شوف النتيجة' : 'كمّل'), kind: 'continue', next: true }]""",
    """    /* B1: كارت الكتابة مالوش autoAdvance — من غير الزرار ده الإجابة الصح بتعمل طريق مسدود.
       الاختيار (MCQ) بيكمّل لوحده، فبياخد الزرار في حالة الغلط بس عشان مايتقدّمش مرتين. */
    actions: (ok && it.opts && it.opts.length) ? [] : [{ label: (r.i + 1 >= r.steps.length ? 'شوف النتيجة' : 'كمّل'), kind: 'continue', next: true }]""",
    'B1 continue on ok')

# B2) الشرح في أي شاشة غلط: نفس دالة الشرح بتاعة محرك الدرس، بمفتاح مستقل لكل شاشة
sub("""function feedbackHtml(it) {""",
    """/* B2: الشرح الذكي في كل مسار غلط — الدفتر وكارت الكلمة كانوا بيعرضوا الصح بس من غير سبب.
   نفس aiExplainWrong بتاعة محرك الدرس، ومفتاح كاش مستقل لكل شاشة عشان مايتلخبطش مع الدرس. */
function explainInPlace(qText, opts, pickedText, why, tag) {
  const key = 'X|' + String(tag || '') + '|' + String(qText || '') + '|' + String(pickedText || '');
  const c = AI_EXPLAIN[key];
  if (c && (c.why || c.rule)) return c;
  if (c && (c.failed || c.pending)) return { why: String(why || ''), rule: '' };
  AI_EXPLAIN[key] = { pending: 1 };
  try {
    aiExplainWrong(String(qText || ''), opts || [], pickedText || '', '', String(why || '')).then((r) => {
      AI_EXPLAIN[key] = r;
      try { render(); } catch (e) {}
    }).catch(() => { AI_EXPLAIN[key] = { failed: 1 }; });
  } catch (e) { AI_EXPLAIN[key] = { failed: 1 }; }
  return { why: String(why || ''), rule: '' };
}
function explainHtml(ex) {
  if (!ex) return '';
  const lines = [ex.why, ex.rule].filter((x) => x && String(x).trim());
  if (!lines.length) return '';
  return `<div class="fb" style="margin-top:10px;background:var(--surface2);border:1px solid var(--line);color:var(--ink)">${lines.map((x) => `<span class="fbline" style="display:block;line-height:1.85">${bdi(x)}</span>`).join('')}</div>`;
}
function feedbackHtml(it) {""", 'B2 explain helper')

# B2 في جلسة الكلمات / المراجعة: تحت الاختيارات لما الغلط
sub("""        ${sess.ask && sess.ask.picked !== null ? `<button class="btn primary full" style="margin-top:14px" data-qnext="1">${sess.ask.picked === sess.ask.a ? 'صح ✓ كمّل' : 'شفت الصح — كمّل'}</button>` : ''}""",
    """        ${sess.ask && sess.ask.picked !== null && sess.ask.picked !== sess.ask.a ? explainHtml(explainInPlace('إيه معنى ' + it.en + '؟', sess.ask.opts, sess.ask.opts[sess.ask.picked], it.why || '', 'sess')) : ''}
        ${sess.ask && sess.ask.picked !== null ? `<button class="btn primary full" style="margin-top:14px" data-qnext="1">${sess.ask.picked === sess.ask.a ? 'صح ✓ كمّل' : 'شفت الصح — كمّل'}</button>` : ''}""",
    'B2 session explain')

# B2 في دفتر الأخطاء
sub("""      ${BOOKP.ask && BOOKP.ask.picked !== null ? `<button class="btn primary full" style="margin-top:12px" data-bnext="1">${BOOKP.ask.picked === BOOKP.ask.a ? 'صح ✓ كمّل' : 'شفت الصح — كمّل'}</button>` : ''}""",
    """      ${BOOKP.ask && BOOKP.ask.picked !== null && BOOKP.ask.picked !== BOOKP.ask.a ? explainHtml(explainInPlace('إيه معنى ' + cur.en + '؟', BOOKP.ask.opts, BOOKP.ask.opts[BOOKP.ask.picked], cur.why || '', 'book')) : ''}
      ${BOOKP.ask && BOOKP.ask.picked !== null ? `<button class="btn primary full" style="margin-top:12px" data-bnext="1">${BOOKP.ask.picked === BOOKP.ask.a ? 'صح ✓ كمّل' : 'شفت الصح — كمّل'}</button>` : ''}""",
    'B2 book explain')

io.open(P, 'w', encoding='utf-8').write(s)
print('\n'.join(log))
print('lines %d -> %d' % (orig.count('\n'), s.count('\n')))
