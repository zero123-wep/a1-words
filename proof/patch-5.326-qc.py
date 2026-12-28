#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch.py — 5.326: نشرة واحدة.
بيتطبّق على شجرة 5.325 (main) وبيعدّل app.js و head.html و tests.js بس.
كل استبدال لازم يلاقي مرساه مرة واحدة بالظبط، وإلا بيوقف.
"""
import pathlib, re, sys, json

ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
APP = ROOT / 'app.js'
HEAD = ROOT / 'head.html'
log = []

def sub(name, old, new, count=1, text=None):
    global s
    n = s.count(old)
    assert n == count, f'[{name}] متوقع {count} مرساة، لقيت {n}'
    s = s.replace(old, new)
    log.append(name)

def subre(name, pat, repl, expect):
    global s
    s2, n = re.subn(pat, repl, s, flags=re.S)
    assert n == expect, f'[{name}] متوقع {expect} استبدال، لقيت {n}'
    s = s2
    log.append(f'{name} ×{n}')

# ============================================================
# 0) مساعد الفشل: كل catch بيقول السبب بالعربي
# ============================================================
s = APP.read_text(encoding='utf-8')

HELPER = r'''
/* ---------- فشل مش صامت (5.326) ----------
   كل catch في المسارات اللي بتهم المستخدم بيقول السبب بالعربي بدل ما يبلع الخطأ.
   سبب مختصر: رسالة الخطأ نفسها، ولو كانت إنجليزي تقنية بنسميها بالعربي اللي نعرفه. */
let LAST_FAIL = null;
function failReason(e) {
  try {
    if (!e) return 'سبب غير معروف';
    const m = String((e && e.message) || e || '').trim();
    if (!m) return 'سبب غير معروف';
    if (/quota|exceeded/i.test(m)) return 'مساحة التخزين على الجهاز اتملّت';
    if (/NetworkError|Failed to fetch|network|offline/i.test(m)) return 'النت قطع';
    if (/NotAllowed|denied|permission/i.test(m)) return 'الإذن مرفوض';
    if (/JSON|parse|Unexpected token/i.test(m)) return 'الملف مش صالح';
    if (/undefined|null/i.test(m)) return 'فيه بيانات ناقصة';
    return m.slice(0, 90);
  } catch (_) { return 'سبب غير معروف'; }
}
function failNote(scope, e) {
  const why = failReason(e);
  LAST_FAIL = { scope: scope, why: why, at: Date.now() };
  try { console.warn('[فشل] ' + scope + ' — ' + why, e); } catch (_) {}
  try { toast('مش عارف أكمل: ' + scope + ' — ' + why); } catch (_) {}
  return LAST_FAIL;
}
/* الحفظ لو فشل: شريط ثابت مش توست — الفشل هنا معناه إن التقدم مش محفوظ */
function saveFailBar(e) {
  const why = failReason(e);
  LAST_FAIL = { scope: 'حفظ تقدمك', why: why, at: Date.now() };
  try { console.warn('[فشل] حفظ — ' + why, e); } catch (_) {}
  try {
    if (document.getElementById('savefail')) return;
    const d = document.createElement('div');
    d.id = 'savefail';
    d.setAttribute('role', 'alert');
    d.innerHTML = '<b>تقدمك مش محفوظ على الجهاز</b><span>السبب: ' + why + ' — جرّب تقفل تطبيقات تانية أو تفضّي مساحة، وبعدها اعمل تصدير من الإعدادات.</span>';
    document.body.appendChild(d);
  } catch (_) {}
}
'''

sub('helper',
    '/* ---------- fx ---------- */\nfunction toast(msg) {',
    HELPER + '\n/* ---------- fx ---------- */\nfunction toast(msg) {')

# ============================================================
# 1) بند ٦: «عملت X كلمة النهاردة» = أحداث مراجعة حقيقية النهاردة
# ============================================================
sub('studiedToday',
"""/* عدد كلمات النهاردة: عدّاد اليوم المحلي، ولو فاضي (بعد مزامنة رجّعت الكلمات بس)
   بنحسب من حالة الكلمات نفسها — عشان الرئيسية ما تقولش «لسه ما بدأتش» والكلمات فيها تقدّم */
