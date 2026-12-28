#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص محتوى قابل للتشغيل: تلميحات الحروف، معاني words.json (مصدر المشتتات)،
والمشتتات المولّدة لكل كلمة، والأرقام الهندية جوه نص إنجليزي.
بيطبع أرقام مقيسة. التشغيل: python3 proof/content-audit.py  (من جذر الموقع)"""
import json, re, sys, random
from collections import Counter

uc = json.load(open('ucontent.json', encoding='utf-8'))
words = json.load(open('words.json', encoding='utf-8'))
ref = json.load(open('ref.json', encoding='utf-8'))

AR_D = re.compile(r'[\u0660-\u0669]')
LAT = re.compile(r'[A-Za-z]')
ARAB = re.compile(r'[\u0600-\u065F\u066A-\u06FF]')   # حروف عربي، من غير ٠-٩

def walk(o, path=''):
    if isinstance(o, dict):
        for k, v in o.items():
            yield from walk(v, path + '/' + str(k))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk(v, path + '/' + str(i))
    else:
        yield path, o

fails = []

# ---------- 1) تلميحات الحروف في بنك الكتابة ----------
hint_bad = []
hint_n = 0
for uid, u in uc.items():
    for it in u['write']['items']:
        if it.get('kind') != 'type':
            continue
        ar = it.get('ar') or ''
        ms = list(re.finditer(r'\(([A-Za-z_][A-Za-z_ ]*)\)', ar))
        if not ms:
            continue
        hint_n += 1
        hint = ms[-1].group(1)
        ans = str(it['a'])
        # نفس عدد الكلمات وعدد الحروف
        hw = hint.split(' ')
        aw = ans.split(' ')
        ok = len(hw) == len(aw) and all(len(h) == len(a) for h, a in zip(hw, aw))
        # التلميح ما يكشفش الكلمة كاملة
        leaks = any(len(a) > 1 and h.lower() == a.lower() for h, a in zip(hw, aw))
        if not ok or leaks:
            hint_bad.append((uid, it['a'], hint, 'طول' if not ok else 'مكشوف'))
print('تلميحات الحروف المقروءة:', hint_n, '· غلط:', len(hint_bad))
for x in hint_bad[:10]:
    print('   ', x)
if hint_bad:
    fails.append('تلميح حروف مش مطابق: %d' % len(hint_bad))

# ---------- 2) معاني words.json (مصدر المشتتات) ----------
gloss_bad = []
for w in words:
    ar = (w.get('ar') or '').strip()
    why = []
    if not ar:
        why.append('فاضي')
    if LAT.search(ar):
        why.append('حروف لاتينية')
    if AR_D.search(ar):
        why.append('رقم هندي')
    if ar and len(ar) < 2:
        why.append('حرف واحد')
    if re.fullmatch(r'[\W_]+', ar or 'x'):
        why.append('علامات بس')
    if why:
        gloss_bad.append((w['id'], w['en'], ar, why))
print('معاني words.json:', len(words), '· فيهم عيب:', len(gloss_bad))
for x in gloss_bad[:15]:
    print('   ', x)
if gloss_bad:
    fails.append('معنى فيه عيب: %d' % len(gloss_bad))

# ---------- 3) المشتتات المولّدة لكل كلمة (نفس منطق pickDistractors) ----------
def ar_key_words(x):
    return [t for t in re.sub(r'[()\[\]{}«»"\'\/\-–—,.:;!?]', ' ', str(x).lower()).split() if len(t) > 1]

def same_meaning(a, b):
    A, B = str(a).strip(), str(b).strip()
    if not A or not B:
        return False
    if A == B:
        return True
    ka, kb = ar_key_words(A), ar_key_words(B)
    if not ka or not kb:
        return False
    return any(t in kb for t in ka)

random.seed(7)
dist_bad = []
checked = 0
for w in words:
    pool = [x for x in words if x.get('t') == w.get('t') and x['id'] != w['id'] and x['en'] != w['en'] and not same_meaning(x['ar'], w['ar'])]
    random.shuffle(pool)
    picks = []
    for x in pool:
        if len(picks) >= 2:
            break
        if any(same_meaning(o['ar'], x['ar']) for o in picks):
            continue
        picks.append(x)
    checked += 1
    opts = [w['ar']] + [p['ar'] for p in picks]
    if len(picks) < 2:
        dist_bad.append((w['id'], w['en'], 'مشتتات أقل من ٢', opts))
        continue
    if len(set(opts)) != len(opts):
        dist_bad.append((w['id'], w['en'], 'خيارين بنفس النص', opts))
    for o in opts:
        if LAT.search(o) or AR_D.search(o) or len(o.strip()) < 2:
            dist_bad.append((w['id'], w['en'], 'خيار فيه junk', o))
print('كلمات اتفحص لها مشتتات:', checked, '· مشاكل:', len(dist_bad))
for x in dist_bad[:15]:
    print('   ', x)
if dist_bad:
    fails.append('مشتت فيه مشكلة: %d' % len(dist_bad))

# ---------- 4) أرقام هندية جوه نص إنجليزي (قاعدة B3) ----------
def en_violations(s):
    """نص فيه لاتيني ومفيش عربي وفيه رقم هندي = مخالفة."""
    return bool(LAT.search(s)) and not ARAB.search(s) and bool(AR_D.search(s))

bad3 = []
for name, data in (('ucontent', uc), ('words', words), ('ref', ref)):
    for path, v in walk(data):
        if isinstance(v, str) and en_violations(v):
            bad3.append((name + path, v[:80]))
print('أرقام هندية جوه نص إنجليزي في الداتا:', len(bad3))
for x in bad3[:10]:
    print('   ', x)
if bad3:
    fails.append('رقم هندي في نص إنجليزي: %d' % len(bad3))

# ---------- 5) كل عنصر له شرح ----------
need = {'read': 'why', 'listen': 'why', 'grammar': 'why', 'pron': 'tip', 'speak': 'tip'}
missing = Counter()
for uid, u in uc.items():
    for sec, field in need.items():
        for it in u[sec]['items']:
            if not (it.get(field) or '').strip():
                missing[(sec, uid)] += 1
    for it in u['write']['items']:
        if it.get('kind') == 'type' and not (it.get('why') or '').strip():
            missing[('write', uid)] += 1
        if it.get('kind') == 'order' and not (it.get('ar') or '').strip():
            missing[('write-ar', uid)] += 1
print('عناصر ناقصة شرح/ترجمة:', sum(missing.values()), dict(list(missing.items())[:10]))
if sum(missing.values()):
    fails.append('عنصر من غير شرح: %d' % sum(missing.values()))

print()
if fails:
    print('فشل:', ' · '.join(fails))
    sys.exit(1)
print('كل الفحوص نضيفة.')
