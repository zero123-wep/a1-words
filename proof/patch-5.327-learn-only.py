# -*- coding: utf-8 -*-
"""5.326d — قرار المستخدم: جلسة الكلمات الجديدة تعليم بس. صفر أسئلة. السؤال في المراجعة بس."""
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


# ١) جلسة الكلمات: مفيش سؤال بعد التعليم
sub("""    /* التعليم بيسجل «شوهد» بس، والكلمة تتسأل عليها سؤال حقيقي بعدها على طول */
    if (isW && !it.asked) sess.q.splice(sess.i + 1, 0, { ...it, teach: false, asked: true, rev: true });""",
    """    /* قرار المستخدم ٢٨ ديسمبر: جلسة الكلمات الجديدة تعليم بس — صفر أسئلة.
       التعليم بيسجل «شوهد» بس، والسؤال مكانه المراجعة بعد ما الكلمة تعدّي عليها فترة. */""",
    'sess no ask after teach')

# ٢) محرك الدرس: نفس القاعدة
sub("""      /* الكلمة الجديدة تتسأل عليها سؤال حقيقي بعدها على طول */
      RUN.steps.splice(RUN.i + 1, 0, { kind: 'word', sec: it.sec || 'word', w: w, req: false, teach: false });""",
    """      /* قرار المستخدم: تعليم بس في أول لقاء — مفيش سؤال في نفس الجلسة */""",
    'run no ask after teach')

# ٣) العدّاد: جلسة التعليم تعدّ كلمات مش كروت
sub("""      <span class="chip">كارت ${fmt(sess.i + 1)} من ${fmt(sess.q.length)}</span>""",
    """      <span class="chip">${sess.kind === 'learn' ? 'كلمة' : 'كارت'} ${fmt(sess.i + 1)} من ${fmt(sess.q.length)}</span>""",
    'counter label')

sub("""      <p class="kbd" style="text-align:center;margin-top:10px">باقي ${fmt(Math.max(0, sess.q.length - sess.i - 1))} كارت · ${label}</p>""",
    """      <p class="kbd" style="text-align:center;margin-top:10px">باقي ${fmt(Math.max(0, sess.q.length - sess.i - 1))} ${sess.kind === 'learn' ? 'كلمة' : 'كارت'} · ${label}</p>""",
    'bottom counter label')

# ٤) نص بداية الجلسة: الخطوات بقت تعليم بس في جلسة الكلمات الجديدة
sub("""          <div class="step"><i>٢</i><span>بعدها على طول بنسألك سؤال حقيقي على معناها — مش بنسألك «فاكرها ولا لأ»</span></div>
          <div class="step"><i>٣</i><span>لو غلطت، بطاقة التعليم ترجع لك في نفس الجلسة، وبعدها السؤال تاني</span></div>""",
    """          <div class="step"><i>٢</i><span>جلسة الكلمات الجديدة تعليم بس — مفيش أسئلة فيها. الأسئلة في المراجعة بعد ما الكلمة تعدّي عليها فترة</span></div>
          <div class="step"><i>٣</i><span>وفي المراجعة لو غلطت، بطاقة التعليم ترجع لك في نفس الجلسة، وبعدها السؤال تاني</span></div>""",
    'intro steps')

io.open(P, 'w', encoding='utf-8').write(s)
print('\n'.join(log))
print('lines %d -> %d' % (orig.count('\n'), s.count('\n')))