function studiedToday() {
  const t = todayKey();
  const fromDays = (S.days && S.days[t]) || 0;
  let fromWords = 0;
  try {
    Object.keys(S.words || {}).forEach((id) => {
      const w = S.words[id];
      if (w && w.last === t) fromWords++;
    });
  } catch (e) {}
  return Math.max(fromDays, fromWords);
}""",
"""/* عدد شغل النهاردة = أحداث مراجعة حقيقية النهاردة (S.days[اليوم])، مصدر واحد.
   قبل 5.326 كان بياخد max بين العدّاد وعدد الكلمات اللي تاريخها النهاردة،
   والحدّين مش بيتعدّوا عدد كلمات الحساب — فالرقم كان بيتجمد على ٨٤ مهما اشتغلت. */
function studiedToday() {
  const t = todayKey();
  return (S.days && S.days[t]) || 0;
}""")

# كل إجابة في المدرّب تتحسب — مش النطق بس
sub('drill-study-1', "if (ok) { RUN.ok++; addXp(6); if (it.sec === 'pron') addStudy(1); sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); if (it.w) bookAdd(",
    "addStudy(1);\n      if (ok) { RUN.ok++; addXp(6); sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); if (it.w) bookAdd(")
sub('drill-study-2', "if (ok) { RUN.ok++; addXp(6); if (it.sec === 'pron') addStudy(1); sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }",
    "addStudy(1);\n      if (ok) { RUN.ok++; addXp(6); sfx('ok'); haptic(10); } else { sfx('no'); haptic([18, 40, 18]); }", count=2)
# جلسة الكروت: كل كارت بيتحسب، مش كلمات بس
sub('sess-study', "    if (isWord) addStudy(1);", "    addStudy(1);")

# الرئيسية: التسمية تقول إن الرقم مراجعات
sub('hero-sub',
    "  const heroSub = goalMet ? ('عملت ' + fmt(todayN) + ' كلمة · هدفك ' + fmt(S.goal)) : masteryDetail;",
    "  const heroSub = goalMet ? ('عملت ' + fmt(todayN) + ' مراجعة النهاردة · هدفك ' + fmt(S.goal)) : masteryDetail;")
sub('days-label',
    '<span>${fmt(S.days[todayKey()] || 0)} كلمة النهاردة</span>',
    '<span>${fmt(S.days[todayKey()] || 0)} مراجعة النهاردة</span>')

# ============================================================
# 2) بند ٥: شاشة الموضوع — الأزرار فوق (ستيكي)، وحذف البلوكات المكرّرة
# ============================================================
old_topic_start = s.index('function screenTopic(name) {')
old_topic_end = s.index('\nlet quiz = null;', old_topic_start)
NEW_TOPIC = r'''function screenTopic(name) {
  const st = topicStats(name);
  /* مفيش قفل على الاختبار: التقدم معلومة، مش بوابة */
  const best = (S.quizBest || {})[name];
  const scope = quizScope(name);
  const scopeLine = quizScopeText(name);
  /* سطر واحد للأرقام: نفس الحساب، ونسبة واحدة مسمّاة بأساسها (بند ٤) */
  const statLine = cnt(st.pool.length, 'word') + ' <i class="csep">|</i> بدأت ' + fmt(st.done) + ' (' + fmt(st.pct) + '٪) <i class="csep">|</i> ' + fmt(st.master) + ' متقنة';
  return `<div class="screen">
    <div class="between" style="margin-bottom:8px">
      <div><p class="h1">${st.pool[0]?.ta || ((WORDS.find((w) => w.t === name) || {}).ta) || 'الموضوع'}</p>
        <p class="sub">${statLine}</p></div>
      <button class="btn ghost" data-go="words" aria-label="رجوع" style="width:42px;height:42px;padding:0;border-radius:14px">${ico('chev',18,'transform:scaleX(-1)')}</button>
    </div>
    <div class="topicacts">
      <button class="btn primary" data-session-topic="${name}">${ico('target',17)} ابدأ جلسة مراجعة</button>
      <button class="btn ghost" data-quiz="${name}">${ico('brain',17)} اختبار الموضوع</button>
    </div>
    <p class="kbd topicq">${cnt(scope.q, 'q')} · ${scopeLine}${best ? ' · أحسن نتيجة ' + fmt(best) + '٪' : ''}</p>
    <input class="search" id="q" placeholder="دوّر على كلمة في الموضوع ده…" style="margin-top:12px" />
    <div class="card topiclist" style="margin-top:12px" id="list">
      ${st.pool.map(rowHtml).join('')}
    </div>
  </div>`;
}
'''
s = s[:old_topic_start] + NEW_TOPIC + s[old_topic_end:]
log.append('screenTopic')

# ============================================================
# 3) بند ٢: جمل الإنتاج
# ============================================================
sub('self-12', "  'اكتب عن حاجة اشتريتها قريب', 'اكتب عن يوم تعبان فيه'", "  'اكتب عن حاجة اشتريتها قريب', 'اكتب عن يوم تعبان'")

sub('compose-words',
"""function lfComposeOpen(id, info, salt, avoid) {
  let words = lfSpecWords(info).filter((w) => /^[a-z][a-z' \\-]{0,18}$/i.test(String(w)));
  if (words.length < 2) {
    /* درس مفرداته أرقام أو عبارات طويلة: بنكمّل من بنك الكلمات نفسه (كلمات A1 إنجليزي) */
    for (let i = 0; i < 6 && words.length < 2; i++) {
      const w0 = WORDS[lfSeed(id + 'fb' + salt + i) % WORDS.length];
      if (w0 && w0.en && words.indexOf(w0.en) < 0) words = words.concat([w0.en]);
    }
  }
  const i1 = words.length ? lfSeed(id + ':' + salt) % words.length : -1;
  const w1 = i1 > -1 ? words[i1] : '';
  const rest = words.filter((x, i) => i !== i1);
  const w2 = rest.length ? rest[lfSeed('w2' + id + salt) % rest.length] : '';
  /* كلمتين من الدرس = تركيبة فريدة تقريبًا لكل درس (مش كلمة واحدة ممكن تتكرر) */
  const wordsTxt = (w1 && w2) ? ('الكلمتين «' + w1 + '» و«' + w2 + '»') : (w1 ? ('الكلمة «' + w1 + '»') : '');
  let sit = (lfSeed('t' + id + salt) % 2) === 1;
  if (avoid === 'situation') sit = false;
  if (avoid === 'self') sit = true;
  if (sit) {
    const sc = LF_SITU[lfSeed(id + 's' + salt) % LF_SITU.length];
    return { type: 'situation', ar: sc + '. اكتب الرد بجملة كاملة' + (wordsTxt ? ' فيها ' + wordsTxt + '.' : ' (خمس كلمات على الأقل).'), model: '', minWords: wordsTxt ? 4 : 5, why: '' };
  }
  const se = LF_SELF[lfSeed(id + 'e' + salt) % LF_SELF.length];
  return { type: 'self', ar: se + (wordsTxt ? '، وخلّي فيها ' + wordsTxt + '.' : '.'), model: '', minWords: wordsTxt ? 4 : 5, why: '' };
}""",
"""function lfComposeOpen(id, info, salt, avoid) {
  /* كلمات الدرس نفسها بس — ومن نفس موضوع الدرس لو احتجنا نكمّل.
     قبل 5.326 كان بيكمّل من بنك الكلمات كله بالهاش، فكان بيطلب «اكتب عن أكلك المفضل
     وخلّي فيها Thursday و September» — كلمتين من درس تاني خالص. */
  let words = lfSpecWords(info).filter((w) => /^[a-z][a-z' \\-]{0,18}$/i.test(String(w)));
  const topic = (info && (info.t || info.topic)) || '';
  if (words.length < 2 && topic) {
    const same = WORDS.filter((w) => w.t === topic && /^[a-z][a-z' \\-]{0,18}$/i.test(String(w.en))).map((w) => w.en);
    for (let i = 0; i < 6 && words.length < 2 && same.length; i++) {
      const w0 = same[lfSeed(id + 'fb' + salt + i) % same.length];
      if (w0 && words.indexOf(w0) < 0) words = words.concat([w0]);
    }
  }
  const i1 = words.length ? lfSeed(id + ':' + salt) % words.length : -1;
  const w1 = i1 > -1 ? words[i1] : '';
  const rest = words.filter((x, i) => i !== i1);
  const w2 = rest.length ? rest[lfSeed('w2' + id + salt) % rest.length] : '';
  /* كلمتين من نفس الدرس = تركيبة فريدة لكل درس. لو مفيش كلمتين بنسأل سؤال عادي
     من غير أي كلمة إجبارية — أحسن من كلمة مش على المقاس. */
  const wordsTxt = (w1 && w2) ? ('الكلمتين «' + w1 + '» و«' + w2 + '»') : '';
  let sit = (lfSeed('t' + id + salt) % 2) === 1;
  if (avoid === 'situation') sit = false;
  if (avoid === 'self') sit = true;
  if (sit) {
    const sc = LF_SITU[lfSeed(id + 's' + salt) % LF_SITU.length];
    return { type: 'situation', ar: sc + '. اكتب الرد بجملة كاملة' + (wordsTxt ? ' فيها ' + wordsTxt + '.' : ' (خمس كلمات على الأقل).'), model: '', minWords: wordsTxt ? 4 : 5, why: '' };
  }
  const se = LF_SELF[lfSeed(id + 'e' + salt) % LF_SELF.length];
  /* المطابقة في الضمير: «جملتين» → فيهم، غير كده → فيها */
  const plural = /جملتين|جمل\\b|حاجات/.test(se);
  return { type: 'self', ar: se + (wordsTxt ? ('، وخلّي ' + (plural ? 'فيهم ' : 'فيها ') + wordsTxt + '.') : '.'), model: '', minWords: wordsTxt ? 4 : 5, why: '' };
}""")

# ============================================================
# 4) بند ٤: النسب — كل نسبة جنب أساسها
# ============================================================
sub('avg-label',
    "extra = `دروس ${fmt(doneN)} من ${fmt(totN)} = ${fmt(lessonPct)}٪ · كلمات ${fmt(w.mastered)} من ${fmt(w.total)} = ${fmt(wordPct)}٪ · <span style=\"white-space:nowrap\">المتوسط ${fmt(avgPct)}٪</span>`;",
    "extra = `دروس ${fmt(doneN)} من ${fmt(totN)} = ${fmt(lessonPct)}٪ · كلمات ${fmt(w.mastered)} من ${fmt(w.total)} = ${fmt(wordPct)}٪ · <span style=\"white-space:nowrap\">درجة مركّبة ${fmt(avgPct)}٪</span>`;")
sub('avg-comment',
    "    /* المتوسط = متوسط الرقمين المعروضين على نفس السطر، مش أعلى واحد فيهم */",
    "    /* الدرجة المركّبة = متوسط الرقمين المعروضين على نفس السطر. مسمّاة «مركّبة» مش «تقدمك»\n       عشان محدش يقراها كأنها نسبة واحدة من عنصر واحد. */")

APP.write_text(s, encoding='utf-8')
print('app.js edits:', len(log))
for l in log: print('  ✓', l)

# ============================================================
# 5) CSS: مسافات على المقياس + قايمة عمودين + الأزرار الستيكي + شريط فشل الحفظ
# ============================================================
h = HEAD.read_text(encoding='utf-8')
assert h.count('</head>') == 1
CSS = '''<style>
/* 5.326 — شاشة الموضوع: الأزرار فوق وستيكي، القايمة عمودين، المسافات على المقياس 4/8/12/16/20 */
body.has-updbar .md,body.has-updbar .screen{padding-top:58px}
.topicacts{position:sticky;top:0;z-index:6;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px 0;background:var(--bg0)}
.topicacts .btn{width:100%;padding:13px 10px;font-size:13.5px;white-space:nowrap}
.topicq{margin:0;text-align:center;line-height:1.8}
.topiclist{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.topiclist .wrow{padding:8px 10px;min-height:54px;gap:6px;border-bottom:1px solid var(--line)}
.topiclist .wrow .l .en{font-size:14px}
.topiclist .wrow .l .ar{font-size:11.5px}
.topiclist .wrow .spk{width:32px;height:32px;flex:none}
#savefail{position:fixed;left:8px;right:8px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:120;background:#8E1F2C;color:#fff;border-radius:16px;padding:12px 16px;font-size:12.5px;line-height:1.7;box-shadow:0 12px 28px -12px rgba(0,0,0,.5);display:grid;gap:4px}
#savefail b{font-size:13px}
</style>
</head>'''
h = h.replace('</head>', CSS)
HEAD.write_text(h, encoding='utf-8')
print('head.html: CSS block added')

# ============================================================
# 6) بند ٣: الـcatch الفاضية — أخطر ١٠ عائلات بالترتيب
# ============================================================
s = APP.read_text(encoding='utf-8')
FAILMAP = [
    ('save', 'حفظ تقدمك', 'bar'),
    ('resetForNewAccount', 'تصفير الحساب', None),
    ('afterAuth', 'تسجيل الدخول', None),
    ('authDo', 'تسجيل الدخول', None),
    ('mergeDo', 'دمج الحساب', None),
    ('backupDo', 'النسخة الاحتياطية', None),
    ('nameSave', 'حفظ اسمك', None),
    ('lfCheck', 'تصحيح الكتابة', None),
    ('aiExplainAsk', 'الشرح الذكي', None),
    ('homeAsk', 'المساعد', None),
    ('bookClean', 'تنظيف دفتر الأخطاء', None),
    ('bookExport', 'تصدير دفتر الأخطاء', None),
    ('sndListen', 'الاستماع', None),
    ('accDo', 'بيانات الحساب', None),
]

def fn_span(src, name):
    m = re.search(r'(?:^|\n)(?:async\s+)?function\s+' + re.escape(name) + r'\s*\(', src)
    if not m:
        return None
    start = m.start() + (1 if src[m.start()] == '\n' else 0)
    end = src.find('\n}\n', m.end())
    if end < 0:
        return None
    return (start, end + 3)

report = {}
for name, label, mode in FAILMAP:
    span = fn_span(s, name)
    if not span:
        report[name] = 'مش موجود'
        continue
    body = s[span[0]:span[1]]
    def repl(m):
        var = m.group(1)
        if mode == 'bar':
            return 'catch (' + var + ') { saveFailBar(' + var + '); }'
        return 'catch (' + var + ') { failNote(\'' + label + '\', ' + var + '); }'
    newbody, n = re.subn(r'catch\s*\((\w+)\)\s*\{\s*\}', repl, body)
    if n:
        s = s[:span[0]] + newbody + s[span[1]:]
    report[name] = n
print('catch fixes:', json.dumps(report, ensure_ascii=False))
assert report['save'] == 3, report
APP.write_text(s, encoding='utf-8')
left = len(re.findall(r'catch\s*\(\w+\)\s*\{\s*\}', s))
print('empty catches remaining:', left)
