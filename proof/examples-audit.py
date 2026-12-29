#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص دفعة الأمثلة (proof/examples-1184.json) قبل ما تدخل المنصة.
قواعد: الكلمة موجودة بشكلها · ٤-٨ كلمات · إنجليزي طبيعي (حروف لاتينية بس) ·
ممنوع صيغة قبل درسها (will / مضارع مستمر / ماضي مستمر / تفضيل) · الترجمة عربي.
التشغيل: python3 proof/examples-audit.py"""
import json, re, sys
W = json.load(open('words.json', encoding='utf-8'))
EX = json.load(open('proof/examples-1184.json', encoding='utf-8'))
AR_D = re.compile(r'[\u0660-\u0669]')
AR_L = re.compile(r'[\u0600-\u065F\u066A-\u06FF]')
LAT = re.compile(r'[A-Za-z]')
BAD = [
    (r'\bwill\b', 'will (مستقبل)'),
    (r'\b(best|worst|most|more)\b', 'تفضيل/مقارنة'),
    (r'\b(is|are|am|was|were)\s+\w+ing\b', 'مضارع/ماضي مستمر'),
    (r'\b(was|were)\b', 'ماضي (was/were)'),
]
fails = []
by_topic = {}
for w in W:
    by_topic.setdefault(w['t'], []).append(w)
done = set(EX.keys())
for k, v in EX.items():
    w = next((x for x in W if str(x['id']) == str(k)), None)
    if not w:
        fails.append(f'{k}: مفيش كلمة بالمعرف ده'); continue
    ex, exAr = v.get('ex', ''), v.get('exAr', '')
    if AR_D.search(ex): fails.append(f"{k} {w['en']}: رقم هندي في جملة إنجليزية")
    if AR_L.search(ex): fails.append(f"{k} {w['en']}: حروف عربي في الجملة الإنجليزية")
    n = len(ex.split())
    if n < 4 or n > 8: fails.append(f"{k} {w['en']}: طول الجملة {n} كلمة")
    low = ex.lower()
    if w['en'].lower().rstrip('?').rstrip() not in low:
        fails.append(f"{k} {w['en']}: الكلمة مش في الجملة")
    for pat, why in BAD:
        if re.search(pat, low): fails.append(f"{k} {w['en']}: فيها {why}")
    if not AR_L.search(exAr or ''): fails.append(f"{k} {w['en']}: الترجمة مش عربي")
print('موضوعات:', len(by_topic), '· كلمات:', len(W), '· أمثلة جاهزة:', len(EX), f'({len(EX)/len(W)*100:.1f}%)')
for t, ws in by_topic.items():
    d = sum(1 for x in ws if str(x['id']) in done)
    if d: print(f'  {d:3d}/{len(ws):3d}  {t}')
print('مشاكل:', len(fails))
for f in fails[:20]: print('  ', f)
sys.exit(1 if fails else 0)
